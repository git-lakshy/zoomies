export interface CampusPlace {
  id: string;
  name: string;
  aliases: string[];
}

export const PLACE_RULES = {
  minScore: 0.3,
  minQueryLength: 5,
  minCandidateLength: 6,
  maxLengthGap: 3,
  prefix: 3,
  skip: ['college', 'campus'],
} as const;

export const PLACES: CampusPlace[] = [
  {
    id: 'dsce',
    name: 'DSCE campus',
    aliases: [
      'dsce',
      'dayananda sagar',
      'dayananda sagar college of engineering',
      'ds college',
      'college',
      'campus',
      'dsce main gate',
      'dsce library',
    ],
  },
  {
    id: 'hostel',
    name: 'DSCE Hostel',
    aliases: ['hostel', 'dsce hostel', 'the hostel'],
  },
  {
    id: 'airport',
    name: 'Kempegowda International Airport',
    aliases: [
      'kempegowda',
      'kia',
      'blr',
      'airport',
      'bengaluru airport',
      'bangalore airport',
      'kempegowda airport',
      'kempegowda airport t1',
      'kempegowda international airport',
      'airport t2',
    ],
  },
  {
    id: 'majestic',
    name: 'Majestic',
    aliases: [
      'majestic',
      'ksr',
      'bengaluru city',
      'bengaluru city station',
      'bangalore city station',
      'krantivira sangolli rayanna',
      'city railway station',
      'ksr bengaluru station',
      'majestic interstate buses',
    ],
  },
  {
    id: 'yeshwantpur',
    name: 'Yeshwantpur',
    aliases: ['yeshwantpur', 'yeshwanthpur', 'ypr', 'yesvantpur', 'yeshwanthpur junction'],
  },
  {
    id: 'kr-puram',
    name: 'KR Puram',
    aliases: ['kr puram', 'k r puram', 'krpuram'],
  },
  {
    id: 'kumaraswamy',
    name: 'Kumaraswamy Layout metro',
    aliases: ['kumaraswamy', 'kumaraswamy layout', 'kumaraswamy layout metro'],
  },
  {
    id: 'banashankari',
    name: 'Banashankari',
    aliases: ['banashankari', 'bsk'],
  },
];

/** One tap from Home. The last few are plain names, not stops the database knows. */
export const QUICK_PLACES = [
  { name: 'Kempegowda International Airport', short: 'Airport', icon: 'airplane' },
  { name: 'Majestic', short: 'Majestic', icon: 'bus' },
  { name: 'Yeshwantpur', short: 'Yeshwantpur', icon: 'train' },
  { name: 'Electronic City', short: 'Electronic City', icon: 'business' },
  { name: 'Banashankari', short: 'Banashankari', icon: 'subway' },
  { name: 'Mysuru', short: 'Mysuru', icon: 'home' },
] as const;

/** How a stop is drawn and described in the picker. */
export const PLACE_LOOK: Record<
  string,
  { icon: 'school' | 'bed' | 'airplane' | 'bus' | 'train' | 'subway'; detail: string }
> = {
  dsce: { icon: 'school', detail: 'Main campus' },
  hostel: { icon: 'bed', detail: 'Campus hostel' },
  airport: { icon: 'airplane', detail: 'Terminals 1 and 2' },
  majestic: { icon: 'bus', detail: 'City station and bus stand' },
  yeshwantpur: { icon: 'train', detail: 'Railway junction' },
  'kr-puram': { icon: 'train', detail: 'Railway station' },
  kumaraswamy: { icon: 'subway', detail: 'Metro near campus' },
  banashankari: { icon: 'subway', detail: 'Metro and bus stand' },
};

/** The airport's full name takes two lines on a card. Full names stay on the ride itself. */
export function shortPlace(name: string): string {
  return name === 'Kempegowda International Airport' ? 'Kempegowda Airport' : name;
}

/** Common destinations the database has no stop for. They are matched by name. */
export const MORE_PLACES = [
  'Electronic City',
  'Whitefield',
  'Koramangala',
  'Indiranagar',
  'Mysuru',
  'Tumakuru',
];

const skip = new Set<string>(PLACE_RULES.skip);

export function foldPlace(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function trigrams(value: string): Set<string> {
  const grams = new Set<string>();
  for (const word of value.split(' ')) {
    if (!word) continue;
    const padded = `  ${word} `;
    for (let index = 0; index < padded.length - 2; index += 1) {
      grams.add(padded.slice(index, index + 3));
    }
  }
  return grams;
}

export function placeSimilarity(left: string, right: string): number {
  if (!left || !right) return 0;
  if (left === right) return 1;
  const a = trigrams(left);
  const b = trigrams(right);
  let shared = 0;
  for (const gram of a) {
    if (b.has(gram)) shared += 1;
  }
  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}

function wordsAlign(query: string, candidate: string): boolean {
  const queryWords = query.split(' ').filter(Boolean);
  const candidateWords = candidate.split(' ').filter(Boolean);
  return queryWords.every((word) =>
    candidateWords.some(
      (other) =>
        word.length >= PLACE_RULES.prefix &&
        other.length >= PLACE_RULES.prefix &&
        word.slice(0, PLACE_RULES.prefix) === other.slice(0, PLACE_RULES.prefix) &&
        placeSimilarity(word, other) >= PLACE_RULES.minScore,
    ),
  );
}

function phrases(place: CampusPlace): string[] {
  return [place.name, ...place.aliases].map(foldPlace);
}

export function resolvePlace(query: string): string | null {
  const folded = foldPlace(query);
  if (!folded) return null;

  for (const place of PLACES) {
    if (phrases(place).some((phrase) => phrase === folded)) return place.id;
  }

  let contained: { id: string; length: number } | null = null;
  const haystack = ` ${folded} `;
  for (const place of PLACES) {
    for (const phrase of phrases(place)) {
      if (!phrase.includes(' ')) continue;
      if (!haystack.includes(` ${phrase} `)) continue;
      const longer = !contained || phrase.length > contained.length;
      const sameLength =
        contained != null && phrase.length === contained.length && place.id < contained.id;
      if (longer || sameLength) contained = { id: place.id, length: phrase.length };
    }
  }
  if (contained) return contained.id;

  if (folded.length < PLACE_RULES.minQueryLength) return null;

  let best: { id: string; score: number } | null = null;
  for (const place of PLACES) {
    for (const phrase of phrases(place)) {
      if (phrase.length < PLACE_RULES.minCandidateLength || skip.has(phrase)) continue;
      if (Math.abs(phrase.length - folded.length) > PLACE_RULES.maxLengthGap) continue;
      if (!wordsAlign(folded, phrase)) continue;
      const score = placeSimilarity(folded, phrase);
      if (score < PLACE_RULES.minScore) continue;
      if (!best || score > best.score || (score === best.score && place.id < best.id)) {
        best = { id: place.id, score };
      }
    }
  }
  return best?.id ?? null;
}

export function suggestPlaces(query: string, limit = 6): CampusPlace[] {
  const folded = foldPlace(query);
  if (!folded) return PLACES.slice(0, limit);
  const seen = new Set<string>();
  const out: CampusPlace[] = [];
  const push = (id: string | null) => {
    if (!id || seen.has(id) || out.length >= limit) return;
    const place = PLACES.find((item) => item.id === id);
    if (!place) return;
    seen.add(id);
    out.push(place);
  };
  push(resolvePlace(query));
  for (const place of PLACES) {
    if (phrases(place).some((phrase) => phrase.startsWith(folded) && phrase !== folded)) {
      push(place.id);
    }
  }
  return out;
}

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function placesInsertValues(places: CampusPlace[] = PLACES): string {
  return places
    .map((place) => {
      const aliases = place.aliases.map((alias) => `      ${sqlString(alias)}`).join(',\n');
      return `  (\n    ${sqlString(place.id)},\n    ${sqlString(place.name)},\n    array[\n${aliases}\n    ]\n  )`;
    })
    .join(',\n');
}
