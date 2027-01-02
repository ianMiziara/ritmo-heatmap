import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ChevronDown, X } from "lucide-react";
import { format } from "date-fns";
import { useApp } from "../app/context";
import { useDraft } from "../app/useDraft";
import { Field, Heading, kg } from "../components/ui";
import { RestTimer, clock } from "../components/RestTimer";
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
  startedAt?: number;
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
/** Tempo de treino; rascunhos antigos não têm o início salvo. */
function Elapsed({ since }: { since?: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!since) return null;
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  const hours = Math.floor(seconds / 3600);
  return hours > 5 ? null : (
    <>
      {hours
        ? `${hours} h ${Math.floor(seconds / 60) % 60} min`
        : clock(seconds)}
      ,{" "}
    </>
  );
}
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
      startedAt: Date.now(),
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
  const show = setOpened;
  // Ao passar para o próximo exercício, ele precisa aparecer na tela.
  const list = useRef<HTMLDivElement>(null);
  const shown = useRef(openId);
  useEffect(() => {
    if (shown.current === openId) return;
    shown.current = openId;
    list.current
      ?.querySelector("[data-open]")
      ?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [openId]);
  const setCount = (p: PlannedExercise) =>
    Math.max(
      p.sets,
      value.entries[p.id]?.sets?.length ?? 0,
      value.setsDone?.[p.id]?.length ?? 0,
    );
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
    const marks = Array.from({ length: setCount(p) }, (_, i) =>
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
        { length: marks.length },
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
  /** Série além do plano: entra vazia e reabre o exercício. */
  const resize = (p: PlannedExercise, count: number) => {
    const fit = <T,>(list: T[] | undefined, empty: T) =>
      Array.from({ length: count }, (_, i) => list?.[i] ?? empty);
    draft.setValue((v) => {
      const marks = fit(v.setsDone?.[p.id], false);
      const decisions = { ...v.decisions };
      if (marks.every(Boolean)) decisions[p.id] = "done";
      else delete decisions[p.id];
      const entry = v.entries[p.id] ?? {
        plannedExerciseId: p.id,
        skipped: false,
      };
      return {
        ...v,
        decisions,
        entries: {
          ...v.entries,
          [p.id]: { ...entry, sets: fit(entry.sets, {}) },
        },
        setsDone: { ...v.setsDone, [p.id]: marks },
      };
    });
    setOpened(p.id);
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
                  sets: value.entries[p.id]?.sets?.filter(
                    (set, i) =>
                      i < p.sets ||
                      set?.load !== undefined ||
                      set?.reps !== undefined,
                  ),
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
            <fieldset disabled={busy} className="workout">
              <header className="workout-bar">
                <Link
                  className="button icon-button"
                  to="/aluno"
                  aria-label="Pausar e voltar"
                >
                  <X size={27} />
                </Link>
                <div>
                  <h1>Treino {day.label}</h1>
                  <p>
                    <Elapsed since={value.startedAt} />
                    {progress} de {day.exercises.length} exercícios
                  </p>
                </div>
                <button
                  type="button"
                  className="icon-button accent"
                  onClick={() => show("")}
                >
                  Concluir
                </button>
              </header>
              {draft.error && (
                <div className="draft-status error" role="status">
                  {draft.error}
                </div>
              )}
              <div ref={list}>
                {day.exercises.map((p) => {
                  const decision = value.decisions[p.id];
                  const ticked =
                    value.setsDone?.[p.id]?.filter(Boolean).length ?? 0;
                  const load = targetFor(p, 0).load;
                  const isOpen = openId === p.id;
                  return (
                    <section
                      className="card exercise"
                      key={p.id}
                      data-open={isOpen || undefined}
                    >
                      <button
                        type="button"
                        className={`exercise-row ${decision ?? ""}`}
                        aria-expanded={isOpen}
                        onClick={() => show(isOpen ? "nenhum" : p.id)}
                      >
                        <span>
                          <b>{exerciseOf(p)?.name ?? "Exercício"}</b>
                          <small>
                            {isOpen
                              ? `Descanso de ${p.restSeconds ?? 60} s`
                              : decision === "skipped"
                                ? "Pulado"
                                : decision === "done"
                                  ? "Feito"
                                  : ticked
                                    ? `${ticked} de ${setCount(p)} séries feitas`
                                    : `${p.sets} × ${p.reps}${load === undefined ? "" : `, ${kg(load)} kg`}`}
                          </small>
                        </span>
                        {decision === "done" ? (
                          <Check className="ok" size={24} strokeWidth={3} />
                        ) : (
                          <ChevronDown size={22} />
                        )}
                      </button>
                      {isOpen && (
                        <ExecutionExercise
                          planned={p}
                          exercise={exerciseOf(p)}
                          entry={value.entries[p.id]}
                          decision={decision}
                          setsDone={value.setsDone?.[p.id] ?? []}
                          targets={Array.from({ length: setCount(p) }, (_, i) =>
                            targetFor(p, i),
                          )}
                          last={history.get(p.id)}
                          onUpdate={(entry) => update(p.id, entry)}
                          onDecide={(next) => decide(p.id, next)}
                          onToggleSet={(i) => toggleSet(p, i)}
                          onResize={(count) => resize(p, count)}
                        />
                      )}
                    </section>
                  );
                })}
                <section
                  className="card exercise"
                  data-open={openId === "" || undefined}
                >
                  <button
                    type="button"
                    className="exercise-row"
                    aria-expanded={openId === ""}
                    onClick={() => show(openId === "" ? "nenhum" : "")}
                  >
                    <span>
                      <b>Para terminar</b>
                      <small>
                        {day.cardio
                          ? `Cardio de ${day.cardio.minutes ?? 20} min, esforço e recado`
                          : "Esforço e recado"}
                      </small>
                    </span>
                    <ChevronDown size={22} />
                  </button>
                  {openId === "" && (
                    <div className="finish">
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
                            {day.cardio.required
                              ? "(obrigatório)"
                              : "(opcional)"}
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
                      <button
                        className="primary full"
                        disabled={
                          busy ||
                          progress !== day.exercises.length ||
                          !day.exercises.length
                        }
                      >
                        <Check size={22} strokeWidth={3} />
                        {busy ? "Salvando…" : "Concluir treino"}
                      </button>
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
              </div>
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
