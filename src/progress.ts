// How much the player did each day: one point for each note hit and each right answer.

const KEY = "sopilka-days";
export const DAILY_GOAL = 30;
const KEPT_DAYS = 60;

type Days = Record<string, number>; // local date "YYYY-MM-DD" -> points

function dayKey(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  // The Swedish format is YYYY-MM-DD in local time.
  return date.toLocaleDateString("sv");
}

function load(): Days {
  return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Days;
}

export function addProgress(points: number): void {
  const days = load();
  days[dayKey(0)] = (days[dayKey(0)] ?? 0) + points;
  const kept = Object.entries(days).sort().slice(-KEPT_DAYS);
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept)));
}

export function todayPoints(): number {
  return load()[dayKey(0)] ?? 0;
}

/** Days in a row with the goal reached. A day that is not over yet does not break the streak. */
export function streakDays(): number {
  const days = load();
  const reached = (daysAgo: number) => (days[dayKey(daysAgo)] ?? 0) >= DAILY_GOAL;
  let streak = reached(0) ? 1 : 0;
  for (let daysAgo = 1; reached(daysAgo); daysAgo++) streak++;
  return streak;
}
