export const CATEGORIES = [
  { id: "home", label: "Home team goal", short: "Home goal" },
  { id: "away", label: "Away team goal", short: "Away goal" },
  { id: "penalty", label: "Penalty", short: "Penalty" },
  { id: "start", label: "Match start", short: "Match start" },
  { id: "break", label: "Break music", short: "Break music" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function isCategoryId(value: unknown): value is CategoryId {
  return CATEGORIES.some((c) => c.id === value);
}

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
