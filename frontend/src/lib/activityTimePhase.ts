export type ActivityTimePhase = "upcoming" | "ongoing" | "ended";

export const ACTIVITY_TIME_PHASES: ActivityTimePhase[] = ["ongoing", "upcoming", "ended"];

export const DEFAULT_ACTIVITY_TIME_FILTER: ActivityTimePhase[] = ["ongoing", "upcoming"];

export const ACTIVITY_TIME_PHASE_COLORS: Record<ActivityTimePhase, string> = {
  upcoming: "bg-cyan-100 text-cyan-700",
  ongoing: "bg-yellow-100 text-yellow-700",
  ended: "bg-gray-100 text-gray-700",
};

export function getActivityTimePhase(
  startDate: string | null,
  endDate: string | null,
): ActivityTimePhase | null {
  if (!startDate || !endDate) return null;
  const now = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Shanghai" });
  const start = startDate.split("T")[0];
  const end = endDate.split("T")[0];
  if (now < start) return "upcoming";
  if (now >= start && now <= end) return "ongoing";
  return "ended";
}