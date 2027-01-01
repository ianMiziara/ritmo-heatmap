import { Check, Minus, Play, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { MuscleMap } from "../components/MuscleMap";
import { Field, shortDate } from "../components/ui";
import type { Exercise, ExerciseLog, PlannedExercise } from "../domain/models";
import type { LastPerformance } from "../domain/rhythm";
import { safeVideoUrl } from "../domain/validation";
export type ExerciseDecision = "done" | "skipped";
type SetValue = { load?: number; reps?: number };
const number = (value?: number) => value?.toLocaleString("pt-BR") ?? "–";
const controls = [
  { field: "load", label: "Carga", unit: "kg", step: 2.5 },
  { field: "reps", label: "Repetições", unit: "reps", step: 1 },
] as const;
/** Uma série por vez, com alvos grandes para usar entre uma série e outra. */
export function ExecutionExercise({
  planned,
  exercise,
  entry,
  decision,
  setsDone,
  targets,
  last,
  onUpdate,
  onDecide,
  onToggleSet,
}: {
  planned: PlannedExercise;
  exercise?: Exercise;
  entry?: ExerciseLog;
  decision?: ExerciseDecision;
  setsDone: boolean[];
  targets: SetValue[];
  last?: LastPerformance;
  onUpdate: (patch: Partial<ExerciseLog>) => void;
  onDecide: (decision?: ExerciseDecision) => void;
  onToggleSet: (index: number) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const pending = targets.findIndex((_, i) => !setsDone[i]);
  const current = picked ?? (pending < 0 ? targets.length - 1 : pending);
  const done = !!setsDone[current];
  const video = safeVideoUrl(exercise?.videoUrl);
  const name = exercise?.name ?? "Exercício";
  const notes = planned.notes || exercise?.notes;
  const lastSet = last?.sets[last.sets.length - 1];
  const valueOf = (index: number, field: keyof SetValue) =>
    entry?.sets?.[index]?.[field] ?? targets[index][field];
  const change = (field: keyof SetValue, value?: number) => {
    const sets = Array.from(
      { length: planned.sets },
      (_, i) => entry?.sets?.[i] ?? {},
    );
    sets[current] = { ...sets[current], [field]: value };
    onUpdate({ sets });
  };
  return (
    <div className="exercise">
      <div className="exercise-title">
        <div>
          <h2>{name}</h2>
          <p>
            {planned.sets} × {planned.reps}, descanso de{" "}
            {planned.restSeconds ?? 60} s
          </p>
        </div>
        {exercise && <MuscleMap groups={[exercise.muscleGroup]} />}
      </div>
      {decision === "skipped" ? (
        <p className="exercise-skipped">Você pulou este exercício.</p>
      ) : (
        <>
          <div className="set-tabs" role="group" aria-label="Séries">
            {targets.map((_, index) => (
              <button
                type="button"
                key={index}
                className={`${setsDone[index] ? "done" : ""} ${index === current ? "current" : ""}`}
                aria-pressed={index === current}
                aria-label={`Série ${index + 1}${setsDone[index] ? ", feita" : ""}`}
                onClick={() => setPicked(index)}
              >
                {setsDone[index] ? (
                  <>
                    <Check size={18} />
                    <span>
                      {number(valueOf(index, "load"))} ×{" "}
                      {number(valueOf(index, "reps"))}
                    </span>
                  </>
                ) : (
                  <span>Série {index + 1}</span>
                )}
              </button>
            ))}
          </div>
          <div className="set-values">
            {controls.map(({ field, label, unit, step }) => {
              const value = valueOf(current, field);
              return (
                <div className="stepper" key={field}>
                  <button
                    type="button"
                    aria-label={`Diminuir ${label.toLowerCase()}`}
                    disabled={!value}
                    onClick={() =>
                      change(field, Math.max(0, (value ?? 0) - step))
                    }
                  >
                    <Minus size={26} />
                  </button>
                  <label>
                    <input
                      aria-label={`${label} série ${current + 1} ${name}`}
                      type="number"
                      inputMode={field === "load" ? "decimal" : "numeric"}
                      min="0"
                      max="1000"
                      step={field === "load" ? 0.5 : 1}
                      placeholder={targets[current][field]?.toString() ?? "–"}
                      value={entry?.sets?.[current]?.[field] ?? ""}
                      onChange={(e) =>
                        change(
                          field,
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
                    />
                    <span>{unit}</span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Aumentar ${label.toLowerCase()}`}
                    onClick={() =>
                      change(field, Math.min(1000, (value ?? 0) + step))
                    }
                  >
                    <Plus size={26} />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className={done ? "full" : "primary full set-done"}
            onClick={() => {
              onToggleSet(current);
              setPicked(null);
            }}
          >
            {done ? <RotateCcw size={20} /> : <Check size={24} />}
            {done
              ? `Desmarcar série ${current + 1}`
              : `Série ${current + 1} feita`}
          </button>
        </>
      )}
      <p className="exercise-last">
        {last && lastSet
          ? `Última vez, ${shortDate(last.date)}: ${number(lastSet.load)} kg × ${number(lastSet.reps)}.`
          : "Primeira vez que você anota este exercício."}
        {planned.suggestedLoad !== undefined &&
          ` Seu personal sugere ${number(planned.suggestedLoad)} kg.`}
      </p>
      <div className="exercise-actions">
        {decision ? (
          <button type="button" onClick={() => onDecide(undefined)}>
            <RotateCcw size={18} />
            Refazer exercício
          </button>
        ) : (
          <>
            <button type="button" onClick={() => onDecide("done")}>
              Feito sem anotar
            </button>
            <button type="button" onClick={() => onDecide("skipped")}>
              Pular
            </button>
          </>
        )}
        {video && (
          <a
            className="button"
            href={video}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Play size={18} />
            Ver execução
          </a>
        )}
      </div>
      <details>
        <summary>Orientações e observação</summary>
        {notes && <p>{notes}</p>}
        <Field label="Sua observação (opcional)">
          <input
            aria-label={`Observação de ${name}`}
            value={entry?.note ?? ""}
            onChange={(e) => onUpdate({ note: e.target.value })}
          />
        </Field>
      </details>
    </div>
  );
}
