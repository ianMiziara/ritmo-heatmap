import type { WorkoutPlan, WorkoutDay, ExerciseLog, User } from "./models";
export const weeklyGoal = (user?: User) => user?.weeklyGoal ?? 3;
export const inactivityThreshold = (user?: User) => user?.inactivityDays ?? 5;
const within = (value: number, min: number, max: number) =>
  Number.isFinite(value) && value >= min && value <= max;
export function validatePlan(plan: WorkoutPlan): string | null {
  if (!plan.name.trim()) return "Dê um nome ao treino.";
  if (!plan.days.length || plan.days.length > 10)
    return "Escolha de 1 a 10 dias.";
  for (const day of plan.days) {
    const prefix = `Treino ${day.label}: `;
    if (!day.exercises.length)
      return prefix + "adicione pelo menos um exercício.";
    for (const exercise of day.exercises) {
      if (!Number.isInteger(exercise.sets) || !within(exercise.sets, 1, 20))
        return prefix + "as séries devem ser um número inteiro entre 1 e 20.";
      if (!exercise.reps.trim()) return prefix + "preencha as repetições.";
      if (
        exercise.restSeconds !== undefined &&
        !within(exercise.restSeconds, 0, 600)
      )
        return prefix + "o descanso deve ficar entre 0 e 600 segundos.";
      if (
        exercise.suggestedLoad !== undefined &&
        !within(exercise.suggestedLoad, 0, 1000)
      )
        return prefix + "revise a carga sugerida.";
    }
    if (
      day.cardio?.minutes !== undefined &&
      !within(day.cardio.minutes, 1, 600)
    )
      return prefix + "o cardio deve durar de 1 a 600 minutos.";
  }
  return null;
}
export function validateExecution(
  day: WorkoutDay,
  entries: ExerciseLog[],
  cardio: boolean,
  minutes: number,
): string | null {
  if (
    !day.exercises.length ||
    day.exercises.some(
      (p) => !entries.some((e) => e.plannedExerciseId === p.id),
    )
  )
    return "Marque todos os exercícios como feito ou pulei.";
  for (const entry of entries) {
    for (const set of entry.sets ?? []) {
      if (!set) continue;
      if (set.load !== undefined && !within(set.load, 0, 1000))
        return "As cargas devem ficar entre 0 e 1000 kg.";
      if (
        set.reps !== undefined &&
        (!Number.isInteger(set.reps) || !within(set.reps, 0, 1000))
      )
        return "Informe repetições inteiras entre 0 e 1000.";
    }
  }
  if (cardio && !within(minutes, 1, 600))
    return "Informe de 1 a 600 minutos de cardio.";
  return null;
}
export function safeVideoUrl(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
export const remainingSeconds = (deadline: number, now = Date.now()) =>
  Math.max(0, Math.ceil((deadline - now) / 1000));
