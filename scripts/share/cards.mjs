// Per-page share cards (1200x630) -> public/share/<name>.jpg. Run: node scripts/share/cards.mjs (needs playwright).
import { chromium } from 'playwright';
const CARDS = [
  ['agm', 'Year ended 31 December', 'Annual General<br>Meeting', 'Minutes prepared in advance. Proxy voting open.', 'x-boardroom-1024.jpg', '/agm'],
  ['stella', 'Annual Security Report', 'Stella has<br>the figures.', 'Prepared by the Chief of Market Surveillance & Security.', 's-post-1024.jpg', '/stella'],
  ['collection', 'Gallery 1', 'The Permanent<br>Collection', 'Recent acquisitions now on view. Admission is free. Leaving is also free.', 'c-spoon-1024.jpg', '/collection'],
  ['arcade', 'After hours', 'The Boardy<br>Arcade', 'Thirty cabinets. Free play. Finding it is your problem.', 'c-joystick-1024.jpg', '/arcade'],
  ['certificate', 'Supplementary materials', 'Certificate', 'Suitable for framing. Unsuitable for anything else.', 'c-key-1024.jpg', '/certificate'],
];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const here = new URL('./page-card.html', import.meta.url).href;
for (const [n, k, t, s, i, path] of CARDS) {
  const q = new URLSearchParams({ k, t, s, i, p: path });
  await p.goto(`${here}?${q}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await p.screenshot({ path: `public/share/${n}.jpg`, type: 'jpeg', quality: 86 }); console.log(n);
}
await b.close();
