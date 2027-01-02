import { Check, Minus, Play, Plus, RotateCcw } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { Disc, LoadedBar, kg, plateColor } from "../components/Plates";
import { RestTimer } from "../components/RestTimer";
import { Field, Poster, shortDate } from "../components/ui";
import type { Exercise, ExerciseLog, PlannedExercise } from "../domain/models";
import type { LastPerformance } from "../domain/rhythm";
import { BAR_WEIGHT, plateSizes, usesBarbell } from "../domain/plates";
import { safeVideoUrl } from "../domain/validation";
import { preferences } from "../data/local";
export type ExerciseDecision = "done" | "skipped";
type SetValue = { load?: number; reps?: number };
const number = (value?: number) => (value === undefined ? "–" : kg(value));
const quickPlates = plateSizes.filter((size) => size >= 2.5);
/** Uma série por vez, com alvos grandes para usar entre uma série e outra. */
export function ExecutionExercise({
  planned,
  exercise,
  entry,
  decision,
  setsDone,
  targets,
  last,
  restUntil,
  onRest,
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
  restUntil: number;
  onRest: (until: number) => void;
  onUpdate: (patch: Partial<ExerciseLog>) => void;
  onDecide: (decision?: ExerciseDecision) => void;
  onToggleSet: (index: number) => void;
}) {
  const [barbell, setBarbell] = useState(
    () =>
      preferences.barbell(planned.exerciseId) ?? usesBarbell(exercise?.name),
  );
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
  const load = valueOf(current, "load") ?? 0;
  const reps = valueOf(current, "reps");
  const setLoad = (next: number) =>
    change("load", Math.min(1000, Math.max(0, next)));
  // Com barra, cada anilha entra dos dois lados e a barra sozinha já pesa 20.
  const sides = barbell ? 2 : 1;
  const addPlate = (size: number) =>
    setLoad((barbell ? Math.max(load, BAR_WEIGHT) : load) + size * sides);
  const input = (field: keyof SetValue) => (
    <input
      aria-label={`${field === "load" ? "Carga" : "Repetições"} série ${current + 1} ${name}`}
      type="number"
      inputMode={field === "load" ? "decimal" : "numeric"}
      min="0"
      max="1000"
      step={field === "load" ? 0.5 : 1}
      placeholder={number(targets[current][field])}
      value={entry?.sets?.[current]?.[field] ?? ""}
      onChange={(e) =>
        change(
          field,
          e.target.value === "" ? undefined : Number(e.target.value),
        )
      }
    />
  );
  return (
    <div className="exercise">
      <div className="stage-title">
        <Poster as="h2">{name}</Poster>
      </div>
      {decision === "skipped" ? (
        <p className="exercise-skipped">Você pulou este exercício.</p>
      ) : (
        <>
          <LoadedBar
            load={load}
            barbell={barbell}
            onRemove={(weight) => setLoad(load - weight)}
          />
          <div className="stepper load">
            <button
              type="button"
              aria-label="Diminuir carga"
              disabled={!load}
              onClick={() => setLoad(load - 2.5 * sides)}
            >
              <Minus size={28} strokeWidth={3} />
            </button>
            <label
              style={
                {
                  "--chars": Math.max(2, String(load).length),
                } as CSSProperties
              }
            >
              {input("load")}
              <span>kg</span>
            </label>
            <button
              type="button"
              aria-label="Aumentar carga"
              onClick={() => setLoad(load + 2.5 * sides)}
            >
              <Plus size={28} strokeWidth={3} />
            </button>
          </div>
          <div className="plate-picker" role="group" aria-label="Somar anilha">
            {quickPlates.map((size) => (
              <button
                type="button"
                key={size}
                aria-label={`Somar ${kg(size * sides)} kg`}
                onClick={() => addPlate(size)}
              >
                <Disc color={plateColor(size)}>{kg(size)}</Disc>
              </button>
            ))}
          </div>
          <label className="bar-toggle">
            <input
              type="checkbox"
              role="switch"
              checked={barbell}
              onChange={(e) => {
                setBarbell(e.target.checked);
                preferences.setBarbell(planned.exerciseId, e.target.checked);
              }}
            />
            {!barbell
              ? "Sem barra, só as anilhas"
              : load > BAR_WEIGHT
                ? `Barra de 20 e ${kg((load - BAR_WEIGHT) / 2)} de cada lado`
                : "Só a barra de 20"}
          </label>
          <div className="stepper reps">
            <button
              type="button"
              aria-label="Diminuir repetições"
              disabled={!reps}
              onClick={() => change("reps", Math.max(0, (reps ?? 0) - 1))}
            >
              <Minus size={24} strokeWidth={3} />
            </button>
            <label>
              {input("reps")}
              <span>repetições</span>
            </label>
            <button
              type="button"
              aria-label="Aumentar repetições"
              onClick={() => change("reps", Math.min(1000, (reps ?? 0) + 1))}
            >
              <Plus size={24} strokeWidth={3} />
            </button>
          </div>
          <div className="set-tabs" role="group" aria-label="Séries">
            {targets.map((_, index) => (
              <button
                type="button"
                key={index}
                className={setsDone[index] ? "done" : ""}
                aria-pressed={index === current}
                aria-label={`Série ${index + 1}${setsDone[index] ? ", feita" : ""}`}
                onClick={() => setPicked(index)}
              >
                <i>
                  {setsDone[index] ? (
                    <Check size={22} strokeWidth={4} />
                  ) : (
                    index + 1
                  )}
                </i>
                {setsDone[index] && (
                  <small>
                    {number(valueOf(index, "load"))} ×{" "}
                    {number(valueOf(index, "reps"))}
                  </small>
                )}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="dock">
        <RestTimer until={restUntil} onChange={onRest}>
          {decision === "skipped" ? (
            <button
              type="button"
              className="go f-black"
              onClick={() => onDecide(undefined)}
            >
              <i>
                <RotateCcw size={30} strokeWidth={3} />
              </i>
              Fazer agora
            </button>
          ) : (
            <button
              type="button"
              className={`go ${done ? "undo" : "set-done"} f-black`}
              onClick={() => {
                onToggleSet(current);
                setPicked(null);
              }}
            >
              <i>
                {done ? (
                  <RotateCcw size={30} strokeWidth={3} />
                ) : (
                  <Check size={34} strokeWidth={4} />
                )}
              </i>
              {done
                ? `Desfazer série ${current + 1}`
                : `Série ${current + 1}${reps ? `, fiz ${reps}` : " feita"}`}
            </button>
          )}
        </RestTimer>
      </div>
      <p className="exercise-last">
        {last && lastSet
          ? `Última vez, ${shortDate(last.date)}: ${number(lastSet.load)} kg × ${number(lastSet.reps)}.`
          : "Primeira vez que você anota este exercício."}{" "}
        Hoje são {planned.sets} × {planned.reps}, com{" "}
        {planned.restSeconds ?? 60} s de descanso.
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
