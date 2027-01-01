import {
  ExecutionForm,
  executionDraftKey,
  type ExecutionDraft,
} from "./ExecutionForm";
import { drafts } from "../data/drafts";
import { weeklyGoal } from "../domain/validation";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useApp } from "../app/context";
import {
  Heading,
  Empty,
  plural,
  shortDate,
  statusLabel,
} from "../components/ui";
import { DayCard } from "../components/DayCard";
import { MuscleMap } from "../components/MuscleMap";
import { Check, HeartPulse, Play } from "lucide-react";
import { Heatmap } from "../components/Heatmap";
import {
  goalStreak,
  lastPerformance,
  rhythmWeeks,
  setTarget,
} from "../domain/rhythm";
import type { WorkoutLog } from "../domain/models";
import { nextDay, weekCount } from "../domain/metrics";
export function Today() {
  const { user, data } = useApp();
  const plan = data.plans.find((p) => p.studentId === user!.id && p.active);
  const logs = data.logs.filter((l) => l.studentId === user!.id);
  const [chosen, setChosen] = useState("");
  if (!plan || !plan.days.length)
    return (
      <>
        <Heading title={`Olá, ${user!.name.split(" ")[0]}!`} />
        <Empty title="Seu treino ainda não chegou">
          Ele aparece aqui assim que seu personal publicar.
        </Empty>
      </>
    );
  const day = plan.days.find((d) => d.id === chosen) ?? nextDay(plan, logs);
  const count = weekCount(logs);
  const goal = weeklyGoal(data.users.find((u) => u.id === user!.id));
  const pending = plan.days.filter((d) => {
    try {
      const draft = drafts.read<ExecutionDraft>(
        executionDraftKey(user!.id, plan.id, d.id),
      );
      return draft && !data.logs.some((l) => l.id === draft.id);
    } catch {
      return false;
    }
  });
  const date = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });
  const today = format(new Date(), "yyyy-MM-dd");
  const trainedToday = logs.find(
    (l) => l.date === today && l.status !== "nao_realizado",
  );
  const streak = goalStreak(logs, goal);
  const comment = logs.find((l) => l.trainerComment);
  const label = (log: WorkoutLog) =>
    data.plans
      .find((p) => p.id === log.planId)
      ?.days.find((d) => d.id === log.dayId)?.label ?? "";
  const week = rhythmWeeks(logs, 1)[0];
  const resume = pending.some((d) => d.id === day.id);
  const others = pending.filter((d) => d.id !== day.id);
  return (
    <>
      <header className="stage today">
        <div className="today-top">
          <h1>Bora, {user!.name.split(" ")[0]}?</h1>
          <p>{date[0].toUpperCase() + date.slice(1)}</p>
        </div>
        <ol className="week" aria-label="Treinos desta semana">
          {week.map((d, i) => (
            <li
              key={d.date}
              className={`${d.status ?? ""} ${d.today ? "is-today" : ""}`}
              aria-label={`${shortDate(d.date)}: ${d.status ? statusLabel(d.status) : d.future ? "ainda não chegou" : "sem registro"}`}
            >
              <span>{"STQQSSD"[i]}</span>
              <i>
                {d.status && d.status !== "nao_realizado" ? (
                  <Check size={20} strokeWidth={3} />
                ) : (
                  Number(d.date.slice(8))
                )}
              </i>
            </li>
          ))}
        </ol>
        <div className="today-workout">
          <div>
            <p>
              {chosen
                ? "Treino escolhido"
                : trainedToday
                  ? `Treino ${label(trainedToday)} feito. O próximo é`
                  : "Treino de hoje"}
            </p>
            <strong className="today-letter">{day.label}</strong>
            <h2>{day.muscleGroups.join(", ") || "Treino personalizado"}</h2>
          </div>
          <MuscleMap groups={day.muscleGroups} both />
        </div>
        <Link className="primary full start" to={`/aluno/treino/${day.id}`}>
          <Play size={22} fill="currentColor" />
          {resume ? "Retomar treino" : "Começar treino"}
        </Link>
        {others.map((d) => (
          <Link className="button full" key={d.id} to={`/aluno/treino/${d.id}`}>
            Retomar o treino {d.label}, que ficou pela metade
          </Link>
        ))}
      </header>
      <div className="split">
        <section>
          <h2>O que tem hoje</h2>
          <ol className="list plan-list">
            {day.exercises.map((e) => {
              const exercise = data.exercises.find(
                (x) => x.id === e.exerciseId,
              );
              const load = setTarget(
                e,
                plan.id,
                lastPerformance(e.exerciseId, user!.id, data.plans, data.logs),
                0,
              ).load;
              return (
                <li key={e.id}>
                  <MuscleMap groups={exercise ? [exercise.muscleGroup] : []} />
                  <span>
                    <b>{exercise?.name ?? "Exercício"}</b>
                    <small>
                      {e.sets} × {e.reps}
                    </small>
                  </span>
                  {load !== undefined && (
                    <strong>
                      {load.toLocaleString("pt-BR")}
                      <small> kg</small>
                    </strong>
                  )}
                </li>
              );
            })}
            {day.cardio && (
              <li>
                <span className="cardio-icon">
                  <HeartPulse size={26} />
                </span>
                <span>
                  <b>Cardio</b>
                  <small>
                    {day.cardio.required ? "Obrigatório" : "Opcional"}
                  </small>
                </span>
                <strong>
                  {day.cardio.minutes ?? 20}
                  <small> min</small>
                </strong>
              </li>
            )}
          </ol>
        </section>
        <div>
          <section>
            <h2>Seu ritmo</h2>
            <div className="card rhythm">
              <div className="rhythm-week">
                <strong>
                  {count}
                  <span>/{goal}</span>
                </strong>
                <p>
                  {count >= goal
                    ? "Meta da semana batida."
                    : `${plural(goal - count, "treino", "treinos")} para bater a meta da semana.`}
                  {streak > 1 && ` São ${streak} semanas seguidas na meta.`}
                </p>
              </div>
              <Heatmap logs={logs} />
            </div>
          </section>
          {comment && (
            <section>
              <h2>Recado do seu personal</h2>
              <div className="trainer-note">
                <p>{comment.trainerComment}</p>
                <small>
                  Sobre o treino {label(comment)} de {shortDate(comment.date)}
                </small>
              </div>
            </section>
          )}
        </div>
      </div>
      <section>
        <h2>Trocar o treino</h2>
        <div className="day-cards">
          {plan.days.map((d) => (
            <button
              key={d.id}
              className={`day-card ${day.id === d.id ? "selected" : ""}`}
              aria-pressed={day.id === d.id}
              onClick={() => {
                setChosen(d.id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <DayCard day={d} />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
export function Execution() {
  const { data, user } = useApp();
  const { dayId } = useParams();
  const plan = data.plans.find(
    (p) =>
      p.studentId === user!.id &&
      p.active &&
      p.days.some((d) => d.id === dayId),
  );
  const day = plan?.days.find((d) => d.id === dayId);
  return plan && day ? (
    <ExecutionForm key={`${plan.id}:${day.id}`} plan={plan} day={day} />
  ) : (
    <Empty>Treino não encontrado. Volte à tela Hoje.</Empty>
  );
}
