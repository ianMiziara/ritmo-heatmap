import { ChartLine, Check, Play, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { Field, kg, shortDate } from "../components/ui";
import type { Exercise, ExerciseLog, PlannedExercise } from "../domain/models";
import type { LastPerformance } from "../domain/rhythm";
import { safeVideoUrl } from "../domain/validation";
export type ExerciseDecision = "done" | "skipped";
type SetValue = { load?: number; reps?: number };
const number = (value?: number) => (value === undefined ? "–" : kg(value));
/** Todas as séries em uma tabela, com a execução anterior ao lado. */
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
  onResize,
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
  onResize: (count: number) => void;
}) {
  const current = targets.findIndex((_, i) => !setsDone[i]);
  const video = safeVideoUrl(exercise?.videoUrl);
  const name = exercise?.name ?? "Exercício";
  const notes = planned.notes || exercise?.notes;
  const lastSet = last?.sets[last.sets.length - 1];
  const extra = targets.length > planned.sets;
  const change = (index: number, field: keyof SetValue, value?: number) => {
    const sets = targets.map((_, i) => entry?.sets?.[i] ?? {});
    sets[index] = { ...sets[index], [field]: value };
    onUpdate({ sets });
  };
  return (
    <div className="exercise-body">
      {decision === "skipped" ? (
        <p className="exercise-skipped">Você pulou este exercício.</p>
      ) : (
        <>
          <div className="sets">
            <div className="sets-head" aria-hidden="true">
              <span>Série</span>
              <span>Anterior</span>
              <span>kg</span>
              <span>Reps</span>
            </div>
            {targets.map((target, index) => {
              const done = !!setsDone[index];
              const before = last?.sets[index];
              return (
                <div
                  key={index}
                  role="group"
                  aria-label={`Série ${index + 1}`}
                  className={`set ${done ? "done" : index === current ? "current" : ""}`}
                >
                  <b>{index + 1}</b>
                  <span className="set-before">
                    {before
                      ? `${number(before.load)} × ${number(before.reps)}`
                      : "–"}
                  </span>
                  {(["load", "reps"] as const).map((field) => (
                    <input
                      key={field}
                      aria-label={`${field === "load" ? "Carga em kg" : "Repetições"}, série ${index + 1}, ${name}`}
                      type="number"
                      inputMode={field === "load" ? "decimal" : "numeric"}
                      min="0"
                      max="1000"
                      step={field === "load" ? 0.5 : 1}
                      placeholder={number(target[field])}
                      value={entry?.sets?.[index]?.[field] ?? ""}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        change(
                          index,
                          field,
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
                    />
                  ))}
                  <button
                    type="button"
                    className="set-check"
                    aria-pressed={done}
                    aria-label={`Série ${index + 1} feita`}
                    onClick={() => onToggleSet(index)}
                  >
                    <Check size={24} strokeWidth={3.2} />
                  </button>
                </div>
              );
            })}
          </div>
          <div className="set-count">
            <button
              type="button"
              disabled={targets.length >= 20}
              onClick={() => onResize(targets.length + 1)}
            >
              Adicionar série
            </button>
            {extra && !setsDone[targets.length - 1] && (
              <button
                type="button"
                onClick={() => onResize(targets.length - 1)}
              >
                Tirar a última
              </button>
            )}
          </div>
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
        {last && (
          <Link
            className="button"
            to={`/aluno/relatorio?exercicio=${planned.exerciseId}`}
          >
            <ChartLine size={18} />
            Evolução
          </Link>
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
