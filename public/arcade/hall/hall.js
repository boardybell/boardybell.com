import { createScene } from './scene.js';

const SCORE_PREFIX = 'bb.hs.';
const SEEN_KEY = 'bb.hall.seen';
const BURST_SECONDS = 2.5;
const RECORD_SECONDS = 6;
const whole = new Intl.NumberFormat('en-US');

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function validScore(value) {
  return Number.isFinite(value) && value > 0 ? Math.min(value, Number.MAX_SAFE_INTEGER) : 0;
}

function personalBest(id, houseScores) {
  const rows = read(SCORE_PREFIX + id);
  if (!Array.isArray(rows)) return 0;

  // The engine's first save can retain some house scores on the five-row board.
  // Remove at most one of each house entry so a matching player score still counts.
  const house = rows.length === houseScores.length ? new Map(houseScores) : new Map();
  let best = 0;
  for (const row of rows) {
    const score = validScore(row?.s);
    if (score && house.get(row.n) === score) {
      house.delete(row.n);
    } else {
      best = Math.max(best, score);
    }
  }
  return best;
}

function ease(current, target, dt, speed) {
  const next = current + (target - current) * (1 - Math.exp(-dt * speed));
  return dt && (Math.abs(next - target) < 0.0001 || next === current) ? target : next;
}

const value = (current = 0) => ({ current, target: current });
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
const power = (score, best) => best ? Math.sqrt(score / best) : 0;
const px = (n) => `${Math.round(n * 4) / 4}px`;

function mount(hall) {
  const viewport = hall.querySelector('[data-hall-viewport]');
  const canvas = hall.querySelector('[data-hall-canvas]');
  const art = hall.querySelector('[data-hall-art]');
  const inspector = hall.querySelector('[data-hall-label]');
  const inspectorTitle = hall.querySelector('[data-hall-title]');
  const inspectorScore = hall.querySelector('[data-hall-score]');
  const eggsStatus = hall.querySelector('[data-hall-eggs]');
  const vipStatus = hall.querySelector('[data-hall-vip]');
  const godStatus = hall.querySelector('[data-hall-god]');
  const announcement = hall.querySelector('[data-hall-record]');
  const jump = hall.querySelector('.hall-jump');
  const houseScores = JSON.parse(hall.dataset.hallHouseScores ?? '[]');
  const eggIds = (hall.dataset.hallEggIds ?? '').match(/\S+/g) ?? [];
  const eggs = eggIds.map(() => value());
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const vip = value();
  const god = value();
  const pointerX = value();
  const pointerY = value();
  const cabinets = Array.from(hall.querySelectorAll('[data-cabinet]'), (link) => ({
    id: link.dataset.id,
    title: link.dataset.title,
    vip: link.dataset.vip === 'true',
    link,
    score: 0,
    power: 0,
    played: 0,
    lift: 0,
    record: Infinity,
    scoreTarget: 0,
    powerTarget: 0,
    playedTarget: 0,
    burstStart: -Infinity,
    burstQueued: false,
    geometry: '',
  }));
  const watched = new Set(['bb.vip', 'bb.god', 'bb.found', ...cabinets.map(({ id }) => SCORE_PREFIX + id)]);

  let scene = null;
  let ready = false;
  let frameId = null;
  let lastFrame = null;
  let time = 0;
  let width = 0;
  let height = 0;
  let inView = false;
  let focused = null;
  let hovered = null;
  let featured = null;
  let featuredAt = -Infinity;
  let pendingSeen = '';
  let pendingAnnouncement = '';

  function inspected() {
    if (focused?.link.matches(':focus-visible')) return focused;
    return hovered ?? focused;
  }

  function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function paintInspector() {
    const selection = scene ? inspected() : null;
    const record = scene && featured && time - featuredAt < RECORD_SECONDS &&
      (!selection || selection === featured) ? featured : null;
    const cabinet = selection ?? record;
    inspector.classList.toggle('has-record', Boolean(record));
    setText(inspectorTitle, cabinet?.title ?? (scene ? 'Pick a cabinet' : 'Choose a game below'));
    let description = scene ? 'Open a cabinet to play.' : '';
    if (cabinet) {
      const score = whole.format(Math.round(cabinet.score));
      if (record) description = 'New high score ' + score;
      else if (cabinet.playedTarget || cabinet.played > 0.01) description = 'High score ' + score;
      else description = 'Insert coin';
    }
    setText(inspectorScore, description);
  }

  function paintStatus() {
    const count = Math.round(eggs.reduce((total, egg) => total + egg.current, 0));
    setText(eggsStatus, `${count} / ${eggs.length} eggs found`);
    setText(vipStatus, vip.target ? 'Lounge open' : 'Lounge locked');
    setText(godStatus, god.target ? 'Invincibility on' : 'Invincibility off');
  }

  function setTargets() {
    const savedSeen = ready ? null : read(SEEN_KEY);
    const scores = cabinets.map(({ id }) => personalBest(id, houseScores));
    let previous = scores;
    if (ready) previous = cabinets.map(({ scoreTarget }) => scoreTarget);
    else if (savedSeen && typeof savedSeen === 'object' && !Array.isArray(savedSeen)) {
      previous = cabinets.map(({ id }) => validScore(savedSeen[id]));
    }
    const best = Math.max(0, ...scores);
    const oldBest = Math.max(0, ...previous);
    const newRecords = [];

    vip.target = Number(Boolean(read('bb.vip')));
    god.target = Number(Boolean(read('bb.god')));
    const savedEggs = read('bb.found');
    const found = new Set(Array.isArray(savedEggs) ? savedEggs : []);
    const count = eggIds.filter((id) => found.has(id)).length;
    eggs.forEach((egg, i) => { egg.target = Number(i < count); });

    for (const [i, cabinet] of cabinets.entries()) {
      cabinet.scoreTarget = scores[i];
      cabinet.powerTarget = power(scores[i], best);
      cabinet.playedTarget = Number(scores[i] > 0);
      if (!ready) {
        cabinet.score = previous[i];
        cabinet.power = power(previous[i], oldBest);
        cabinet.played = Number(previous[i] > 0);
      }
      if (scores[i] > previous[i]) {
        newRecords.push(cabinet);
        if (!reduced.matches) {
          if (time - cabinet.burstStart < BURST_SECONDS) cabinet.burstQueued = true;
          else cabinet.burstStart = time;
        }
      }
      if (scores[i] < previous[i]) {
        cabinet.burstQueued = false;
        if (featured === cabinet) {
          featured = null;
          pendingAnnouncement = '';
        }
      }
      const accessibleScore = cabinet.playedTarget ? 'high score ' + whole.format(scores[i]) : 'no high score';
      cabinet.link.setAttribute('aria-label', `${cabinet.title}, ${accessibleScore}`);
    }

    const availableRecords = newRecords.filter((cabinet) => vip.target || !cabinet.vip);
    if (availableRecords.length) {
      featured = availableRecords.reduce((bestRecord, cabinet) =>
        cabinet.scoreTarget > bestRecord.scoreTarget ? cabinet : bestRecord);
      featuredAt = time;
      const message = availableRecords.length === 1 ? 'New high score. '
        : `${availableRecords.length} new high scores. `;
      pendingAnnouncement = message + `${featured.title}, ${whole.format(featured.scoreTarget)}.`;
    } else if (featured?.vip && !vip.target) {
      featured = null;
      pendingAnnouncement = '';
    }

    pendingSeen = JSON.stringify(Object.fromEntries(cabinets.map(({ id, scoreTarget }) => [id, scoreTarget])));
    if (!ready || !scene) for (const state of [vip, god, ...eggs]) state.current = state.target;
    ready = true;
    hall.classList.add('has-data');
    paintStatus();
    paintInspector();
    requestDraw();
  }

  function saveSeen() {
    if (!pendingSeen) return;
    try {
      if (localStorage.getItem(SEEN_KEY) !== pendingSeen) localStorage.setItem(SEEN_KEY, pendingSeen);
    } catch {
      // The scene still works in browsers that restrict storage.
    }
    pendingSeen = '';
  }

  function applyRegions(regions) {
    for (const [i, cabinet] of cabinets.entries()) {
      const region = regions[i];
      const hidden = !region || (cabinet.vip && !vip.target);
      if (cabinet.link.hidden !== hidden) cabinet.link.hidden = hidden;
      if (hidden) {
        if (hovered === cabinet) hovered = null;
        if (focused === cabinet) {
          focused = null;
          jump.focus({ preventScroll: true });
        }
        continue;
      }
      const x = px(region.x);
      const y = px(region.y);
      const w = px(region.width);
      const h = px(region.height);
      const geometry = `${x} ${y} ${w} ${h}`;
      if (cabinet.geometry === geometry) continue;
      cabinet.geometry = geometry;
      cabinet.link.style.transform = `translate(${x}, ${y})`;
      cabinet.link.style.width = w;
      cabinet.link.style.height = h;
    }
  }

  function stop() {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    lastFrame = null;
  }

  function fallBack() {
    stop();
    scene = null;
    applyRegions([]);
    hall.classList.remove('is-live');
    for (const state of [vip, god, ...eggs]) state.current = state.target;
    paintStatus();
    paintInspector();
  }

  function startScene() {
    try {
      scene = createScene(canvas, art);
    } catch {
      scene = null;
    }
    if (scene) requestDraw();
    else fallBack();
  }

  function requestDraw() {
    if (scene && inView && !document.hidden && frameId === null) frameId = requestAnimationFrame(draw);
  }

  function draw(now) {
    frameId = null;
    if (!scene || document.hidden || !inView) return;
    const dt = lastFrame === null ? 0 : Math.min((now - lastFrame) / 1000, 0.1);
    const still = reduced.matches;
    lastFrame = now;
    if (!still) time += dt;
    const blend = (current, target, speed) => still ? target : ease(current, target, dt, speed);
    vip.current = blend(vip.current, vip.target, 3.2);
    god.current = blend(god.current, god.target, 4);
    for (const egg of eggs) egg.current = blend(egg.current, egg.target, 3.8);
    const selection = inspected();
    for (const cabinet of cabinets) {
      cabinet.score = blend(cabinet.score, cabinet.scoreTarget, 7);
      cabinet.played = blend(cabinet.played, cabinet.playedTarget, 4.4);
      cabinet.power = blend(cabinet.power, cabinet.powerTarget, 3.8);
      cabinet.lift = blend(cabinet.lift, Number(cabinet === selection), 7);
      if (cabinet.burstQueued && time - cabinet.burstStart >= BURST_SECONDS) {
        cabinet.burstQueued = false;
        cabinet.burstStart = time;
      }
      cabinet.record = still ? Infinity : time - cabinet.burstStart;
    }
    pointerX.current = still ? 0 : blend(pointerX.current, pointerX.target, 3.5);
    pointerY.current = still ? 0 : blend(pointerY.current, pointerY.target, 3.5);

    try {
      const regions = scene.draw({
        width, height, dpr: Math.min(devicePixelRatio || 1, 2), time: still ? 0 : time,
        pointerX: pointerX.current, pointerY: pointerY.current,
        vip: vip.current, god: god.current,
        eggs: eggs.map(({ current }) => current), cabinets, reduced: still,
      });
      if (!regions.length) {
        fallBack();
        return;
      }
      applyRegions(regions);
    } catch {
      fallBack();
      return;
    }
    hall.classList.add('is-live');
    paintStatus();
    paintInspector();
    if (pendingAnnouncement) {
      setText(announcement, pendingAnnouncement);
      pendingAnnouncement = '';
    }
    saveSeen();
    if (!still) requestDraw();
  }

  function measure() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    const bounds = viewport.getBoundingClientRect();
    const visibleHeight = Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top);
    inView = visibleHeight >= height * 0.2 && width > 0 && height > 0;
    if (inView) requestDraw();
    else stop();
  }

  for (const cabinet of cabinets) {
    cabinet.link.hidden = true;
    cabinet.link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      hovered = cabinet;
      paintInspector();
      requestDraw();
    });
    cabinet.link.addEventListener('pointerleave', () => {
      if (hovered === cabinet) hovered = null;
      paintInspector();
      requestDraw();
    });
    cabinet.link.addEventListener('focus', () => {
      focused = cabinet;
      paintInspector();
      requestDraw();
    });
    cabinet.link.addEventListener('blur', () => {
      if (focused === cabinet) focused = null;
      paintInspector();
      requestDraw();
    });
  }

  viewport.addEventListener('pointermove', (event) => {
    if (reduced.matches || event.pointerType === 'touch') return;
    const bounds = viewport.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointerX.target = clamp(2 * (event.clientX - bounds.left) / bounds.width - 1, -1, 1);
    pointerY.target = clamp(2 * (event.clientY - bounds.top) / bounds.height - 1, -1, 1);
  }, { passive: true });
  viewport.addEventListener('pointerleave', () => {
    pointerX.target = 0;
    pointerY.target = 0;
  });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallBack();
  });
  canvas.addEventListener('webglcontextrestored', startScene);
  art.addEventListener('load', requestDraw);
  addEventListener('resize', measure, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(viewport);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(measure, { threshold: 0.2 }).observe(viewport);
  } else {
    addEventListener('scroll', measure, { passive: true });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else setTargets();
  });
  addEventListener('pagehide', stop);
  addEventListener('pageshow', () => {
    measure();
    setTargets();
  });
  addEventListener('storage', (event) => {
    if (event.key === null || watched.has(event.key)) setTargets();
  });
  reduced.addEventListener('change', () => {
    stop();
    if (reduced.matches) {
      for (const cabinet of cabinets) {
        cabinet.burstStart = -Infinity;
        cabinet.burstQueued = false;
      }
    }
    requestDraw();
  });

  measure();
  startScene();
  setTargets();
}

const hall = document.querySelector('[data-hall]');
if (hall) mount(hall);
