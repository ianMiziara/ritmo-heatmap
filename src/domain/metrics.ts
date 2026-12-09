import {
  differenceInCalendarDays,
  endOfWeek,
  format,
  startOfWeek,
  parseISO,
} from "date-fns";
import type {
  WorkoutLog,
  WorkoutPlan,
  WorkoutDay,
  ExerciseLog,
} from "./models";
export const completed = (logs: WorkoutLog[]) =>
  logs.filter((l) => l.status !== "nao_realizado");
export const latestFirst = (a: WorkoutLog, b: WorkoutLog) =>
  b.date.localeCompare(a.date) ||
  (b.recordedAt ?? "").localeCompare(a.recordedAt ?? "");
export function weekCount(logs: WorkoutLog[], now = new Date()) {
  const start = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const end = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  return completed(logs).filter((l) => l.date >= start && l.date <= end).length;
}
export function inactiveDays(logs: WorkoutLog[]) {
  const last = completed(logs).sort(latestFirst)[0];
  return last
    ? differenceInCalendarDays(new Date(), parseISO(last.date))
    : null;
}
export function nextDay(plan: WorkoutPlan, logs: WorkoutLog[]) {
  const last = completed(logs)
    .filter(
      (l) =>
        l.studentId === plan.studentId &&
        plan.days.some((d) => d.id === l.dayId),
    )
    .sort(latestFirst)[0];
  const index = plan.days.findIndex((d) => d.id === last?.dayId);
  return plan.days[(index + 1) % plan.days.length];
}
export function executionStatus(
  day: WorkoutDay,
  entries: ExerciseLog[],
  cardio: boolean,
): WorkoutLog["status"] {
  return entries.some((e) => e.skipped) ||
    entries.length < day.exercises.length ||
    (day.cardio?.required && !cardio)
    ? "parcial"
    : "concluido";
}
