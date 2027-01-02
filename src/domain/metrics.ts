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
/** Carga vezes repetições de todas as séries anotadas, em kg. */
export const volume = (logs: WorkoutLog[]) =>
  completed(logs)
    .flatMap((l) => l.exerciseLogs)
    .filter((e) => !e.skipped)
    .flatMap((e) => e.sets ?? [])
    .reduce((sum, s) => sum + (s?.load ?? 0) * (s?.reps ?? 0), 0);
/** Estimativa: 45 s por série, mais os descansos e o cardio. */
export const estimatedMinutes = (day: WorkoutDay) =>
  Math.max(
    5,
    Math.round(
      (day.exercises.reduce(
        (sum, e) => sum + e.sets * (45 + (e.restSeconds ?? 60)),
        0,
      ) /
        60 +
        (day.cardio?.minutes ?? 0)) /
        5,
    ) * 5,
  );
export const workoutOf = (plans: WorkoutPlan[], log: WorkoutLog) =>
  plans.find((p) => p.id === log.planId)?.days.find((d) => d.id === log.dayId);
