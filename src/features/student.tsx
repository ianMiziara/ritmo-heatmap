import {
  ExecutionForm,
  executionDraftKey,
  type ExecutionDraft,
} from "./ExecutionForm";
import { drafts } from "../data/drafts";
import { weeklyGoal } from "../domain/validation";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Clock, Dumbbell, Flame } from "lucide-react";
import { format, startOfWeek, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useApp } from "../app/context";
import { Heading, Empty, Stat } from "../components/ui";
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
        <Empty>
          Seu personal ainda está preparando o treino. Volte em breve.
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
  return (
    <>
      <Heading
        eyebrow={format(new Date(), "EEEE, dd 'de' MMMM", {
          locale: ptBR,
        }).toUpperCase()}
        title={`Bora, ${user!.name.split(" ")[0]}?`}
        description="Mais um treino. Mais perto da sua melhor versão."
      />
      {pending.map((d) => (
        <div className="resume-banner" key={d.id}>
          <div>
            <b>Treino {d.label} em andamento</b>
            <p>Continue de onde parou. Suas séries estão salvas.</p>
          </div>
          <Link className="primary" to={`/aluno/treino/${d.id}`}>
            Retomar treino
          </Link>
        </div>
      ))}
      <section className="hero">
        <div>
          <span className="pill">SEU PRÓXIMO TREINO</span>
          <h2>
            Treino {day.label}
            <span>{day.muscleGroups.join(" + ")}</span>
          </h2>
          <div className="row hero-meta">
            <span>
              <Dumbbell size={17} />
              {day.exercises.length} exercícios
            </span>
            <span>
              <Clock size={17} />
              {day.cardio?.minutes ?? 0} min de cardio
            </span>
          </div>
          <Link className="primary" to={`/aluno/treino/${day.id}`}>
            Começar treino
          </Link>
        </div>
        <div className="hero-letter" aria-hidden="true">
          {day.label}
          <span>VAMOS EM FRENTE</span>
        </div>
      </section>
      <div className="section-title">
        <h2>Sua semana</h2>
        <span>Meta: {goal} treinos</span>
      </div>
      <div className="week">
        {Array.from({ length: 7 }, (_, i) => {
          const date = addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), i);
          const key = format(date, "yyyy-MM-dd");
          const done = logs.some(
            (l) => l.date === key && l.status !== "nao_realizado",
          );
          return (
            <div
              key={key}
              className={`${done ? "done" : ""} ${key === format(new Date(), "yyyy-MM-dd") ? "today" : ""}`}
            >
              <small>{format(date, "EEE", { locale: ptBR })}</small>
              <b>{done ? <Check size={20} /> : format(date, "dd")}</b>
            </div>
          );
        })}
      </div>
      <div className="stats">
        <Stat
          label="Presença na semana"
          value={`${count} / ${goal}`}
          detail="Treinos concluídos ou parciais"
        />
        <Stat
          label="Seu programa"
          value={plan.split === "custom" ? "Personalizado" : plan.split}
          detail={plan.name}
        />
        <Stat
          label="Cada treino conta"
          value={<Flame size={31} />}
          detail="Consistência vale mais que pressa."
        />
      </div>
      <div className="section-title">
        <h2>Seu programa</h2>
        <span>Escolha outro dia, se precisar</span>
      </div>
      <div className="day-cards">
        {plan.days.map((d) => (
          <button
            key={d.id}
            className={`day-card ${day.id === d.id ? "selected" : ""}`}
            onClick={() => setChosen(d.id)}
          >
            <strong>{d.label}</strong>
            <div>
              <b>{d.muscleGroups.join(", ") || "Treino personalizado"}</b>
              <small>{d.exercises.length} exercícios</small>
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
