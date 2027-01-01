import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
} from "date-fns";
import { useApp } from "../app/context";
import {
  Heading,
  Badge,
  Empty,
  dateLabel,
  monthLabel,
  plural,
  shortDate,
  statusLabel,
} from "../components/ui";
import { Heatmap, Legend } from "../components/Heatmap";
import { dayStatus } from "../domain/rhythm";
import { repositories as repo } from "../data/local";
export function History({
  studentId,
  embedded = false,
}: {
  studentId?: string;
  embedded?: boolean;
}) {
  const { user, data, perform } = useApp();
  const [params] = useSearchParams();
  const linked = /^\d{4}-\d{2}-\d{2}$/.test(params.get("dia") ?? "")
    ? params.get("dia")!
    : "";
  const id = studentId ?? user!.id;
  const all = data.logs.filter((l) => l.studentId === id);
  const latest = all[0]?.date.slice(0, 7);
  const thisMonth = format(new Date(), "yyyy-MM");
  const [month, setMonth] = useState(linked.slice(0, 7) || latest || thisMonth);
  const [selected, setSelected] = useState(linked);
  const logs = all.filter((l) => l.date.startsWith(month));
  const shown = logs.filter((l) => !selected || l.date === selected);
  const show = (next: string) => {
    setMonth(next);
    setSelected("");
  };
  const date = new Date(`${month}-01T12:00:00`);
  const days = eachDayOfInterval({
    start: startOfMonth(date),
    end: endOfMonth(date),
  });
  return (
    <>
      {!embedded && (
        <Heading
          title="Seu histórico"
          description={`${plural(all.filter((l) => l.status !== "nao_realizado").length, "treino registrado", "treinos registrados")} até aqui.`}
        />
      )}
      <section className="card">
        <h2>Últimos seis meses</h2>
        <Heatmap logs={all} weeks={26} />
      </section>
      <div className="history">
        <section className="card">
          <div className="section-title">
            <h2>{monthLabel(month)}</h2>
            <div className="row">
              <button
                className="icon-button"
                aria-label="Mês anterior"
                onClick={() => show(format(addMonths(date, -1), "yyyy-MM"))}
              >
                <ChevronLeft size={22} />
              </button>
              <button
                className="icon-button"
                aria-label="Próximo mês"
                disabled={month >= thisMonth}
                onClick={() => show(format(addMonths(date, 1), "yyyy-MM"))}
              >
                <ChevronRight size={22} />
              </button>
            </div>
          </div>
          <div className="calendar">
            {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
              <small key={d}>{d}</small>
            ))}
            {Array.from({ length: (getDay(days[0]) + 6) % 7 }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {days.map((d) => {
              const key = format(d, "yyyy-MM-dd");
              const status = dayStatus(logs, key);
              return (
                <button
                  key={key}
                  className={`${status ?? ""} ${selected === key ? "selected" : ""}`}
                  onClick={() => setSelected(selected === key ? "" : key)}
                  aria-label={`${dateLabel(key)}: ${status ? statusLabel(status) : "sem registro"}`}
                  aria-pressed={selected === key}
                  disabled={!status}
                >
                  {format(d, "d")}
                </button>
              );
            })}
          </div>
          <Legend />
        </section>
        <div>
          {selected && (
            <button className="show-month" onClick={() => setSelected("")}>
              Mostrar o mês inteiro
            </button>
          )}
          {!logs.length && (
            <Empty
              title={`Nenhum treino em ${monthLabel(month)}`}
              action={
                latest &&
                latest !== month && (
                  <button onClick={() => show(latest)}>
                    Ver {monthLabel(latest)}
                  </button>
                )
              }
            >
              {latest
                ? "O último registro está em outro mês."
                : "Os treinos concluídos aparecem aqui."}
            </Empty>
          )}
          {shown.map((log) => {
            const plan = data.plans.find((p) => p.id === log.planId);
            const day = plan?.days.find((d) => d.id === log.dayId);
            return (
              <section className="card" key={log.id}>
                <div className="section-title">
                  <div>
                    <h3>Treino {day?.label ?? "arquivado"}</h3>
                    <small>{shortDate(log.date)}</small>
                  </div>
                  <Badge status={log.status} />
                </div>
                <p>
                  {[
                    plural(
                      log.exerciseLogs.filter((e) => !e.skipped).length,
                      "exercício feito",
                      "exercícios feitos",
                    ),
                    log.cardioDone
                      ? `${log.cardioMinutes ?? 0} min de cardio`
                      : "sem cardio",
                    log.effort && `esforço ${log.effort} de 5`,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {!!log.exerciseLogs.length && (
                  <details className="log-details">
                    <summary>Ver exercícios e cargas</summary>
                    {log.exerciseLogs.map((entry) => {
                      const planned = day?.exercises.find(
                        (p) => p.id === entry.plannedExerciseId,
                      );
                      const exercise = data.exercises.find(
                        (e) => e.id === planned?.exerciseId,
                      );
                      return (
                        <div
                          className="log-exercise"
                          key={entry.plannedExerciseId}
                        >
                          <div className="row between">
                            <b>{exercise?.name ?? "Exercício arquivado"}</b>
                            <span
                              className={
                                entry.skipped
                                  ? "badge skipped"
                                  : "badge concluido"
                              }
                            >
                              {entry.skipped ? "Pulado" : "Feito"}
                            </span>
                          </div>
                          {entry.sets?.some(
                            (s) =>
                              s?.load !== undefined || s?.reps !== undefined,
                          ) && (
                            <p className="set-list">
                              {entry.sets.map((set, index) => (
                                <span key={index}>
                                  {set?.reps ?? "–"} × {set?.load ?? "–"} kg
                                </span>
                              ))}
                            </p>
                          )}
                          {entry.note && <blockquote>{entry.note}</blockquote>}
                        </div>
                      );
                    })}
                  </details>
                )}
                {log.studentNote && <blockquote>{log.studentNote}</blockquote>}
                {log.trainerComment && user!.role === "aluno" && (
                  <div className="comment">
                    <b>Seu personal comentou</b>
                    <p>{log.trainerComment}</p>
                  </div>
                )}
                {user!.role === "personal" && (
                  <form
                    className="row comment-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      void perform(
                        () =>
                          repo.logs.save({
                            ...log,
                            trainerComment: String(form.get("comment")),
                          }),
                        "Comentário salvo.",
                      );
                    }}
                  >
                    <input
                      name="comment"
                      aria-label="Comentário do personal"
                      defaultValue={log.trainerComment}
                      placeholder="Deixe uma orientação…"
                      required
                    />
                    <button>
                      {log.trainerComment ? "Atualizar" : "Comentar"}
                    </button>
                  </form>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
