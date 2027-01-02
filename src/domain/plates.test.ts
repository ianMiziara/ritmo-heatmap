import { describe, expect, it } from "vitest";
import { platesFor, usesBarbell, workoutColor } from "./plates";
describe("anilhas", () => {
  it("monta a menor pilha que soma o peso", () => {
    expect(platesFor(30)).toEqual([25, 5]);
    expect(platesFor(29)).toEqual([25, 2.5, 1, 0.5]);
    expect(platesFor(50)).toEqual([25, 25]);
    expect(platesFor(0)).toEqual([]);
    expect(platesFor(0.25)).toEqual([]);
  });
  it("reconhece exercícios de barra livre pelo nome", () => {
    expect(usesBarbell("Agachamento livre")).toBe(true);
    expect(usesBarbell("Supino inclinado com halteres")).toBe(false);
    expect(usesBarbell("Barra fixa")).toBe(false);
    expect(usesBarbell("Leg press 45°")).toBe(false);
  });
  it("repete as cores depois de cinco treinos", () => {
    expect(workoutColor("A")).toBe("red");
    expect(workoutColor("F")).toBe("red");
    expect(workoutColor("")).toBe("red");
  });
});
