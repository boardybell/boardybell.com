// Expansion (Bond 2026-12-09): Annual General Meeting, Stella's security report, recent acquisitions,
// seasonal covers and per-page share cards. House rules still apply: no firm names, no em dashes,
// no figures about money, returns or markets of any real kind.

// ---------- Seasonal covers ----------
// The site rebuilds monthly (pages.yml schedule), so the cover follows the season. Seasons without a
// drawing fall back to the launch portrait.
export const SEASON_COVERS: Record<'winter' | 'spring' | 'summer' | 'autumn', string | null> = {
  winter: 'portrait-winter',
  spring: null,
  summer: null,
  autumn: null,
};
export function seasonCover(fallback: string, d = new Date()): string {
  const m = d.getUTCMonth();
  const s = m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
  return SEASON_COVERS[s] ?? fallback;
}

// ---------- Annual General Meeting ----------
export const AGM = {
  title: 'Annual General Meeting',
  held: 'To be held on 31 December 2026 at the usual table. Minutes prepared in advance, to save time.',
  present: [
    ['Present', 'The Chairman. Also the board. Also the shareholders.'],
    ['Apologies', 'None received. None expected.'],
    ['Quorum', 'Confirmed by looking around.'],
    ['In attendance', 'Stella, in an observing capacity, from under the table.'],
  ],
  items: [
    ['Minutes of the previous meeting', 'There was no previous meeting. The minutes were approved as a fair record of it.'],
    ['Umbrellas', 'Motion to continue owning three umbrellas. Carried, 1-0. The umbrellas abstained.'],
    ['The lamp', 'Motion to leave the lamp on. Carried, 1-0, retroactively.'],
    ['Election of directors', 'One candidate stood for one seat. He won comfortably and thanked his supporter.'],
    ['Remuneration', 'The Chairman left the room for this item and could not find anyone to discuss it with. Deferred to next year.'],
    ['Any other business', 'Stella raised a matter concerning the delivery man. Noted. Referred to the security report.'],
  ],
  close: 'There being no further business, the gavel was struck once, gently, so as not to wake anyone.',
  proxyTitle: 'Proxy voting',
  proxyIntro: 'Shareholders unable to attend may vote by proxy. Every vote is received with gratitude.',
  resolutions: [
    'That the umbrellas be retained.',
    'That the lamp be left on.',
    'That next year be roughly the same length as this one.',
  ],
  proxyThanks: [
    'Thank you. Your proxy has been received and counted. It has not been counted towards anything.',
    'Thank you. Your vote has been recorded in the minutes, which were written last week.',
    'Received. The board has noted your position and will be doing what it was going to do.',
  ],
};

// ---------- Stella's annual security report ----------
export const STELLA = {
  title: 'Annual Security Report',
  by: 'Prepared by Stella, Chief of Market Surveillance & Security',
  intro: 'The premises were secured for a full year. Management thanks the Chief for her service, which was continuous, loud and, by her own account, decisive.',
  threats: [
    ['Delivery man', '14 visits', 'Neutralised each time. Returned each time.'],
    ['Vacuum cleaner', '1', 'Ongoing. The matter remains open.'],
    ['Squirrels', '212', 'Contained to the yard. The yard remains contested.'],
    ['Doorbells on television', '37', 'False alarms. Vigilance maintained regardless.'],
    ['Unexplained noises', '1,108', 'All investigated. Most were the refrigerator.'],
    ['The mirror', '1', 'Stood down once identified.'],
  ],
  chartTitle: 'Bark volume, monthly, 2026',
  chartNote: 'Barks per month, as estimated by the household. The December spike is attributed to the delivery season. July is attributed to fireworks, which the Chief does not recognise.',
  // monthly barks, Jan to Dec (sum 4,212)
  barks: [262, 238, 271, 289, 302, 318, 512, 296, 284, 331, 402, 707],
  plates: [
    ['s-bark', 'Incident 0412. The parcel was not, in the end, a threat.'],
    ['s-asleep', 'Off duty. Monitoring continues by other means.'],
  ],
  sign: 'Stella',
  signNote: 'Pawprint on file.',
};

// ---------- Recent acquisitions (Permanent Collection) ----------
export const ACQUISITIONS = {
  title: 'Recent acquisitions',
  quarter: 'Fourth quarter 2026',
  intro: 'The collection grows each quarter. New works are hung as they arrive, which is to say whenever something is found down the back of a drawer.',
  works: [
    { img: 'c-spoon', title: 'Teaspoon', medium: 'Stainless steel, bent', label: 'Bent at the neck in circumstances the owner declines to discuss.', provenance: 'Gift of the dishwasher.', acc: 'BB.2026.4.1' },
    { img: 'c-sock', title: 'Sock, one of a pair', medium: 'Wool', label: 'Its pair remains at large. No reward has been offered.', provenance: 'Recovered from the dryer, which has made no statement.', acc: 'BB.2026.4.2' },
    { img: 'c-remote', title: 'Remote control', medium: 'Plastic, batteries absent', label: 'The batteries were borrowed for something more important in 2024 and have not been returned.', provenance: 'Acquired with the television. Has outlasted it.', acc: 'BB.2026.4.3' },
  ],
};

// ---------- Cross-links from the Annual Report ----------
export const ALSO_FILED = {
  title: 'Also filed',
  links: [
    { href: 'agm/', label: 'Minutes of the Annual General Meeting', note: 'Prepared in advance. Proxy voting open.' },
    { href: 'stella/', label: 'Annual Security Report', note: 'By Stella, Chief of Market Surveillance & Security.' },
  ],
};

export const EXTRA_ALT: Record<string, string> = {
  'portrait-winter': 'An engraved portrait of Boardy in a beach chair under a striped umbrella, in a scarf and knitted hat, with snow on the beach and on the shingled cottages behind.',
  'x-boardroom': 'An engraving of a long panelled boardroom with a single leather chair at the near end of a very long table.',
  'x-gavel': 'An engraving of a wooden gavel resting on its block.',
  's-post': 'An engraving of Stella, a small cream long-haired dachshund, keeping watch from the arm of a chair by a window.',
  's-bark': 'An engraving of Stella barking at a front door with a small parcel on the mat.',
  's-asleep': 'An engraving of Stella asleep on a round cushion.',
  'c-spoon': 'An engraving of a bent teaspoon on a small stone plinth.',
  'c-sock': 'An engraving of a single wool sock draped over a small stone plinth.',
  'c-remote': 'An engraving of a television remote control with an empty battery compartment, on a small stone plinth.',
};
