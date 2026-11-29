import Fuse from 'fuse.js';

export interface CampusPlace {
  id: string;
  name: string;
  aliases: string[];
}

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

const FUZZY_SKIP = new Set(['college', 'campus', 'kia', 'blr', 'ksr', 'ypr', 'bsk']);

export function foldPlace(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function trigrams(value: string): Set<string> {
  const padded = `  ${value} `;
  const grams = new Set<string>();
  for (let index = 0; index < padded.length - 2; index += 1) {
    grams.add(padded.slice(index, index + 3));
  }
  return grams;
}

function similarity(left: string, right: string): number {
  if (!left || !right) return 0;
  if (left === right) return 1;
  const a = trigrams(left);
  const b = trigrams(right);
  let shared = 0;
  for (const gram of a) {
    if (b.has(gram)) shared += 1;
  }
  return (2 * shared) / (a.size + b.size);
}

function closeEnough(query: string, candidate: string): boolean {
  if (candidate.length < 6 || FUZZY_SKIP.has(candidate)) return false;
  const gap = Math.abs(candidate.length - query.length);
  if (gap > 3) return false;
  return similarity(query, candidate) >= 0.3;
}

export function resolvePlace(query: string): string | null {
  const folded = foldPlace(query);
  if (!folded) return null;
  for (const place of PLACES) {
    if (foldPlace(place.name) === folded) return place.id;
    if (place.aliases.some((alias) => foldPlace(alias) === folded)) return place.id;
  }
  if (folded.length < 5) return null;
  let best: { id: string; score: number } | null = null;
  for (const place of PLACES) {
    const candidates = [place.name, ...place.aliases].map(foldPlace);
    for (const candidate of candidates) {
      if (!closeEnough(folded, candidate)) continue;
      const score = similarity(folded, candidate);
      if (!best || score > best.score) best = { id: place.id, score };
    }
  }
  return best?.id ?? null;
}

const fuse = new Fuse(
  PLACES.flatMap((place) =>
    [place.name, ...place.aliases].map((text) => ({ id: place.id, text })),
  ),
  {
    keys: ['text'],
    threshold: 0.42,
    ignoreLocation: true,
    includeScore: true,
    minMatchCharLength: 2,
  },
);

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
  for (const hit of fuse.search(query)) push(hit.item.id);
  return out;
}
