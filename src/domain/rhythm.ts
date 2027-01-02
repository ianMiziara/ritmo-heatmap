import {
  addDays,
  differenceInCalendarWeeks,
  format,
  parseISO,
  startOfWeek,
  subWeeks,
} from "date-fns";
import type {
  ExerciseLog,
  PlannedExercise,
  WorkoutLog,
  WorkoutPlan,
} from "./models";
import { completed, latestFirst } from "./metrics";

const dayKey = (date: Date) => format(date, "yyyy-MM-dd");
const monday = (date: Date) => startOfWeek(date, { weekStartsOn: 1 });

export interface RhythmDay {
  date: string;
  status?: WorkoutLog["status"];
  today: boolean;
  future: boolean;
}

/** Com mais de um registro no dia, vale o melhor deles. */
export function dayStatus(logs: WorkoutLog[], date: string) {
  const found = logs.filter((l) => l.date === date).map((l) => l.status);
  return (["concluido", "parcial", "nao_realizado"] as const).find((s) =>
    found.includes(s),
  );
}

/** Semanas de segunda a domingo, da mais antiga para a atual. */
export function rhythmWeeks(
  logs: WorkoutLog[],
  weeks: number,
  now = new Date(),
): RhythmDay[][] {
  const first = subWeeks(monday(now), weeks - 1);
  const today = dayKey(now);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = dayKey(addDays(first, week * 7 + day));
      return {
        date,
        status: dayStatus(logs, date),
        today: date === today,
        future: date > today,
      };
    }),
  );
}

/** Semanas seguidas com a meta batida. A semana atual só soma, nunca quebra. */
export function goalStreak(logs: WorkoutLog[], goal: number, now = new Date()) {
  const counts = new Map<number, number>();
  for (const log of completed(logs)) {
    const ago = differenceInCalendarWeeks(now, parseISO(log.date), {
      weekStartsOn: 1,
    });
    counts.set(ago, (counts.get(ago) ?? 0) + 1);
  }
  const met = (ago: number) => (counts.get(ago) ?? 0) >= goal;
  let streak = met(0) ? 1 : 0;
  for (let ago = 1; met(ago); ago++) streak++;
  return streak;
}

export interface LastPerformance {
  date: string;
  planId: string;
  sets: NonNullable<ExerciseLog["sets"]>;
}

/** Última vez que o aluno anotou séries do exercício, em qualquer versão do plano. */
export function lastPerformance(
  exerciseId: string,
  studentId: string,
  plans: WorkoutPlan[],
  logs: WorkoutLog[],
): LastPerformance | undefined {
  for (const log of completed(logs)
    .filter((l) => l.studentId === studentId)
    .sort(latestFirst)) {
    const planned = plans
      .find((p) => p.id === log.planId)
      ?.days.find((d) => d.id === log.dayId)
      ?.exercises.filter((e) => e.exerciseId === exerciseId);
    for (const { id } of planned ?? []) {
      const entry = log.exerciseLogs.find(
        (e) => e.plannedExerciseId === id && !e.skipped,
      );
      const sets = (entry?.sets ?? []).filter(
        (s) => s && (s.load !== undefined || s.reps !== undefined),
      );
      if (sets.length) return { date: log.date, planId: log.planId, sets };
    }
  }
}

/**
 * Valores oferecidos para uma série. A última execução vale enquanto o plano
 * for o mesmo; em um plano novo, a carga definida pelo personal tem prioridade.
 */
export function setTarget(
  planned: PlannedExercise,
  planId: string,
  last: LastPerformance | undefined,
  index: number,
): { load?: number; reps?: number } {
  const previous =
    last && (last.sets[index] ?? last.sets[last.sets.length - 1]);
  const samePlan = last?.planId === planId;
  const firstNumber = planned.reps.match(/^\s*(\d+)/)?.[1];
  const plannedReps = firstNumber ? Number(firstNumber) : undefined;
  return {
    load: samePlan
      ? (previous?.load ?? planned.suggestedLoad)
      : (planned.suggestedLoad ?? previous?.load),
    reps: samePlan
      ? (previous?.reps ?? plannedReps)
      : (plannedReps ?? previous?.reps),
  };
}

/** Se a carga mudou hoje, as séries seguintes acompanham a última feita. */
export function sessionTarget(
  planned: PlannedExercise,
  planId: string,
  last: LastPerformance | undefined,
  index: number,
  today: ExerciseLog["sets"] = [],
  done: boolean[] = [],
) {
  const target = setTarget(planned, planId, last, index);
  const latest = done.lastIndexOf(true, index - 1);
  if (index === 0 || latest < 0) return target;
  const load = today[latest]?.load;
  const changed =
    load !== undefined &&
    load !== setTarget(planned, planId, last, latest).load;
  return changed ? { ...target, load } : target;
}
