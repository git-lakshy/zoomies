/** Same decay the database uses for the Hot feed. */
export function hotScore(
  interest: number,
  comments: number,
  createdAt: Date,
  now: Date = new Date(),
): number {
  const hours = Math.max(0, now.getTime() - createdAt.getTime()) / 3_600_000;
  const raw = (interest * 3 + comments * 2 + 1) / (hours + 2) ** 1.15;
  return Math.round(raw * 10_000) / 10_000;
}
