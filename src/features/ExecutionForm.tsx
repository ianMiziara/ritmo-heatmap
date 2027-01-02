import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Flag } from "lucide-react";
import { format } from "date-fns";
import { useApp } from "../app/context";
import { useDraft } from "../app/useDraft";
import { Field, Heading, Poster } from "../components/ui";
import { prepareRestSignal } from "../components/restSignal";
import { repositories as repo } from "../data/local";
import type {
  ExerciseLog,
  PlannedExercise,
  WorkoutDay,
  WorkoutPlan,
} from "../domain/models";
import { executionStatus } from "../domain/metrics";
import { lastPerformance, sessionTarget } from "../domain/rhythm";
import { validateExecution } from "../domain/validation";
import { ExecutionExercise, type ExerciseDecision } from "./ExecutionExercise";
export interface ExecutionDraft {
  id: string;
  entries: Record<string, ExerciseLog>;
  decisions: Record<string, ExerciseDecision>;
  /** Ausente em rascunhos criados antes da marcação por série. */
  setsDone?: Record<string, boolean[]>;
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
  const [opened, setOpened] = useState<string | null>(null);
  const openId =
    opened ?? day.exercises.find((e) => !value.decisions[e.id])?.id ?? "";
  const open = day.exercises.find((e) => e.id === openId);
  const exerciseOf = (p: PlannedExercise) =>
    data.exercises.find((e) => e.id === p.exerciseId);
  const show = (id: string) => {
    setOpened(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const progress = day.exercises.filter((e) => value.decisions[e.id]).length;
  const history = useMemo(
    () =>
      new Map(
        day.exercises.map((p) => [
          p.id,
          lastPerformance(p.exerciseId, user!.id, data.plans, data.logs),
        ]),
      ),
    [day, user, data.plans, data.logs],
  );
  const decide = (id: string, decision?: ExerciseDecision) => {
    draft.setValue((v) => {
      const decisions = { ...v.decisions };
      const setsDone = { ...v.setsDone };
      if (decision) decisions[id] = decision;
      else {
        delete decisions[id];
        delete setsDone[id];
      }
      return { ...v, decisions, setsDone };
    });
    setOpened(decision ? null : id);
  };
  const targetFor = (p: PlannedExercise, index: number) =>
    sessionTarget(
      p,
      plan.id,
      history.get(p.id),
      index,
      value.entries[p.id]?.sets,
      value.setsDone?.[p.id],
    );
  const toggleSet = (p: PlannedExercise, index: number) => {
    const before = value.setsDone?.[p.id] ?? [];
    const marks = Array.from({ length: p.sets }, (_, i) =>
      i === index ? !before[i] : !!before[i],
    );
    const ticked = marks[index];
    const finished = marks.every(Boolean);
    const last =
      finished && day.exercises[day.exercises.length - 1].id === p.id;
    if (ticked) prepareRestSignal();
    draft.setValue((v) => {
      const entry = v.entries[p.id] ?? {
        plannedExerciseId: p.id,
        skipped: false,
      };
      const sets = Array.from(
        { length: p.sets },
        (_, i) => entry.sets?.[i] ?? {},
      );
      const target = targetFor(p, index);
      if (
        !ticked &&
        sets[index].load === target.load &&
        sets[index].reps === target.reps
      )
        sets[index] = {};
      if (ticked) {
        sets[index] = {
          load: sets[index].load ?? target.load,
          reps: sets[index].reps ?? target.reps,
        };
      }
      const decisions = { ...v.decisions };
      if (finished) decisions[p.id] = "done";
      else delete decisions[p.id];
      const rest = p.restSeconds ?? 60;
      return {
        ...v,
        entries: { ...v.entries, [p.id]: { ...entry, sets } },
        decisions,
        setsDone: { ...v.setsDone, [p.id]: marks },
        restUntil: !ticked
          ? v.restUntil
          : last || !rest
            ? 0
            : Date.now() + rest * 1000,
      };
    });
    setOpened(finished ? null : p.id);
  };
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
      {alreadySaved ? (
        <Heading
          color="sky"
          title="Este treino já foi concluído"
          description="Comece um novo pela tela Hoje."
          action={
            <button
              className="primary"
              onClick={() => {
                draft.clear();
                navigate("/aluno");
              }}
            >
              Voltar para Hoje
            </button>
          }
        />
      ) : (
        <>
          <form
            onKeyDown={(e) => {
              // "Ir" no teclado do celular fecha o teclado, não conclui o treino.
              if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
                e.preventDefault();
                e.target.blur();
              }
            }}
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
                `Treino ${day.label} registrado.`,
              );
              if (ok) {
                draft.clear();
                navigate("/aluno");
              }
              submitting.current = false;
              setBusy(false);
            }}
          >
            <fieldset
              disabled={busy}
              className="execution-fieldset workout-layout"
            >
              <section className="stage f-sky workout">
                <header className="workout-bar">
                  <Link
                    className="button icon-button"
                    to="/aluno"
                    aria-label="Pausar e voltar"
                  >
                    <ArrowLeft size={28} strokeWidth={3} />
                  </Link>
                  <h1>
                    {open
                      ? `${day.exercises.indexOf(open) + 1} de ${day.exercises.length}`
                      : `Treino ${day.label}`}
                  </h1>
                  <div
                    className="workout-steps"
                    role="img"
                    aria-label={`${progress} de ${day.exercises.length} exercícios registrados`}
                  >
                    {day.exercises.map((e) => (
                      <i
                        key={e.id}
                        className={`${value.decisions[e.id] ?? ""} ${openId === e.id ? "current" : ""}`}
                      />
                    ))}
                  </div>
                </header>
                {draft.error && (
                  <div className="draft-status error" role="status">
                    {draft.error}
                  </div>
                )}
                {open ? (
                  <ExecutionExercise
                    key={open.id}
                    planned={open}
                    exercise={exerciseOf(open)}
                    entry={value.entries[open.id]}
                    decision={value.decisions[open.id]}
                    setsDone={value.setsDone?.[open.id] ?? []}
                    targets={Array.from({ length: open.sets }, (_, i) =>
                      targetFor(open, i),
                    )}
                    last={history.get(open.id)}
                    restUntil={value.restUntil}
                    onRest={(restUntil) => patch({ restUntil })}
                    onUpdate={(entry) => update(open.id, entry)}
                    onDecide={(decision) => decide(open.id, decision)}
                    onToggleSet={(i) => toggleSet(open, i)}
                  />
                ) : (
                  <div className="finish">
                    <div className="stage-title">
                      <Poster as="h2">Para terminar</Poster>
                    </div>
                    {day.cardio && (
                      <>
                        <label className="check-field">
                          <input
                            type="checkbox"
                            checked={value.cardio}
                            onChange={(e) =>
                              patch({ cardio: e.target.checked })
                            }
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
                    <fieldset className="effort">
                      <legend>Como foi o esforço?</legend>
                      <div>
                        {([1, 2, 3, 4, 5] as const).map((n) => (
                          <label key={n}>
                            <input
                              type="radio"
                              name="effort"
                              checked={value.effort === n}
                              onChange={() => patch({ effort: n })}
                            />
                            <span>{n}</span>
                          </label>
                        ))}
                      </div>
                      <small>1 é leve, 5 é muito intenso.</small>
                    </fieldset>
                    <Field label="Como você se sentiu? (opcional)">
                      <textarea
                        value={value.note}
                        onChange={(e) => patch({ note: e.target.value })}
                        placeholder="Conte ao seu personal…"
                      />
                    </Field>
                    {(Object.values(value.decisions).includes("skipped") ||
                      (progress === day.exercises.length &&
                        day.cardio?.required &&
                        !value.cardio)) && (
                      <p className="completion-note">
                        Este treino entra como parcial, porque tem exercício
                        pulado ou cardio obrigatório sem marcar.
                      </p>
                    )}
                    <div className="dock">
                      <button
                        className="go f-black"
                        disabled={
                          busy ||
                          progress !== day.exercises.length ||
                          !day.exercises.length
                        }
                      >
                        <i>
                          <Check size={34} strokeWidth={4} />
                        </i>
                        {busy ? "Salvando…" : "Concluir treino"}
                      </button>
                    </div>
                    {progress < day.exercises.length && (
                      <p>
                        {day.exercises.length - progress === 1
                          ? "Falta 1 exercício para concluir."
                          : `Faltam ${day.exercises.length - progress} exercícios para concluir.`}{" "}
                        O que você já marcou fica salvo se sair.
                      </p>
                    )}
                  </div>
                )}
              </section>
              <nav className="exercise-list" aria-label="Exercícios do treino">
                {day.exercises.map((p, index) => {
                  const decision = value.decisions[p.id];
                  const ticked =
                    value.setsDone?.[p.id]?.filter(Boolean).length ?? 0;
                  return (
                    <button
                      type="button"
                      key={p.id}
                      className={`exercise-row ${decision ?? ""}`}
                      aria-current={openId === p.id ? "step" : undefined}
                      onClick={() => show(p.id)}
                    >
                      <span className="exercise-mark">
                        {decision === "done" ? (
                          <Check size={24} strokeWidth={4} />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span>
                        <b>{exerciseOf(p)?.name ?? "Exercício"}</b>
                        <small>
                          {decision === "skipped"
                            ? "Pulado"
                            : ticked && !decision
                              ? `${ticked} de ${p.sets} séries feitas`
                              : `${p.sets} × ${p.reps}`}
                        </small>
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="exercise-row"
                  aria-current={open ? undefined : "step"}
                  onClick={() => show("")}
                >
                  <span className="exercise-mark">
                    <Flag size={18} />
                  </span>
                  <span>
                    <b>Finalizar</b>
                    <small>
                      {day.cardio
                        ? `Cardio de ${day.cardio.minutes ?? 20} min e esforço`
                        : "Esforço e recado"}
                    </small>
                  </span>
                </button>
              </nav>
            </fieldset>
          </form>
        </>
      )}
    </>
  );
}
