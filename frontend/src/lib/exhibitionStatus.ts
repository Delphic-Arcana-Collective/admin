export const EXHIBITION_DECISION_STATUSES = [
  "concerned",
  "pending_discussion",
  "not_considering",
  "planned",
] as const;

export type ExhibitionDecisionStatusCode = (typeof EXHIBITION_DECISION_STATUSES)[number];

export const DEFAULT_EXHIBITION_DECISION_STATUS: ExhibitionDecisionStatusCode = "pending_discussion";

const STATUS_SET = new Set<string>(EXHIBITION_DECISION_STATUSES);

export function isExhibitionDecisionStatus(value: string): value is ExhibitionDecisionStatusCode {
  return STATUS_SET.has(value);
}

export const EXHIBITION_DECISION_STATUS_COLORS: Record<ExhibitionDecisionStatusCode, string> = {
  concerned: "bg-yellow-100 text-yellow-700",
  not_considering: "bg-red-100 text-red-700",
  pending_discussion: "bg-gray-100 text-gray-700",
  planned: "bg-green-100 text-green-700",
};