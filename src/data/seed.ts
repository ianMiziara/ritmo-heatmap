import { format, subDays } from "date-fns";
import type {
  Database,
  Exercise,
  WorkoutPlan,
  WorkoutLog,
  MuscleGroup,
} from "../domain/models";
export function createSeed(): Database {
  const users: Database["users"] = [
    {
      id: "personal",
      name: "Lucas Guarilha",
      email: "personal@ritmo.app",
      role: "personal",
    },
    ...["Ian Miziara", "Marina Santos", "Pedro Alves"].map((name, i) => ({
      id: `aluno-${i}`,
      name,
      email: ["ian@ritmo.app", "marina@ritmo.app", "pedro@ritmo.app"][i],
      role: "aluno" as const,
    })),
  ];
  const library: [string, MuscleGroup][] = [
    ["Supino reto", "peito"],
    ["Supino inclinado com halteres", "peito"],
    ["Crucifixo na polia", "peito"],
    ["Desenvolvimento com halteres", "ombro"],
    ["Elevação lateral", "ombro"],
    ["Tríceps na corda", "tríceps"],
    ["Puxada frontal", "costas"],
    ["Remada baixa", "costas"],
    ["Remada unilateral", "costas"],
    ["Rosca direta", "bíceps"],
    ["Rosca martelo", "bíceps"],
    ["Agachamento livre", "quadríceps"],
    ["Leg press 45°", "quadríceps"],
    ["Cadeira extensora", "quadríceps"],
    ["Mesa flexora", "posterior"],
    ["Stiff", "posterior"],
    ["Elevação pélvica", "glúteos"],
    ["Panturrilha em pé", "panturrilha"],
    ["Prancha", "abdômen"],
    ["Rosca de punho", "antebraço"],
    ["Encolhimento", "trapézio"],
    ["Esteira", "cardio"],
  ];
  const exercises: Exercise[] = library.map(([name, muscleGroup], i) => ({
    id: `ex-${i}`,
    name,
    muscleGroup,
    notes:
      "Execute com controle e respeite a amplitude orientada pelo personal.",
  }));
  const plans: WorkoutPlan[] = users.slice(1).map((u, idx) => ({
    id: `plan-${idx}`,
    studentId: u.id,
    name: `Treino - ${u.name}`,
    split: "ABC",
    active: true,
    createdAt: subDays(new Date(), 60).toISOString(),
    days: [
      {
        label: "A",
        muscleGroups: ["peito", "ombro", "tríceps"] as MuscleGroup[],
        ids: [0, 1, 4, 5],
      },
      {
        label: "B",
        muscleGroups: ["costas", "bíceps"] as MuscleGroup[],
        ids: [6, 7, 9, 10],
      },
      {
        label: "C",
        muscleGroups: ["quadríceps", "posterior", "glúteos"] as MuscleGroup[],
        ids: [11, 12, 14, 16, 17],
      },
    ].map((d, j) => ({
      id: `day-${idx}-${j}`,
      label: d.label,
      muscleGroups: d.muscleGroups,
      exercises: d.ids.map((id, k) => ({
        id: `pe-${idx}-${j}-${k}`,
        exerciseId: `ex-${id}`,
        sets: 3,
        reps: "10–12",
        restSeconds: 60,
        suggestedLoad: id === 11 ? 40 : 20,
      })),
      cardio: { required: true, minutes: 20 },
    })),
  }));
  const logs: WorkoutLog[] = [];
  plans.forEach((p, idx) => {
    for (let n = 0; n < 18; n++) {
      const daysAgo = 2 + n * 3 + idx * 2;
      const day = p.days[n % 3];
      const missed = n % 7 === 6;
      logs.push({
        id: `log-${idx}-${n}`,
        studentId: p.studentId,
        planId: p.id,
        dayId: day.id,
        date: format(subDays(new Date(), daysAgo), "yyyy-MM-dd"),
        status: missed
          ? "nao_realizado"
          : n % 4 === 3 || n % 3 === 0
            ? "parcial"
            : "concluido",
        exerciseLogs: missed
          ? []
          : day.exercises.map((e, k) => ({
              plannedExerciseId: e.id,
              skipped: n % 4 === 3 && k === 2,
              sets: Array.from({ length: e.sets }, () => ({
                reps: 12,
                load: Math.max(10, 30 - n),
              })),
            })),
        cardioDone: !missed && n % 3 !== 0,
        cardioMinutes: 20,
        effort: 3,
        trainerComment:
          n === 0 ? "Boa execução! Mantenha o controle na descida." : undefined,
      });
    }
  });
  return { users, exercises, plans, logs, checkins: [] };
}
