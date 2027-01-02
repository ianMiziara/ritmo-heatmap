import type { CSSProperties, ReactNode } from "react";
import type { WorkoutLog, WorkoutPlan } from "../domain/models";
import { completed } from "../domain/metrics";
import {
  BAR_WEIGHT,
  platesFor,
  workoutColor,
  workoutOf,
  type PlateColor,
} from "../domain/plates";

const sizeColor: Record<number, PlateColor | "grey"> = {
  25: "red",
  20: "blue",
  15: "yellow",
  10: "green",
  5: "white",
  2.5: "black",
  1: "grey",
  0.5: "grey",
};
export const plateColor = (size: number) => sizeColor[size] ?? "grey";
export const kg = (value: number) => value.toLocaleString("pt-BR");

/** Anilha vista de frente. */
export function Disc({
  color,
  size,
  children,
  className = "",
}: {
  color: PlateColor | "grey";
  size?: number;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`disc p-${color} ${className}`}
      style={size ? ({ "--size": `${size}px` } as CSSProperties) : undefined}
    >
      {children}
    </span>
  );
}

/** Barra carregada com o peso digitado. Tocar em uma anilha a tira. */
export function LoadedBar({
  load,
  barbell,
  onRemove,
}: {
  load: number;
  barbell: boolean;
  onRemove: (weight: number) => void;
}) {
  const plates = platesFor(barbell ? Math.max(0, load - BAR_WEIGHT) / 2 : load);
  const sleeve = (side: "left" | "right" | "center") => (
    <div className={`sleeve ${side}`}>
      {barbell && <i className="collar" />}
      {plates.map((size, i) => (
        <button
          type="button"
          key={i}
          className={`plate p-${plateColor(size)}`}
          style={{ "--h": 0.36 + Math.sqrt(size / 25) * 0.64 } as CSSProperties}
          tabIndex={side === "right" ? -1 : undefined}
          aria-hidden={side === "right" || undefined}
          aria-label={`Tirar ${kg(barbell ? size * 2 : size)} kg`}
          onClick={() => onRemove(barbell ? size * 2 : size)}
        >
          {kg(size)}
        </button>
      ))}
    </div>
  );
  return (
    <div
      className={`loaded-bar ${barbell ? "barbell" : "pin"} ${plates.length > (barbell ? 2 : 5) ? "crowded" : ""}`}
    >
      {barbell ? (
        <>
          {sleeve("left")}
          {sleeve("right")}
        </>
      ) : (
        sleeve("center")
      )}
    </div>
  );
}

/** A semana como uma barra: cada treino feito coloca uma anilha até a meta. */
export function WeekBar({
  logs,
  plans,
  goal,
}: {
  logs: WorkoutLog[];
  plans: WorkoutPlan[];
  goal: number;
}) {
  const done = completed(logs).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div
      className="week-bar"
      role="img"
      aria-label={`${done.length} de ${goal} treinos nesta semana`}
    >
      <i className="collar" />
      {done.map((log) => {
        const label = workoutOf(plans, log)?.label ?? "";
        return (
          <span
            key={log.id}
            className={`plate p-${workoutColor(label)} ${log.status}`}
          >
            {label}
          </span>
        );
      })}
      {Array.from({ length: Math.max(0, goal - done.length) }, (_, i) => (
        <span key={i} className="plate slot" />
      ))}
    </div>
  );
}
