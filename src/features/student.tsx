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
  capital,
  Poster,
} from "../components/ui";
import { Disc, WeekBar, kg } from "../components/Plates";
import { workoutColor } from "../domain/plates";
import { ArrowRight } from "lucide-react";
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
  const resume = pending.some((d) => d.id === day.id);
  const others = pending.filter((d) => d.id !== day.id);
  const week = new Set(
    rhythmWeeks(logs, 1)[0]
      .filter((d) => !d.future)
      .map((d) => d.date),
  );
  return (
    <>
      <header className="stage f-yellow today">
        <Disc color={workoutColor(day.label)} className="today-disc" />
        <p className="today-date">
          {date[0].toUpperCase() + date.slice(1)}.{" "}
          {chosen
            ? "Você escolheu o"
            : trainedToday
              ? `O ${label(trainedToday)} está feito. O próximo é o`
              : "Hoje é o"}
        </p>
        <strong className="today-letter">{day.label}</strong>
        <div className="today-name">
          <Poster>
            {capital(day.muscleGroups.join(", ")) || "Treino personalizado"}
          </Poster>
          <p>
            {plural(day.exercises.length, "exercício", "exercícios")}
            {day.cardio && ` e ${day.cardio.minutes ?? 20} min de cardio`}
          </p>
        </div>
        <div className="dock">
          <Link className="go f-black" to={`/aluno/treino/${day.id}`}>
            <i>
              <ArrowRight size={34} strokeWidth={3.5} />
            </i>
            {resume ? "Retomar" : "Treinar"}
          </Link>
        </div>
      </header>
      {others.map((d) => (
        <Link
          className="slab f-sky resume"
          key={d.id}
          to={`/aluno/treino/${d.id}`}
        >
          <Disc color={workoutColor(d.label)} size={56}>
            {d.label}
          </Disc>
          <b>Retomar o treino {d.label}, que ficou pela metade</b>
        </Link>
      ))}
      <section className="slab f-black">
        <div className="week-title">
          <h2>
            {count >= goal
              ? "Semana completa"
              : count
                ? `Falta${goal - count === 1 ? "" : "m"} ${goal - count}`
                : "Barra vazia"}
          </h2>
          <b>
            {count} de {goal}
          </b>
        </div>
        <WeekBar
          logs={logs.filter((l) => week.has(l.date))}
          plans={data.plans}
          goal={goal}
        />
        <p>
          {streak > 1
            ? `${streak} semanas seguidas na meta.`
            : "Cada treino feito coloca uma anilha na barra da semana."}
        </p>
      </section>
      <section>
        <h2 className="slab-title">O treino {day.label}</h2>
        <ol className="rows">
          {day.exercises.map((e) => {
            const { load } = setTarget(
              e,
              plan.id,
              lastPerformance(e.exerciseId, user!.id, data.plans, data.logs),
              0,
            );
            return (
              <li key={e.id}>
                <Disc color={workoutColor(day.label)} size={76}>
                  {load === undefined ? "–" : kg(load)}
                </Disc>
                <div>
                  <b>
                    {data.exercises.find((x) => x.id === e.exerciseId)?.name ??
                      "Exercício"}
                  </b>
                  <p>
                    {e.sets} × {e.reps}
                    {load !== undefined && `, ${kg(load)} kg`}
                  </p>
                </div>
              </li>
            );
          })}
          {day.cardio && (
            <li>
              <Disc color="grey" size={76}>
                {day.cardio.minutes ?? 20}
              </Disc>
              <div>
                <b>Cardio</b>
                <p>
                  {day.cardio.minutes ?? 20} min,{" "}
                  {day.cardio.required ? "obrigatório" : "opcional"}
                </p>
              </div>
            </li>
          )}
        </ol>
      </section>
      {comment && (
        <section className="slab f-sky quote">
          <p>{comment.trainerComment}</p>
          <small>
            Seu personal, sobre o treino {label(comment)} de{" "}
            {shortDate(comment.date)}
          </small>
        </section>
      )}
      <section className="slab">
        <h2>Trocar o treino</h2>
        <div className="swap">
          {plan.days.map((d) => (
            <button
              key={d.id}
              aria-pressed={day.id === d.id}
              aria-label={`Treino ${d.label}: ${d.muscleGroups.join(", ")}`}
              onClick={() => {
                setChosen(d.id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <Disc color={workoutColor(d.label)}>{d.label}</Disc>
              <small>{capital(d.muscleGroups.join(", "))}</small>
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
