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
import { Heading, Empty, plural, shortDate } from "../components/ui";
import { Heatmap } from "../components/Heatmap";
import { goalStreak } from "../domain/rhythm";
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
  return (
    <>
      <Heading
        title={`Bora, ${user!.name.split(" ")[0]}?`}
        description={date[0].toUpperCase() + date.slice(1)}
      />
      {pending.map((d) => (
        <div className="resume-banner" key={d.id}>
          <div>
            <b>Treino {d.label} em andamento</b>
            <p>Suas séries estão salvas.</p>
          </div>
          <Link className="button" to={`/aluno/treino/${d.id}`}>
            Retomar treino
          </Link>
        </div>
      ))}
      <div className="today">
        <section className="hero">
          <p className="hero-lead">
            {chosen
              ? "Treino escolhido"
              : trainedToday
                ? `Treino ${label(trainedToday)} feito hoje. O próximo é`
                : "Treino de hoje"}
          </p>
          <div className="hero-title">
            <strong>{day.label}</strong>
            <h2>{day.muscleGroups.join(", ") || "Treino personalizado"}</h2>
          </div>
          <ul>
            {day.exercises.map((e) => (
              <li key={e.id}>
                {data.exercises.find((x) => x.id === e.exerciseId)?.name ??
                  "Exercício"}
                <span>
                  {e.sets} × {e.reps}
                </span>
              </li>
            ))}
            {day.cardio && (
              <li>
                Cardio{day.cardio.required ? "" : " (opcional)"}
                <span>{day.cardio.minutes ?? 20} min</span>
              </li>
            )}
          </ul>
          <Link className="primary full" to={`/aluno/treino/${day.id}`}>
            {pending.some((d) => d.id === day.id)
              ? "Retomar treino"
              : "Começar treino"}
          </Link>
        </section>
        <section className="card rhythm">
          <h2>Seu ritmo</h2>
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
        </section>
      </div>
      {comment && (
        <section className="card trainer-note">
          <h2>Recado do seu personal</h2>
          <blockquote>{comment.trainerComment}</blockquote>
          <small>
            Sobre o treino {label(comment)} de {shortDate(comment.date)}
          </small>
        </section>
      )}
      <div className="section-title">
        <h2>Fazer outro treino</h2>
      </div>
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
            <strong>{d.label}</strong>
            <div>
              <b>{d.muscleGroups.join(", ") || "Treino personalizado"}</b>
              <small>
                {plural(d.exercises.length, "exercício", "exercícios")}
              </small>
            </div>
          </button>
        ))}
      </div>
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
