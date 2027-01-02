import { describe, expect, it } from "vitest";
import type { WorkoutLog, WorkoutPlan } from "./models";
import {
  dayStatus,
  goalStreak,
  lastPerformance,
  rhythmWeeks,
  sessionTarget,
  setTarget,
} from "./rhythm";

// Sexta-feira; a semana começa em 28/12.
const now = new Date("2027-01-01T12:00:00");
const log = (
  date: string,
  status: WorkoutLog["status"] = "concluido",
  extra: Partial<WorkoutLog> = {},
): WorkoutLog => ({
  id: `${date}-${status}`,
  studentId: "s",
  planId: "p1",
  dayId: "d",
  date,
  status,
  exerciseLogs: [],
  cardioDone: false,
  ...extra,
});
const plan = (id: string): WorkoutPlan => ({
  id,
  studentId: "s",
  name: id,
  split: "custom",
  active: true,
  createdAt: "",
  days: [
    {
      id: "d",
      label: "A",
      muscleGroups: [],
      exercises: [{ id: `${id}-e`, exerciseId: "supino", sets: 3, reps: "8" }],
    },
  ],
});

describe("mapa de ritmo", () => {
  it("monta semanas de segunda a domingo terminando na atual", () => {
    const weeks = rhythmWeeks([log("2026-12-30", "parcial")], 2, now);
    expect(weeks.map((w) => w[0].date)).toEqual(["2026-12-21", "2026-12-28"]);
    expect(weeks[1][2].status).toBe("parcial");
    expect(weeks[1][4]).toMatchObject({ today: true, future: false });
    expect(weeks[1][5].future).toBe(true);
  });
  it("usa o melhor registro quando há mais de um no dia", () => {
    expect(
      dayStatus(
        [log("2026-12-30", "nao_realizado"), log("2026-12-30", "parcial")],
        "2026-12-30",
      ),
    ).toBe("parcial");
  });
});

describe("semanas seguidas na meta", () => {
  it("não quebra enquanto a semana atual está em andamento", () => {
    const logs = ["2026-12-21", "2026-12-23", "2026-12-15", "2026-12-16"].map(
      (d) => log(d),
    );
    expect(goalStreak(logs, 2, now)).toBe(2);
    logs.push(log("2026-12-28"), log("2026-12-30"));
    expect(goalStreak(logs, 2, now)).toBe(3);
  });
  it("faltas não contam e uma semana abaixo da meta encerra a sequência", () => {
    expect(
      goalStreak(
        [log("2026-12-21", "nao_realizado"), log("2026-12-15")],
        1,
        now,
      ),
    ).toBe(0);
  });
});

describe("última carga", () => {
  const planned = plan("p1").days[0].exercises[0];
  const entry = (planId: string, load: number, skipped = false) => ({
    planId,
    exerciseLogs: [
      { plannedExerciseId: `${planId}-e`, skipped, sets: [{ load, reps: 9 }] },
    ],
  });
  const plans = [plan("p1"), plan("p2")];
  it("encontra o exercício em versões anteriores do plano e ignora pulados", () => {
    const logs = [
      log("2026-12-20", "concluido", entry("p1", 30)),
      log("2026-12-28", "parcial", entry("p2", 50, true)),
      log("2026-12-29", "concluido", {
        ...entry("p1", 99),
        studentId: "outro",
      }),
    ];
    expect(lastPerformance("supino", "s", plans, logs)).toMatchObject({
      date: "2026-12-20",
      sets: [{ load: 30 }],
    });
    expect(lastPerformance("remada", "s", plans, logs)).toBeUndefined();
  });
  it("acompanha a carga de hoje só quando ela mudou", () => {
    const sets = [{ load: 30 }, { load: 35 }, { load: 40 }];
    const last = { date: "", planId: "p1", sets };
    const next = (load: number, done = true) =>
      sessionTarget(planned, "p1", last, 1, [{ load }], [done]).load;
    expect(next(30)).toBe(35);
    expect(next(42.5)).toBe(42.5);
    expect(next(42.5, false)).toBe(35);
    expect(
      sessionTarget(planned, "p1", last, 2, [{ load: 42.5 }], [true]).load,
    ).toBe(42.5);
    expect(
      sessionTarget(planned, "p1", last, 0, [{ load: 42.5 }], [true]).load,
    ).toBe(30);
  });
  it("repete a última carga no mesmo plano e respeita a do personal em um novo", () => {
    const last = { date: "", planId: "p1", sets: [{ load: 30, reps: 9 }] };
    const suggested = { ...planned, suggestedLoad: 20, reps: "10–12" };
    expect(setTarget(suggested, "p1", last, 2)).toEqual({ load: 30, reps: 9 });
    expect(setTarget(suggested, "p2", last, 0)).toEqual({ load: 20, reps: 10 });
    expect(
      setTarget({ ...planned, reps: "até a falha" }, "p1", undefined, 0),
    ).toEqual({ load: undefined, reps: undefined });
  });
});
