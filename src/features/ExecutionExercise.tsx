import { Check, Play, RotateCcw } from "lucide-react";
import { Field, plural, shortDate } from "../components/ui";
import type { Exercise, ExerciseLog, PlannedExercise } from "../domain/models";
import type { LastPerformance } from "../domain/rhythm";
import { safeVideoUrl } from "../domain/validation";
export type ExerciseDecision = "done" | "skipped";
type SetValue = { load?: number; reps?: number };
const describeSet = ({ load, reps }: SetValue) =>
  [
    reps !== undefined && `${reps} repetições`,
    load !== undefined && `${load.toLocaleString("pt-BR")} kg`,
  ]
    .filter(Boolean)
    .join(" com ");
export function ExecutionExercise({
  position,
  planned,
  exercise,
  entry,
  decision,
  setsDone,
  targets,
  last,
  open,
  onToggle,
  onUpdate,
  onDecide,
  onToggleSet,
}: {
  position: number;
  planned: PlannedExercise;
  exercise?: Exercise;
  entry?: ExerciseLog;
  decision?: ExerciseDecision;
  setsDone: boolean[];
  targets: SetValue[];
  last?: LastPerformance;
  open: boolean;
  onToggle: () => void;
  onUpdate: (patch: Partial<ExerciseLog>) => void;
  onDecide: (decision?: ExerciseDecision) => void;
  onToggleSet: (index: number) => void;
}) {
  const video = safeVideoUrl(exercise?.videoUrl);
  const name = exercise?.name ?? "Exercício";
  const notes = planned.notes || exercise?.notes;
  const ticked = setsDone.filter(Boolean).length;
  const panel = `exercicio-${planned.id}`;
  const change = (index: number, field: keyof SetValue, raw: string) => {
    const sets = Array.from(
      { length: planned.sets },
      (_, i) => entry?.sets?.[i] ?? {},
    );
    sets[index] = {
      ...sets[index],
      [field]: raw === "" ? undefined : Number(raw),
    };
    onUpdate({ sets });
  };
  return (
    <section className={`exercise ${decision ?? ""} ${open ? "open" : ""}`}>
      <h2>
        <button
          type="button"
          className="exercise-head"
          aria-expanded={open}
          aria-controls={panel}
          onClick={onToggle}
        >
          <span className="exercise-mark">
            {decision === "done" ? <Check size={20} /> : position}
          </span>
          <span className="exercise-name">
            {name}
            <small>
              {decision === "skipped"
                ? "Pulado"
                : ticked && !decision
                  ? `${ticked} de ${plural(planned.sets, "série", "séries")}`
                  : `${planned.sets} × ${planned.reps}`}
            </small>
          </span>
        </button>
      </h2>
      {open && (
        <div className="exercise-body" id={panel}>
          {notes && <p>{notes}</p>}
          <p className="exercise-last">
            {last
              ? `Última vez (${shortDate(last.date)}): ${describeSet(last.sets[last.sets.length - 1])}.`
              : "Primeira vez que você anota este exercício."}
            {planned.suggestedLoad !== undefined &&
              ` Sugestão do personal: ${planned.suggestedLoad.toLocaleString("pt-BR")} kg.`}
          </p>
          <div className="sets">
            <div className="set-row set-head" aria-hidden="true">
              <span>Série</span>
              <span>Carga (kg)</span>
              <span>Repetições</span>
              <span>Feita</span>
            </div>
            {Array.from({ length: planned.sets }, (_, index) => {
              const done = !!setsDone[index];
              const set = entry?.sets?.[index];
              return (
                <div className={`set-row ${done ? "done" : ""}`} key={index}>
                  <span>{index + 1}</span>
                  <input
                    aria-label={`Carga série ${index + 1} ${name}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="1000"
                    step="0.5"
                    placeholder={targets[index].load?.toString() ?? "–"}
                    value={set?.load ?? ""}
                    onChange={(e) => change(index, "load", e.target.value)}
                  />
                  <input
                    aria-label={`Repetições série ${index + 1} ${name}`}
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="1000"
                    placeholder={targets[index].reps?.toString() ?? "–"}
                    value={set?.reps ?? ""}
                    onChange={(e) => change(index, "reps", e.target.value)}
                  />
                  <button
                    type="button"
                    className="set-check"
                    aria-pressed={done}
                    aria-label={`Série ${index + 1} feita, ${name}`}
                    onClick={() => onToggleSet(index)}
                  >
                    <Check size={22} />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="hint">
            Marque a série para salvar os valores em cinza e começar o descanso
            de {planned.restSeconds ?? 60} s.
          </p>
          <div className="exercise-actions">
            {decision ? (
              <button type="button" onClick={() => onDecide(undefined)}>
                <RotateCcw size={18} />
                Desmarcar exercício
              </button>
            ) : (
              <>
                <button type="button" onClick={() => onDecide("done")}>
                  Feito sem anotar
                </button>
                <button type="button" onClick={() => onDecide("skipped")}>
                  Pular exercício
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
          <Field label="Observação (opcional)">
            <input
              aria-label={`Observação de ${name}`}
              value={entry?.note ?? ""}
              onChange={(e) => onUpdate({ note: e.target.value })}
            />
          </Field>
        </div>
      )}
    </section>
  );
}
