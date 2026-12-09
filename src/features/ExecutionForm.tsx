import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { format } from "date-fns";
import { useApp } from "../app/context";
import { useDraft } from "../app/useDraft";
import { Heading, Field } from "../components/ui";
import { RestTimer } from "../components/RestTimer";
import { repositories as repo } from "../data/local";
import type { ExerciseLog, WorkoutDay, WorkoutPlan } from "../domain/models";
import { executionStatus } from "../domain/metrics";
import { validateExecution } from "../domain/validation";
import { ExecutionExercise, type ExerciseDecision } from "./ExecutionExercise";
export interface ExecutionDraft {
  id: string;
  entries: Record<string, ExerciseLog>;
  decisions: Record<string, ExerciseDecision>;
  cardio: boolean;
  minutes: number;
  effort: 1 | 2 | 3 | 4 | 5;
  note: string;
  restUntil: number;
}
export const executionDraftKey = (
  userId: string,
  planId: string,
  dayId: string,
) => `execution:${userId}:${planId}:${dayId}`;
export function ExecutionForm({
  plan,
  day,
}: {
  plan: WorkoutPlan;
  day: WorkoutDay;
}) {
  const { user, data, perform, notify } = useApp();
  const navigate = useNavigate();
  const draft = useDraft<ExecutionDraft>(
    executionDraftKey(user!.id, plan.id, day.id),
    () => ({
      id: crypto.randomUUID(),
      entries: {},
      decisions: {},
      cardio: false,
      minutes: day.cardio?.minutes ?? 20,
      effort: 3,
      note: "",
      restUntil: 0,
    }),
  );
  const value = draft.value;
  const patch = (update: Partial<ExecutionDraft>) =>
    draft.setValue((v) => ({ ...v, ...update }));
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const progress = day.exercises.filter((e) => value.decisions[e.id]).length;
  const update = (id: string, entry: Partial<ExerciseLog>) =>
    draft.setValue((v) => ({
      ...v,
      entries: {
        ...v.entries,
        [id]: {
          ...(v.entries[id] ?? { plannedExerciseId: id, skipped: false }),
          ...entry,
        },
      },
    }));
  // Stable ID makes retrying a save idempotent, including a stale draft after a cleanup error.
  const alreadySaved = data.logs.some((log) => log.id === value.id);
  return (
    <>
      <Heading
        eyebrow="UM EXERCÍCIO DE CADA VEZ"
        title={`Treino ${day.label}`}
        description={day.muscleGroups.join(" · ")}
        action={
          <Link className="button" to="/aluno">
            Pausar e voltar
          </Link>
        }
      />
      <div
        className={`draft-status ${draft.error ? "error" : ""}`}
        role="status"
      >
        {draft.error ||
          (alreadySaved
            ? "Esta sessão já foi concluída. Abra um novo treino pela tela Hoje."
            : draft.saved
              ? "Progresso salvo neste dispositivo. Você pode sair e retomar depois."
              : "Seu progresso será salvo a cada alteração.")}
      </div>
      {alreadySaved ? (
        <button
          onClick={() => {
            draft.clear();
            navigate("/aluno");
          }}
        >
          Voltar para Hoje
        </button>
      ) : (
        <>
          <div className="progress-label">
            <span>
              {progress} de {day.exercises.length} registrados
            </span>
            <b>
              {Math.round((progress / Math.max(day.exercises.length, 1)) * 100)}
              %
            </b>
          </div>
          <progress
            aria-label="Exercícios registrados"
            max={day.exercises.length || 1}
            value={progress}
          />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (submitting.current) return;
              const entries = day.exercises
                .filter((p) => value.decisions[p.id])
                .map((p) => ({
                  ...value.entries[p.id],
                  plannedExerciseId: p.id,
                  skipped: value.decisions[p.id] === "skipped",
                }));
              const error = validateExecution(
                day,
                entries,
                value.cardio,
                value.minutes,
              );
              if (error) {
                notify(error);
                return;
              }
              submitting.current = true;
              setBusy(true);
              const ok = await perform(
                () =>
                  repo.logs.save({
                    id: value.id,
                    studentId: user!.id,
                    planId: plan.id,
                    dayId: day.id,
                    date: format(new Date(), "yyyy-MM-dd"),
                    recordedAt: new Date().toISOString(),
                    status: executionStatus(day, entries, value.cardio),
                    exerciseLogs: entries,
                    cardioDone: value.cardio,
                    cardioMinutes: value.cardio ? value.minutes : undefined,
                    effort: value.effort,
                    studentNote: value.note,
                  }),
                "Treino registrado. Boa! Cada passo conta.",
              );
              if (ok) {
                draft.clear();
                navigate("/aluno/historico");
              }
              submitting.current = false;
              setBusy(false);
            }}
          >
            <fieldset disabled={busy} className="execution-fieldset">
              {day.exercises.map((p) => (
                <ExecutionExercise
                  key={p.id}
                  planned={p}
                  exercise={data.exercises.find((e) => e.id === p.exerciseId)}
                  entry={value.entries[p.id]}
                  decision={value.decisions[p.id]}
                  onUpdate={(entry) => update(p.id, entry)}
                  onDecide={(decision) =>
                    draft.setValue((v) => {
                      const decisions = { ...v.decisions };
                      if (decision) decisions[p.id] = decision;
                      else delete decisions[p.id];
                      return { ...v, decisions };
                    })
                  }
                  onRest={() =>
                    patch({
                      restUntil: Date.now() + (p.restSeconds ?? 60) * 1000,
                    })
                  }
                />
              ))}
              <section className="card">
                <h2>Reta final</h2>
                {day.cardio && (
                  <>
                    <label className="check-field">
                      <input
                        type="checkbox"
                        checked={value.cardio}
                        onChange={(e) => patch({ cardio: e.target.checked })}
                      />
                      Fiz o cardio{" "}
                      {day.cardio.required ? "(obrigatório)" : "(opcional)"}
                    </label>
                    {day.cardio.notes && <p>{day.cardio.notes}</p>}
                    {value.cardio && (
                      <Field label="Minutos de cardio">
                        <input
                          type="number"
                          min="1"
                          max="600"
                          required
                          value={value.minutes}
                          onChange={(e) =>
                            patch({ minutes: Number(e.target.value) })
                          }
                        />
                      </Field>
                    )}
                  </>
                )}
                <Field label="Como foi o esforço? (1 leve a 5 intenso)">
                  <select
                    value={value.effort}
                    onChange={(e) =>
                      patch({
                        effort: Number(
                          e.target.value,
                        ) as ExecutionDraft["effort"],
                      })
                    }
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Como você se sentiu? (opcional)">
                  <textarea
                    value={value.note}
                    onChange={(e) => patch({ note: e.target.value })}
                    placeholder="Conte ao seu personal…"
                  />
                </Field>
                {(Object.values(value.decisions).includes("skipped") ||
                  (day.cardio?.required && !value.cardio)) && (
                  <p className="completion-note">
                    O treino será registrado como parcial por conter exercício
                    pulado ou cardio obrigatório não realizado.
                  </p>
                )}
                <button
                  className="primary full"
                  disabled={
                    busy ||
                    progress !== day.exercises.length ||
                    !day.exercises.length
                  }
                >
                  {busy ? "Salvando…" : "Concluir treino"}
                  <Check size={20} />
                </button>
                {progress < day.exercises.length && (
                  <p>
                    Marque cada exercício como feito ou pulei para concluir.
                  </p>
                )}
              </section>
            </fieldset>
          </form>
          <RestTimer
            until={value.restUntil}
            onChange={(restUntil) => patch({ restUntil })}
          />
        </>
      )}
    </>
  );
}
