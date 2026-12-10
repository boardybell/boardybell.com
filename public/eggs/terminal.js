/* BoardyOS: a fake terminal opened from the computer engraving (and the backtick key).
   A small emulated shell with a file system. The trail to the arcade:
   login guest -> cat README -> ls /srv -> cat notes.txt -> ls -a -> cat .cabinet_key
   -> unlock /srv/arcade -> cd /srv/arcade -> ./insert_coin -> start
   No network, nothing stored except progress in localStorage (try/catch). */
(() => {
  if (window.bbTerminal) return;
  const d = document, BASE = d.documentElement.dataset.base || '/';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ls = { get(k, f) { try { const v = localStorage.getItem('bb.' + k); return v == null ? f : JSON.parse(v); } catch { return f; } }, set(k, v) { try { localStorage.setItem('bb.' + k, JSON.stringify(v)); } catch {} } };

  // ---------- file system ----------
  const F = (text) => ({ t: 'f', text });
  const D = (kids, o = {}) => ({ t: 'd', kids, ...o });
  const FS = D({
    home: D({
      guest: D({
        'README': F('Welcome, guest.\n\nThis machine belongs to the Chairman of the Boardman.\nPublic areas: /home/guest and /srv. Everything else is withheld.\n\nThere is an arcade on this machine. Finding it is your problem.'),
        'notes.txt': F('Note to self:\n- The arcade in /srv is locked after hours.\n- The spare cabinet key is with the other hidden files.\n- Hidden files start with a dot. Use ls -a.\n- Do not tell the board. (I am the board.)'),
        '.cabinet_key': F('CABINET KEY\nBrass, circa 2019. Opens one cabinet.\n\nUsage: unlock /srv/arcade'),
        '.history_of_this_page': F('Version 1: blank.\nVersion 2: also blank, but expensive.\nVersion 3: this.'),
      }),
      boardy: D({}, { locked: 'Permission denied. Details withheld.' }),
      stella: D({}, { locked: 'Permission denied. Stella is on duty and does not take visitors.' }),
    }),
    srv: D({
      arcade: D({
        'README': F('BOARDY ARCADE\nTwenty cabinets. Free play.\nRun ./insert_coin, then type start.'),
        'insert_coin': { t: 'x' },
        'cabinets.txt': F('tax-man  margin-invaders  compound-interest  break-the-market\nbear-market  the-road-to-generational-wealth  bond-trader\ncrossing-wall-street  market-volatility  family-office-simulator\nthe-corporate-ladder  asset-allocation  soft-landing  audit-season\nliquidity-event  lifestyle-creep  defensive-position\nreconciliation  holding-company  risk-committee'),
      }, { locked: 'Permission denied. The cabinet is locked after hours.' }),
      'lost+found': D({ 'umbrella': F('Found: one umbrella. Never opened in the rain.') }),
      agm: D({ 'minutes.txt': F('MINUTES OF THE ANNUAL GENERAL MEETING\nPrepared in advance, to save time.\n\nPresent: the Chairman. Also the board. Also the shareholders.\nItem 2. Motion to continue owning three umbrellas. Carried, 1-0. The umbrellas abstained.\nItem 3. Motion to leave the lamp on. Carried, 1-0, retroactively.\n\nProxy voting: boardybell.com/agm/') }),
    }),
    etc: D({
      'motd': F('Message of the day: There is no message today.'),
      'passwd': F('Nice try.'),
    }, { locked: null }),
    var: D({ log: D({
      'lamp.log': F('22:00 lamp on\n23:00 lamp on\n00:00 lamp on\n01:00 lamp still on\n02:00 see previous entries'),
      'bark.log': F('07:02 bark (delivery van, distant)\n07:03 bark (same van)\n09:40 bark (squirrel)\n11:15 bark (doorbell, on television)\n14:00 nap\n14:01 nap\n16:30 bark (vacuum). Status: ongoing\n\nAnnual total: 4,212. Full report: boardybell.com/stella/'),
    }) }),
    root: D({}, { locked: 'Permission denied. The board said no.' }),
  });

  // ---------- state ----------
  let cwd = ['home', 'guest'], user = null, unlocked = ls.get('arcadeUnlocked', false), credit = false, booting = true;
  const hist = []; let hi = -1;
  const path = (p = cwd) => '/' + p.join('/');
  const prompt = () => `${user || 'guest'}@boardyos:${path().replace('/home/guest', '~') || '/'}$ `;
  const resolve = (arg, base = cwd) => {
    if (!arg || arg === '~') return ['home', 'guest'];
    let parts = arg.startsWith('/') ? [] : arg.startsWith('~') ? ['home', 'guest'] : [...base];
    for (const seg of arg.replace(/^~\/?/, '').split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') parts.pop(); else parts.push(seg);
    }
    return parts;
  };
  // Forgiving lookup: exact name first, then any capitalisation; a relative name that is not here
  // is also tried from / and from ~ (so "cd srv" works from home). Returns canonical parts.
  const walk = (parts) => {
    let n = FS; const canon = [];
    for (const s of parts) {
      if (!n || n.t !== 'd') return null;
      const k = s in n.kids ? s : Object.keys(n.kids).find((x) => x.toLowerCase() === s.toLowerCase());
      if (k === undefined) return null;
      canon.push(k); n = n.kids[k];
    }
    return canon;
  };
  const locate = (arg) => {
    const p = resolve(arg); const c = walk(p); if (c) return c;
    if (arg && !/^[/~.]/.test(arg)) {
      for (const base of [[], ['home', 'guest']]) { const c2 = walk(resolve(arg, base)); if (c2) return c2; }
      // Last resort: a bare name that appears exactly once in the open parts of the machine.
      if (!arg.includes('/')) {
        const hits = [], want = arg.toLowerCase();
        const scan = (n, at) => { for (const [k, v] of Object.entries(n.kids)) { const q = [...at, k]; if (k.toLowerCase() === want) hits.push(q); if (v.t === 'd' && !blocked(q)) scan(v, q); } };
        scan(FS, []);
        if (hits.length === 1) return hits[0];
      }
    }
    return p;
  };
  const show = (parts) => ('/' + parts.join('/')).replace(/^\/home\/guest(?=\/|$)/, '~');
  const node = (parts) => parts.reduce((n, s) => (n && n.t === 'd' ? n.kids[s] : undefined), FS);
  const blocked = (parts) => {
    for (let i = 1; i <= parts.length; i++) {
      const n = node(parts.slice(0, i));
      if (n && n.locked && !(unlocked && parts[0] === 'srv' && parts[1] === 'arcade')) return n.locked;
    }
    return null;
  };

  // ---------- DOM ----------
  const W = d.createElement('div');
  W.className = 'bos'; W.setAttribute('role', 'dialog'); W.setAttribute('aria-label', 'BoardyOS terminal'); W.setAttribute('aria-modal', 'true');
  W.innerHTML = `<div class="bos-screen"><div class="bos-bar"><span>BoardyOS 4.2 · tty1</span><button type="button" class="bos-x" aria-label="Close terminal">close ✕</button></div>
<div class="bos-out" aria-live="polite"></div>
<form class="bos-line"><span class="bos-ps"></span><input class="bos-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Command"></form>
<div class="bos-keys" aria-hidden="true"><button type="button" data-k="tab">TAB</button><button type="button" data-k="up">↑</button><button type="button" data-k="down">↓</button><button type="button" data-k="ls">ls</button><button type="button" data-k="cat ">cat</button><button type="button" data-k="cd ">cd</button><button type="button" data-k="hint">hint</button><button type="button" data-k="ctrlc">^C</button></div></div>`;
  const out = W.querySelector('.bos-out'), inp = W.querySelector('.bos-in'), ps = W.querySelector('.bos-ps'), form = W.querySelector('.bos-line');
  const print = (s = '', cls = '') => { const p = d.createElement('div'); if (cls) p.className = cls; p.textContent = s; out.append(p); out.scrollTop = out.scrollHeight; };
  // A name in a listing is a link: tapping it runs cat/cd/the program, by absolute path.
  const link = (parts, n, label) => {
    const b = d.createElement('button'); b.type = 'button'; b.className = 'bos-link'; b.textContent = label;
    const p = show(parts);
    b.dataset.cmd = n.t === 'd' ? 'cd ' + p : n.t === 'x' ? '/' + parts.join('/') : 'cat ' + p;
    b.title = b.dataset.cmd;
    return b;
  };
  const printRow = (bits, cls = '') => { const p = d.createElement('div'); if (cls) p.className = cls; p.append(...bits); out.append(p); out.scrollTop = out.scrollHeight; };
  out.addEventListener('click', (e) => {
    const b = e.target.closest('.bos-link'); if (!b || !user || booting || form.hidden) return;
    echo(b.dataset.cmd); run(b.dataset.cmd); setPS(); inp.focus();
  });
  const echo = (cmd) => print(prompt() + cmd, 'bos-cmd');
  const setPS = () => { ps.textContent = user ? prompt() : 'login: '; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, RM ? 0 : ms));

  async function boot() {
    booting = true; form.hidden = true;
    const lines = ['BoardyOS 4.2 (unregistered)', 'Checking chairs............... 1 found', 'Checking lamps............... on', 'Mounting /srv/arcade......... locked (after hours)', 'Withholding details.......... done', '', 'Visitors may log in as guest.', ''];
    for (const l of lines) { print(l, 'bos-dim'); await sleep(170); }
    booting = false; form.hidden = false; setPS(); inp.focus();
  }

  // ---------- commands ----------
  const listing = (p, n, all) => {
    const ks = Object.keys(n.kids).filter((k) => all || !k.startsWith('.')).sort();
    if (!ks.length) return print('(empty)');
    const bits = [];
    ks.forEach((k, i) => { const v = n.kids[k]; if (i) bits.push('  '); bits.push(link([...p, k], v, v.t === 'd' ? k + '/' : v.t === 'x' ? k + '*' : k)); });
    printRow(bits);
  };
  // open: whatever it is, do the sensible thing (folder -> cd, file -> cat, program -> run).
  const openPath = (arg, verb = 'open') => {
    if (!arg) return print(`${verb}: open what? Try dir to see what is here.`);
    const p = locate(arg); const b = blocked(p); if (b) return print(`${verb}: ${arg}: ${b}`);
    const n = node(p); if (!n) return print(`${verb}: ${arg}: No such file or directory. Try dir.`);
    if (n.t === 'd') { cwd = p; return; }
    if (n.t === 'x') return p.join('/') === 'srv/arcade/insert_coin' ? insertCoin() : print(`${verb}: ${arg}: cannot run that`);
    catFile(p, n);
  };
  const catFile = (p, n) => {
    print(n.text);
    if (p.join('/') === 'home/guest/README') ls.set('tsReadme', true);
    if (p.join('/') === 'home/guest/.cabinet_key') ls.set('tsKey', true);
  };
  const MAN = {
    mail: 'mail [n]: read the Chairman\u2019s unsolicited mail. All of it is sales pitches.',
    dir: 'dir [dir]: show everything in a directory, hidden files included, with what each thing is.',
    ls: 'ls [-a] [dir]: list a directory. -a includes hidden files, which start with a dot.',
    cd: 'cd [dir]: change directory. cd .. goes up. cd ~ goes home.',
    open: 'open <name>: open anything. Folders are entered, files are read, programs run. Typing just the name works too, and so does tapping it in a listing.',
    cat: 'cat <file>: print a file.', pwd: 'pwd: print the current directory.',
    unlock: 'unlock <dir>: unlock a directory, if you hold the key.',
    hint: 'hint: a nudge, given reluctantly.', clear: 'clear: clear the screen.', exit: 'exit: leave the terminal.',
  };

  const MAIL = [
    { from: 'Growth Partner <hello@scale-your-chair.invalid>', subj: 'Quick question about your chair', body: 'Hi Boardy,\n\nI came across your chair and was genuinely impressed. We help chairs like yours scale.\nDo you have 15 minutes this week?\n\nBest,\nAlex (AI-assisted)', status: 'Filed. The chair is not scaling.' },
    { from: 'Revenue Ops <team@pipeline.invalid>', subj: 'Re: Re: Re: Following up', body: 'Just bubbling this to the top of your inbox. I know you are busy leaving the lamp on.', status: 'Unread, on principle.' },
    { from: 'Insight Engine <ai@umbrella-optimiser.invalid>', subj: 'Your umbrellas are underutilised', body: 'Our models detected three umbrellas with zero rain deployments in 2026.\nWe can unlock up to 40% more umbrella.', status: 'Forwarded to the umbrellas. They abstained.' },
    { from: 'Jordan <jordan@personal-touch.invalid>', subj: 'Loved your recent post about {{company_news}}', body: 'Hi {{first_name}},\n\nI was so impressed by {{company_news}} that I had to reach out personally.', status: 'Template detected. Returned to sender, unopened, with the template still showing.' },
    { from: 'Strategic Synergies <bot@synergy.invalid>', subj: 'Last chance', body: 'I will assume this is not a priority.', status: 'Correct.' },
  ];
  const mail = (a) => {
    const n = parseInt(a[0], 10);
    if (!a[0]) {
      print('Mailbox: ' + MAIL.length + ' messages, all unsolicited.\n');
      MAIL.forEach((m, i) => print(`  ${String(i + 1).padStart(2)}  ${m.subj.padEnd(48).slice(0, 48)}  ${m.from.split(' <')[0]}`));
      print('\nRead one with: mail <number>\nSales proposals are accepted by post only. This mailbox is read for amusement.');
      return;
    }
    const m = MAIL[n - 1]; if (!m) return print(`mail: no message ${a[0]}. There are ${MAIL.length}, which is ${MAIL.length} too many.`);
    print(`From:    ${m.from}\nSubject: ${m.subj}\n\n${m.body}\n\nStatus:  ${m.status}`);
  };
  const C = {
    help: () => print('Commands: dir, ls, cd, cat, open, mail, pwd, whoami, unlock, hint, man, history, clear, date, uname, echo, certificate, exit\nRun programs with ./name. Type a name, or tap it in a listing, to open it. Tab completes. Up and down recall history.'),
    man: (a) => print(MAN[a[0]] || (a[0] ? `No manual entry for ${a[0]}. There is barely a manual.` : 'What manual page do you want?')),
    whoami: () => print(user), pwd: () => print(path() || '/'),
    date: () => print('It is today. Further detail withheld.'), uname: () => print('BoardyOS 4.2 boardyos 1-chair x86_64 Details/Withheld'),
    echo: (a) => print(a.join(' ')), history: () => hist.forEach((h, i) => print(`${String(i + 1).padStart(4)}  ${h}`)),
    clear: () => { out.textContent = ''; },
    ls: (a) => {
      const all = a.some((x) => /^-\w*a/.test(x)); const target = a.find((x) => !x.startsWith('-'));
      const p = locate(target ?? '.'); const b = blocked(p); if (b) return print(`ls: ${target || '.'}: ${b}`);
      const n = node(p); if (!n) return print(`ls: ${target}: No such file or directory`);
      if (n.t !== 'd') return printRow([link(p, n, p[p.length - 1])]);
      listing(p, n, all);
      if (p.join('/') === 'srv' && !unlocked) ls.set('tsSawSrv', true);
    },
    dir: (a) => {
      const target = a.find((x) => !/^-|^\/[a-z]$/i.test(x)); const p = locate(target ?? '.'); const b = blocked(p); if (b) return print(`dir: ${target || '.'}: ${b}`);
      const n = node(p); if (!n) return print(`dir: ${target}: No such file or directory`);
      if (n.t !== 'd') return catFile(p, n);
      const here = '/' + p.join('/');
      print(` Directory of ${show(p)}\n`);
      const rows = [];
      if (p.length) printRow(['  <DIR>     ', link(p.slice(0, -1), n, '..')]);
      const kids = Object.entries(n.kids).sort(([x], [y]) => x.replace(/^\./, '').localeCompare(y.replace(/^\./, '')));
      for (const [k, v] of kids) {
        const sub = [...p, k]; const lockedNow = v.t === 'd' && blocked(sub);
        const tag = v.t === 'd' ? (lockedNow ? '<LOCKED>' : '<DIR>') : v.t === 'x' ? '<PROG>' : k.startsWith('.') ? '<HIDDEN>' : '';
        printRow([`  ${tag.padEnd(10)}`, link(sub, v, k + (v.t === 'd' ? '/' : ''))]);
      }
      if (!kids.length) rows.push('  (empty)');
      rows.push('', '  Tap a name, or type it, to open it. cat <file> reads, cd <folder> goes in.');
      if (here === '/home/guest') rows.push('  Also open to visitors: /srv, /var/log, /etc. Try dir /srv', '  Unsolicited mail: type mail');
      print(rows.join('\n'));
      if (p.join('/') === 'srv' && !unlocked) ls.set('tsSawSrv', true);
    },
    mail: (a) => mail(a),
    cd: (a) => {
      const p = locate(a[0]); const b = blocked(p); if (b) return print(`cd: ${a[0]}: ${b}`);
      const n = node(p); if (!n) return print(`cd: ${a[0]}: No such file or directory. Try dir to see what is here.`);
      if (n.t !== 'd') return openPath(a[0], 'cd');
      cwd = p;
    },
    cat: (a) => {
      if (!a[0]) return print('cat: which one?');
      const p = locate(a[0]); const b = blocked(p); if (b) return print(`cat: ${a[0]}: ${b}`);
      const n = node(p); if (!n) return print(`cat: ${a[0]}: No such file or directory. Try dir to see what is here.`);
      if (n.t === 'd') { print(`cat: ${a[0]} is a folder. Here is what is in it (cd ${a[0]} to go in):`); return listing(p, n, false); }
      if (n.t === 'x') return print('cat: binary file. It mostly says "insert coin".');
      catFile(p, n);
    },
    unlock: (a) => {
      const p = locate(a[0]);
      if (p.join('/') !== 'srv/arcade') return print(a[0] ? `unlock: ${a[0]}: nothing to unlock` : 'unlock: unlock what?');
      if (!ls.get('tsKey', false)) return print('unlock: you do not hold a key. Keys are usually hidden.');
      unlocked = true; ls.set('arcadeUnlocked', true); print('Unlocking /srv/arcade ... click.\nThe cabinet is open. cd /srv/arcade');
    },
    open: (a) => openPath(a[0]), less: (a) => openPath(a[0], 'less'), more: (a) => openPath(a[0], 'more'), type: (a) => openPath(a[0], 'type'),
    view: (a) => openPath(a[0], 'view'), read: (a) => openPath(a[0], 'read'), head: (a) => openPath(a[0], 'head'), tail: (a) => openPath(a[0], 'tail'),
    ll: (a) => C.ls(['-a', ...a]), la: (a) => C.ls(['-a', ...a]), go: (a) => C.cd(a),
    sudo: () => print('Request forwarded to the board. The board is one person. The board said no.'),
    rm: () => print('rm: nothing here is worth deleting. That is the point of it.'),
    vi: () => print('You are now trapped in vi. Just kidding. That would be cruel.'), vim: () => C.vi(), nano: () => C.vi(), emacs: () => C.vi(),
    exit: () => close(), logout: () => close(), quit: () => close(),
    coin: () => insertCoin(), start: () => startArcade(), arcade: () => print('arcade: command not found. Perhaps it is in /srv.'),
    konami: () => { close(); setTimeout(() => window.bb1994?.(), 200); },
    certificate: () => { print('Preparing your certificate.'); setTimeout(() => (location.href = BASE + 'certificate/'), 500); },
    hint: () => {
      const h = !ls.get('tsReadme', false) ? 'Read the README. cat README' : !unlocked && !ls.get('tsSawSrv', false) ? 'The README mentions /srv. Try ls /srv' : !unlocked && !ls.get('tsKey', false) ? 'Your notes mention hidden files. cat notes.txt, then ls -a' : !unlocked ? 'You have the key. unlock /srv/arcade' : path() !== '/srv/arcade' ? 'cd /srv/arcade' : !credit ? 'Run the coin slot: ./insert_coin' : 'Type start.';
      print('Hint: ' + h);
    },
  };
  function insertCoin() {
    if (!unlocked || path() !== '/srv/arcade') return print('insert_coin: there is no coin slot here.');
    credit = true; print('*clunk*\nCREDIT 01\nPRESS START (type start)', 'bos-hot');
  }
  async function startArcade() {
    if (!credit) return print(unlocked ? 'start: insert coin first.' : 'start: nothing to start.');
    form.hidden = true;
    for (const l of ['Loading BOARDY ARCADE', '[##########----------]', '[####################] 100%', 'Good luck. Not investment advice.']) { print(l, 'bos-hot'); await sleep(320); }
    window.bbFound?.('door'); window.bbFound?.('terminal'); ls.set('tsArcade', true);
    location.href = BASE + 'arcade/';
  }
  function run(raw) {
    // Phones capitalise, curl quotes and add full stops; undo all of that.
    let line = raw.trim().replace(/^(cd)(\.\.|~|\/)/i, '$1 $2').replace(/[\u2018\u2019\u201C\u201D"']/g, '').replace(/\u2026/g, '...').replace(/\u2014|\u2013/g, '--').trim().replace(/([A-Za-z0-9_])[,;:!?]+$|([A-Za-z0-9_])\.+[,;:!?]*$/, '$1$2');
    if (!line) return;
    hist.push(line); hi = hist.length;
    const [cmd0, ...args] = line.split(/\s+/); const cmd = cmd0.toLowerCase();
    if (cmd === './insert_coin' || (cmd === 'insert_coin' && path() === '/srv/arcade') || cmd === '/srv/arcade/insert_coin') return insertCoin();
    const fn = Object.hasOwn(C, cmd) ? C[cmd] : null;
    if (fn) return fn(args);
    // Not a command: if it names something on the machine, open it.
    const target = cmd0.replace(/^\.\//, '');
    if (!args.length && (node(locate(target)) || blocked(locate(target)))) return openPath(target);
    print(`${cmd0}: command not found. Type help, or dir to see what is here.`);
  }

  // ---------- input ----------
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const v = inp.value; inp.value = '';
    if (!user) {
      print('login: ' + v);
      if (v.trim().toLowerCase() === 'guest') { user = 'guest'; print('Last login: never. Welcome.\nType dir to look around. Type help for commands, hint if stuck.\n', 'bos-dim'); window.bbFound?.('terminal'); }
      else if (/^(boardy|root|admin|bond)$/i.test(v.trim())) print('Password: ********\nLogin incorrect. That account is not available to visitors. Try guest.');
      else print('Login incorrect. Visitors may log in as guest.');
      setPS(); return;
    }
    echo(v); run(v); setPS();
  });
  const complete = () => {
    const v = inp.value, parts = v.split(/\s+/), last = parts[parts.length - 1] || '';
    if (parts.length === 1) { const m = Object.keys(C).filter((c) => c.startsWith(last.toLowerCase())); if (m.length === 1) { inp.value = m[0] + ' '; return; } if (m.length) { print(m.join('  ')); return; } }
    const slash = last.lastIndexOf('/'), dir = slash >= 0 ? last.slice(0, slash + 1) : '', stem = last.slice(slash + 1);
    const dp = locate(dir || '.'), n = node(dp); if (!n || n.t !== 'd' || blocked(dp)) return;
    const m = Object.keys(n.kids).filter((k) => k.toLowerCase().startsWith(stem.toLowerCase()) && (stem.startsWith('.') || !k.startsWith('.')));
    if (m.length === 1) { parts[parts.length - 1] = dir + m[0] + (n.kids[m[0]].t === 'd' ? '/' : ''); inp.value = parts.join(' '); }
    else if (m.length) print(m.join('  '));
  };
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); complete(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (hist.length) { hi = Math.max(0, hi - 1); inp.value = hist[hi] || ''; } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; }
    else if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); print((user ? prompt() : 'login: ') + inp.value + '^C'); inp.value = ''; }
    else if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); out.textContent = ''; }
    else if (e.key === 'Escape') close();
  });
  W.querySelectorAll('.bos-keys button').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.k;
    if (k === 'tab') complete();
    else if (k === 'up') inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    else if (k === 'down') inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    else if (k === 'ctrlc') inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', ctrlKey: true }));
    else if (k === 'ls' || k === 'hint') { inp.value = k; form.requestSubmit(); }
    else inp.value = k;
    inp.focus();
  }));
  W.addEventListener('click', (e) => { if (!e.target.closest('button') && !getSelection().toString()) inp.focus(); });
  W.querySelector('.bos-x').onclick = () => close();

  let lastFocus = null;
  function open() {
    if (W.isConnected) { inp.focus(); return; }
    lastFocus = d.activeElement; d.body.append(W); d.documentElement.classList.add('bos-open');
    if (!out.childElementCount) boot(); else { setPS(); inp.focus(); }
  }
  function close() { W.remove(); d.documentElement.classList.remove('bos-open'); lastFocus?.focus?.(); }
  window.bbTerminal = { open, close };
})();
