import { Check, Timer, Play, RotateCcw } from "lucide-react";
import { Field } from "../components/ui";
import type { Exercise, ExerciseLog, PlannedExercise } from "../domain/models";
import { safeVideoUrl } from "../domain/validation";
export type ExerciseDecision = "done" | "skipped";
export function ExecutionExercise({
  planned,
  exercise,
  entry,
  decision,
  onUpdate,
  onDecide,
  onRest,
}: {
  planned: PlannedExercise;
  exercise?: Exercise;
  entry?: ExerciseLog;
  decision?: ExerciseDecision;
  onUpdate: (patch: Partial<ExerciseLog>) => void;
  onDecide: (decision?: ExerciseDecision) => void;
  onRest: () => void;
}) {
  const video = safeVideoUrl(exercise?.videoUrl);
  return (
    <section
      className={`exercise-card ${decision === "done" ? "checked" : ""}`}
    >
      <div className="exercise-top">
        <div>
          <small>{exercise?.muscleGroup}</small>
          <h3>{exercise?.name ?? "Exercício"}</h3>
          <p>
            {planned.sets} séries × {planned.reps} reps ·{" "}
            {planned.restSeconds ?? 60}s descanso
            {planned.suggestedLoad !== undefined
              ? ` · ${planned.suggestedLoad} kg sugeridos`
              : ""}
          </p>
        </div>
      </div>
      {(planned.notes || exercise?.notes) && (
        <p>{planned.notes || exercise?.notes}</p>
      )}
      <div className="exercise-actions">
        <button
          type="button"
          className={decision === "done" ? "primary" : "button"}
          aria-pressed={decision === "done"}
          onClick={() => onDecide("done")}
        >
          <Check size={20} />
          Feito
        </button>
        <button
          type="button"
          className={decision === "skipped" ? "skip active" : "skip"}
          aria-pressed={decision === "skipped"}
          onClick={() => onDecide("skipped")}
        >
          Pulei
        </button>
        {decision && (
          <button
            type="button"
            className="icon-button"
            aria-label={`Desmarcar ${exercise?.name}`}
            onClick={() => onDecide(undefined)}
          >
            <RotateCcw size={19} />
          </button>
        )}
      </div>
      <div className="exercise-tools">
        <button type="button" onClick={onRest}>
          <Timer size={18} />
          Descansar {planned.restSeconds ?? 60}s
        </button>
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
        <summary>Registrar carga e repetições (opcional)</summary>
        <p>Preencher as séries não marca o exercício como feito.</p>
        <div className="sets">
          {Array.from({ length: planned.sets }, (_, index) => (
            <div className="row" key={index}>
              <span>Série {index + 1}</span>
              <Field label="Carga (kg)">
                <input
                  aria-label={`Carga série ${index + 1} ${exercise?.name}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="1000"
                  step="0.5"
                  value={entry?.sets?.[index]?.load ?? ""}
                  onChange={(e) => {
                    const sets = Array.from(
                      { length: planned.sets },
                      (_, i) => entry?.sets?.[i] ?? {},
                    );
                    sets[index] = {
                      ...sets[index],
                      load:
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                    };
                    onUpdate({ sets });
                  }}
                />
              </Field>
              <Field label="Repetições">
                <input
                  aria-label={`Repetições série ${index + 1} ${exercise?.name}`}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="1000"
                  value={entry?.sets?.[index]?.reps ?? ""}
                  onChange={(e) => {
                    const sets = Array.from(
                      { length: planned.sets },
                      (_, i) => entry?.sets?.[i] ?? {},
                    );
                    sets[index] = {
                      ...sets[index],
                      reps:
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                    };
                    onUpdate({ sets });
                  }}
                />
              </Field>
            </div>
          ))}
        </div>
        <Field label={`Observação de ${exercise?.name}`}>
          <input
            value={entry?.note ?? ""}
            onChange={(e) => onUpdate({ note: e.target.value })}
          />
        </Field>
      </details>
    </section>
  );
}
