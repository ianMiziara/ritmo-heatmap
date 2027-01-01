import type { WorkoutDay } from "../domain/models";
import { MuscleMap } from "./MuscleMap";
import { plural } from "./ui";
export function DayCard({ day }: { day: WorkoutDay }) {
  return (
    <>
      <strong>{day.label}</strong>
      <MuscleMap groups={day.muscleGroups} both />
      <span>
        <b>{day.muscleGroups.join(", ") || "Treino personalizado"}</b>
        <small>{plural(day.exercises.length, "exercício", "exercícios")}</small>
      </span>
    </>
  );
}
