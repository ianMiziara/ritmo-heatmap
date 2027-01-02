import type { WorkoutLog, WorkoutPlan } from "./models";

/** Anilhas desenhadas pelo app, da maior para a menor, em kg. */
export const plateSizes = [25, 20, 15, 10, 5, 2.5, 1, 0.5] as const;
export const BAR_WEIGHT = 20;

/** Menor pilha de anilhas que soma o peso. O que não fecha em 0,5 kg fica fora. */
export function platesFor(weight: number) {
  const plates: number[] = [];
  let left = weight;
  for (const size of plateSizes)
    while (left >= size) {
      plates.push(size);
      left -= size;
    }
  return plates;
}

const barbell =
  /agachamento livre|supino (reto|inclinado|declinado)|stiff|levantamento terra|elevação pélvica|barra/i;
/** Palpite inicial pelo nome; o aluno pode trocar na tela de treino. */
export const usesBarbell = (name = "") =>
  barbell.test(name) &&
  !/halter|polia|smith|máquina|barra fixa|graviton/i.test(name);

/** Cada letra de treino tem a cor de uma anilha, em todas as telas. */
const colors = ["red", "blue", "green", "black", "white"] as const;
export type PlateColor = (typeof colors)[number] | "yellow";
export function workoutColor(label = "A"): PlateColor {
  const index = label.toUpperCase().charCodeAt(0) - 65;
  return colors[index >= 0 ? index % colors.length : 0];
}

export const workoutOf = (plans: WorkoutPlan[], log: WorkoutLog) =>
  plans.find((p) => p.id === log.planId)?.days.find((d) => d.id === log.dayId);
