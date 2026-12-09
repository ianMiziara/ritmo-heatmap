import { describe, it, expect } from "vitest";
import { nextDay, executionStatus, weekCount } from "./metrics";
import { createSeed } from "../data/seed";
describe("regras de treino", () => {
  const db = createSeed();
  const plan = db.plans[0];
  it("começa em A sem histórico e avança com execução parcial", () => {
    expect(nextDay(plan, []).label).toBe("A");
    expect(
      nextDay(plan, [
        { ...db.logs[0], dayId: plan.days[1].id, status: "parcial" },
      ]).label,
    ).toBe("C");
  });
  it("retorna para A depois de C e ignora falta", () => {
    expect(
      nextDay(plan, [{ ...db.logs[0], dayId: plan.days[2].id }]).label,
    ).toBe("A");
    expect(
      nextDay(plan, [{ ...db.logs[0], status: "nao_realizado" }]).label,
    ).toBe("A");
  });
  it("exercício pulado ou cardio obrigatório ausente deixa parcial", () => {
    const day = plan.days[0];
    const entries = day.exercises.map((e) => ({
      plannedExerciseId: e.id,
      skipped: false,
    }));
    expect(executionStatus(day, entries, true)).toBe("concluido");
    expect(executionStatus(day, entries, false)).toBe("parcial");
    expect(
      executionStatus(
        day,
        [{ ...entries[0], skipped: true }, ...entries.slice(1)],
        true,
      ),
    ).toBe("parcial");
  });
  it("conta apenas a semana atual, de segunda a domingo", () => {
    const base = db.logs[0];
    expect(
      weekCount(
        [
          { ...base, date: "2026-11-16" },
          { ...base, date: "2026-11-15" },
          { ...base, date: "2026-11-17", status: "nao_realizado" },
        ],
        new Date("2026-11-17T12:00:00"),
      ),
    ).toBe(1);
  });
  it("usa a última execução quando há dois treinos no mesmo dia", () => {
    const base = db.logs[0];
    expect(
      nextDay(plan, [
        { ...base, dayId: plan.days[0].id, recordedAt: "2026-11-17T09:00:00Z" },
        { ...base, dayId: plan.days[1].id, recordedAt: "2026-11-17T18:00:00Z" },
      ]).label,
    ).toBe("C");
  });
});
