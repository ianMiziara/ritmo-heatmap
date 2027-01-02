import { describe, expect, it } from "vitest";
import type { WorkoutDay, WorkoutLog } from "./models";
import { estimatedMinutes, volume } from "./metrics";
const log = (extra: Partial<WorkoutLog> = {}): WorkoutLog => ({
  id: "l",
  studentId: "s",
  planId: "p",
  dayId: "d",
  date: "2027-01-01",
  status: "concluido",
  cardioDone: false,
  exerciseLogs: [
    {
      plannedExerciseId: "a",
      skipped: false,
      sets: [{ load: 40, reps: 10 }, { load: 42.5, reps: 8 }, { reps: 12 }],
    },
    { plannedExerciseId: "b", skipped: true, sets: [{ load: 90, reps: 9 }] },
    { plannedExerciseId: "c", skipped: false },
  ],
  ...extra,
});
describe("volume e duração", () => {
  it("soma carga vezes repetições, sem exercícios pulados", () => {
    expect(volume([log()])).toBe(740);
    expect(volume([log(), log({ status: "nao_realizado" })])).toBe(740);
    expect(volume([])).toBe(0);
  });
  it("estima a duração em múltiplos de 5 minutos", () => {
    const day: WorkoutDay = {
      id: "d",
      label: "A",
      muscleGroups: [],
      exercises: [
        { id: "a", exerciseId: "x", sets: 4, reps: "10", restSeconds: 90 },
      ],
      cardio: { required: false, minutes: 20 },
    };
    expect(estimatedMinutes(day)).toBe(30);
    expect(estimatedMinutes({ ...day, exercises: [], cardio: undefined })).toBe(
      5,
    );
  });
});
