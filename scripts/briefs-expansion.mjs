// Expansion round (Bond 2026-12-09): AGM, Stella's security report, recent acquisitions, winter cover.
// Same hand as the launch plates: black-on-cream steel engraving matching _ref/style.png.
import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
const STELLA = `${process.env.HOME}/bondbellandco/site/images/portrait-stella.jpg`;
const S = [
  ['X1', 'x-boardroom', 'landscape 1536x1024', 'a grand wood-panelled boardroom with an extremely long polished table that recedes into the distance; there is exactly ONE chair in the whole room, a high-backed leather chair at the near end of the table; every other place along the table is empty, with no chairs at all; a single water carafe and one glass beside the chair; tall windows along one wall', null],
  ['X2', 'x-gavel', 'square 1024x1024', 'a wooden gavel resting on its round sound block, three-quarter view, museum-catalogue presentation', null],
  ['X3', 's-post', 'portrait 1024x1536', 'Stella, the small long-haired English cream miniature dachshund from _ref/stella.jpg, sitting upright and alert on the arm of an armchair beside a window, keeping watch outside; dignified, on duty', 'stella'],
  ['X4', 's-bark', 'landscape 1536x1024', 'Stella, the small long-haired English cream miniature dachshund from _ref/stella.jpg, mid-bark with ears flying, facing a front door with a brass letterbox; a small parcel lies on the doormat; comic but dignified', 'stella'],
  ['X5', 's-asleep', 'landscape 1536x1024', 'Stella, the small long-haired English cream miniature dachshund from _ref/stella.jpg, fast asleep curled on a round cushion, off duty, one ear flopped over her eyes', 'stella'],
  ['X6', 'c-spoon', 'portrait 1024x1536', 'a single teaspoon with a noticeably bent handle, lying on a small stone plinth, museum-catalogue presentation', null],
  ['X7', 'c-sock', 'portrait 1024x1536', 'a single wool sock, alone, draped over a small stone plinth, museum-catalogue presentation', null],
  ['X8', 'c-remote', 'portrait 1024x1536', 'an old television remote control with its battery cover missing and the battery compartment empty, lying on a small stone plinth, museum-catalogue presentation; the buttons are plain and unlabelled', null],
  ['X9', 'portrait-winter', 'portrait 1024x1536', 'the exact scene, man and composition of _ref/cover.png (the same man with the same face, curly hair, build and pose, relaxing in the same wooden beach chair with a book, the same striped umbrella and the same shingled cottages on the dune behind) but in deep winter: snow covers the beach, the dune grass and the cottage roofs; snow is settling on the open umbrella; he wears a thick scarf and a knitted hat with the same shirt and shorts, still barefoot, still perfectly content; gently falling snow', 'cover'],
];
for (const [n, slug, size, subject, ref] of S) {
  const d = `visuals/inbox/${n}-${slug}/_ref`; mkdirSync(d, { recursive: true });
  copyFileSync('visuals/inbox/_portrait-ref/style.png', `${d}/style.png`);
  if (ref === 'stella') copyFileSync(STELLA, `${d}/stella.jpg`);
  if (ref === 'cover') copyFileSync('visuals/inbox/portrait-q/raw-1.png', `${d}/cover.png`);
  writeFileSync(`visuals/prompts/${n}-${slug}.md`, `# Brief ${n}: ${slug}

You are an engraver. Work ONLY inside the current directory.

## Style: match \`_ref/style.png\` exactly
The same hand and medium as that plate: fine steel-plate line engraving in black ink on warm cream paper (about #F6F0E4), tone built only from engraved lines, cross-hatching and stipple, crisp contours, a soft vignette fading to bare cream paper at the edges. No colour, no gradients, no pencil smudging, no 3D render look. (Use the reference only for technique unless the subject says otherwise.)
${ref ? `\nReference for the subject: \`_ref/${ref === 'stella' ? 'stella.jpg' : 'cover.png'}\`. Pass it to the image tool as an input image and keep the subject recognisably the same.\n` : ''}
## Subject
${subject}.

## Method
1. Use your built-in image generation tool, ${size}, with generous cream margins.
2. Save the untouched result as \`raw-1.png\` and a second, different variant as \`raw-2.png\`. Do not edit them.

## Must not appear
No text, letters, numerals, logos, brand names, frames, borders, stamps, or watermarks.${ref === 'stella' || ref === 'cover' ? '' : ' No people.'}

## Report
Write \`NOTES.md\` with the exact prompt you used for each variant.
`);
}
console.log(S.length);
