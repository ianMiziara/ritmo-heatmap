import {
  ExecutionForm,
  executionDraftKey,
  type ExecutionDraft,
} from "./ExecutionForm";
import { drafts } from "../data/drafts";
import { weeklyGoal } from "../domain/validation";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useApp } from "../app/context";
import {
  Heading,
  Empty,
  capital,
  dateLabel,
  kg,
  plural,
  shortDate,
  statusLabel,
} from "../components/ui";
import { ChevronRight, Clock, Dumbbell, Flame, Play } from "lucide-react";
import {
  goalStreak,
  lastPerformance,
  rhythmWeeks,
  setTarget,
} from "../domain/rhythm";
import type { WorkoutLog } from "../domain/models";
import {
  estimatedMinutes,
  nextDay,
  volume,
  weekCount,
} from "../domain/metrics";
const weekdays = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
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
  const week = rhythmWeeks(logs, 1)[0];
  const daily = week.map((d) => volume(logs.filter((l) => l.date === d.date)));
  const peak = Math.max(...daily, 1);
  const exerciseName = (id: string) =>
    data.exercises.find((x) => x.id === id)?.name ?? "Exercício";
  // Compara com a semana passada só até o mesmo dia, para não parecer queda.
  const between = (from: number, to: number) => {
    const [start, end] = [from, to].map((n) =>
      format(subDays(new Date(), n), "yyyy-MM-dd"),
    );
    return volume(logs.filter((l) => l.date >= start && l.date <= end));
  };
  const weekday = week.findIndex((d) => d.today);
  const weekVolume = between(weekday, 0);
  const lastVolume = between(weekday + 7, 7);
  const change = lastVolume
    ? Math.round((weekVolume / lastVolume - 1) * 100)
    : null;
  const best = (sets: { load?: number }[] = []) =>
    Math.max(0, ...sets.map((set) => set.load ?? 0));
  const lifts = day.exercises.flatMap((e) => {
    const last = lastPerformance(e.exerciseId, user!.id, data.plans, data.logs);
    if (!last || !best(last.sets)) return [];
    const before = lastPerformance(
      e.exerciseId,
      user!.id,
      data.plans,
      data.logs.filter((l) => l.date < last.date),
    );
    const load = best(last.sets);
    return [
      {
        name: exerciseName(e.exerciseId),
        load,
        gain: before ? load - best(before.sets) : 0,
      },
    ];
  });
  const lift = lifts.sort((a, b) => b.gain - a.gain)[0];
  return (
    <div className="today">
      <header className="today-head">
        <div>
          <b className="brand">Ritmo</b>
          <h1>{capital(date)}</h1>
        </div>
        {streak > 0 && (
          <span className="streak">
            <Flame size={22} /> {plural(streak, "semana", "semanas")}
          </span>
        )}
      </header>
      <section className="hero">
        <p>
          {trainedToday && !chosen
            ? `Treino ${label(trainedToday)} feito. O próximo é o ${day.label}`
            : chosen
              ? `Treino ${day.label}, escolhido por você`
              : `Treino ${day.label} de hoje`}
        </p>
        <h2>
          {capital(
            day.muscleGroups.join(", ").replace(/, ([^,]*)$/, " e $1"),
          ) || "Treino personalizado"}
        </h2>
        <div className="hero-facts">
          <span>
            <Dumbbell size={20} />
            {plural(day.exercises.length, "exercício", "exercícios")}
          </span>
          <span>
            <Clock size={20} />
            cerca de {estimatedMinutes(day)} min
          </span>
        </div>
        <Link className="start" to={`/aluno/treino/${day.id}`}>
          <Play size={21} fill="currentColor" />
          {resume ? "Retomar treino" : "Começar treino"}
        </Link>
      </section>
      {others.map((d) => (
        <Link className="card resume" key={d.id} to={`/aluno/treino/${d.id}`}>
          <span className="tile">{d.label}</span>
          <b>O treino {d.label} ficou pela metade</b>
          <ChevronRight size={22} />
        </Link>
      ))}
      <section className="card">
        <div className="card-head">
          <h2>Sua semana</h2>
          <span>
            <strong>{count}</strong> de {goal} treinos
          </span>
        </div>
        <ol className="week">
          {week.map((d, i) => (
            <li
              key={d.date}
              className={`${d.status ?? ""} ${d.today ? "is-today" : ""}`}
            >
              <div>
                <i
                  style={
                    d.status && d.status !== "nao_realizado"
                      ? { height: `${35 + (daily[i] / peak) * 65}%` }
                      : undefined
                  }
                />
              </div>
              <span aria-hidden="true">{weekdays[i]}</span>
              <span className="sr-only">
                {dateLabel(d.date)}:{" "}
                {d.status ? statusLabel(d.status).toLowerCase() : "sem treino"}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <div className="pair">
        {lift && (
          <div className="card">
            <p>{lift.name}</p>
            <strong className="big">{kg(lift.load)} kg</strong>
            <small className={lift.gain > 0 ? "up" : ""}>
              {lift.gain > 0
                ? `+${kg(lift.gain)} kg`
                : lift.gain < 0
                  ? `${kg(lift.gain)} kg`
                  : "igual à anterior"}
            </small>
          </div>
        )}
        <div className="card">
          <p>Volume da semana</p>
          <strong className="big">{kg(Math.round(weekVolume))} kg</strong>
          <small className={change && change > 0 ? "up" : ""}>
            {change === null
              ? "soma de carga × reps"
              : `${change > 0 ? "+" : ""}${change}% em 7 dias`}
          </small>
        </div>
      </div>
      {comment && (
        <section className="card note">
          <div className="card-head">
            <h2>Recado do seu personal</h2>
            <small>{shortDate(comment.date)}</small>
          </div>
          <p>{comment.trainerComment}</p>
        </section>
      )}
      <section className="card">
        <div className="card-head">
          <h2>Exercícios</h2>
          <div className="chips" role="group" aria-label="Trocar o treino">
            {plan.days.map((d) => (
              <button
                key={d.id}
                aria-pressed={day.id === d.id}
                aria-label={`Treino ${d.label}: ${d.muscleGroups.join(", ")}`}
                onClick={() => setChosen(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
        <ol className="lines">
          {day.exercises.map((e) => {
            const { load } = setTarget(
              e,
              plan.id,
              lastPerformance(e.exerciseId, user!.id, data.plans, data.logs),
              0,
            );
            return (
              <li key={e.id}>
                <b>{exerciseName(e.exerciseId)}</b>
                <span>
                  {e.sets} × {e.reps}
                  {load !== undefined && `, ${kg(load)} kg`}
                </span>
              </li>
            );
          })}
          {day.cardio && (
            <li>
              <b>Cardio</b>
              <span>
                {day.cardio.minutes ?? 20} min
                {!day.cardio.required && ", opcional"}
              </span>
            </li>
          )}
        </ol>
      </section>
    </div>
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
