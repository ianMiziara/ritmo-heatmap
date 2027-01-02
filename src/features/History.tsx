import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { MonthCalendar } from "../components/MonthCalendar";
import { Disc } from "../components/Plates";
import { workoutColor } from "../domain/plates";
import { useApp } from "../app/context";
import {
  Heading,
  Badge,
  Empty,
  capital,
  monthLabel,
  plural,
  shortDate,
} from "../components/ui";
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
  const trained = all.filter((l) => l.status !== "nao_realizado").length;
  const calendar = (
    <MonthCalendar
      logs={logs}
      plans={data.plans}
      month={month}
      selected={selected}
      onMonth={show}
      onSelect={setSelected}
    />
  );
  return (
    <>
      {embedded ? (
        <section className="slab">{calendar}</section>
      ) : (
        <Heading
          color="black"
          title={plural(trained, "treino", "treinos")}
          description="Cada anilha é um dia. A cor é do treino que você fez."
        >
          {calendar}
        </Heading>
      )}
      <div className="logs">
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
            <section className="slab log" key={log.id}>
              <div className="log-head">
                <Disc
                  color={workoutColor(day?.label)}
                  size={60}
                  className={log.status}
                >
                  {day?.label ?? "–"}
                </Disc>
                <div>
                  <h3>{capital(shortDate(log.date))}</h3>
                  <small>
                    {day?.muscleGroups.join(", ") || "Treino arquivado"}
                  </small>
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
                          (s) => s?.load !== undefined || s?.reps !== undefined,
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
    </>
  );
}
