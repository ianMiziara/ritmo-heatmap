import { describe, it, expect } from "vitest";
import { createSeed } from "../data/seed";
import {
  validatePlan,
  validateExecution,
  remainingSeconds,
  safeVideoUrl,
  weeklyGoal,
  inactivityThreshold,
} from "./validation";
import { nextDay } from "./metrics";
describe("validação e continuidade", () => {
  it("valida dias não visíveis do editor e rejeita séries fracionadas", () => {
    const plan = createSeed().plans[0];
    plan.days[2].exercises[0].sets = 1.5;
    expect(validatePlan(plan)).toContain("Treino C");
  });
  it("rejeita carga inválida e repetições não inteiras", () => {
    const day = createSeed().plans[0].days[0];
    const entries = day.exercises.map((e) => ({
      plannedExerciseId: e.id,
      skipped: false,
      sets: [{ load: 20, reps: 12 }],
    }));
    entries[0].sets[0].load = -1;
    expect(validateExecution(day, entries, true, 20)).toContain("cargas");
    entries[0].sets[0] = { load: 20, reps: 1.5 };
    expect(validateExecution(day, entries, true, 20)).toContain("inteiras");
  });
  it("não permite concluir enquanto há exercício sem decisão", () => {
    expect(
      validateExecution(createSeed().plans[0].days[0], [], false, 20),
    ).toContain("todos");
  });
  it("valida minutos de cardio e mantém registros sem séries válidos", () => {
    const day = createSeed().plans[0].days[0];
    const entries = day.exercises.map((e) => ({
      plannedExerciseId: e.id,
      skipped: false,
    }));
    expect(validateExecution(day, entries, true, 0)).toContain("minutos");
    expect(validateExecution(day, entries, false, 0)).toBeNull();
  });
  it("continua a sequência após editar uma versão do plano", () => {
    const db = createSeed();
    const plan = { ...db.plans[0], id: "new-version" };
    const log = { ...db.logs[0], dayId: plan.days[1].id };
    expect(nextDay(plan, [log]).label).toBe("C");
    expect(nextDay(plan, [{ ...log, studentId: "outro" }]).label).toBe("A");
  });
  it("calcula descanso por horário absoluto, inclusive após suspensão", () => {
    expect(remainingSeconds(61000, 1000)).toBe(60);
    expect(remainingSeconds(61000, 60999)).toBe(1);
    expect(remainingSeconds(61000, 90000)).toBe(0);
  });
  it("rejeita esquemas de URL executáveis", () => {
    expect(safeVideoUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeVideoUrl("https://example.com/video")).toBe(
      "https://example.com/video",
    );
  });
  it("mantém valores padrão dos usuários antigos", () => {
    const user = createSeed().users[1];
    expect(weeklyGoal(user)).toBe(3);
    expect(inactivityThreshold(user)).toBe(5);
    expect(weeklyGoal({ ...user, weeklyGoal: 4 })).toBe(4);
  });
});
