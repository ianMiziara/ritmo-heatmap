import { useState } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
} from "date-fns";
import { useApp } from "../app/context";
import { Heading, Badge, Empty, dateLabel, Field } from "../components/ui";
import { repositories as repo } from "../data/local";
export function History({
  studentId,
  embedded = false,
}: {
  studentId?: string;
  embedded?: boolean;
}) {
  const { user, data, perform } = useApp();
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const [selected, setSelected] = useState("");
  const id = studentId ?? user!.id;
  const logs = data.logs.filter(
    (l) => l.studentId === id && l.date.startsWith(month),
  );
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
          description="Olhe para trás e veja o quanto você já fez."
        />
      )}
      <section className="card">
        <div className="section-title">
          <h2>Calendário de treinos</h2>
          <Field label="Mês">
            <input
              type="month"
              required
              value={month}
              onChange={(e) => {
                if (e.target.value) {
                  setMonth(e.target.value);
                  setSelected("");
                }
              }}
            />
          </Field>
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
            const logsDay = logs.filter((l) => l.date === key);
            const status = logsDay.some((l) => l.status === "concluido")
              ? "concluido"
              : logsDay[0]?.status;
            return (
              <button
                key={key}
                className={`${status ?? ""} ${selected === key ? "selected" : ""}`}
                onClick={() => setSelected(selected === key ? "" : key)}
                aria-label={`${dateLabel(key)}: ${status ?? "sem registro"}`}
              >
                {format(d, "d")}
              </button>
            );
          })}
        </div>
        <div className="legend">
          <Badge status="concluido" />
          <Badge status="parcial" />
          <Badge status="nao_realizado" />
          <small>Sem cor: sem registro, não indica falta.</small>
        </div>
      </section>
      {selected && (
        <button onClick={() => setSelected("")}>Mostrar o mês inteiro</button>
      )}
      {!logs.length && (
        <Empty>Seus treinos aparecerão aqui depois de registrados.</Empty>
      )}
      {logs
        .filter((l) => !selected || l.date === selected)
        .map((log) => {
          const plan = data.plans.find((p) => p.id === log.planId);
          const day = plan?.days.find((d) => d.id === log.dayId);
          return (
            <section className="card" key={log.id}>
              <div className="section-title">
                <div>
                  <small>{dateLabel(log.date)}</small>
                  <h3>Treino {day?.label ?? "arquivado"}</h3>
                </div>
                <Badge status={log.status} />
              </div>
              <p>
                {log.exerciseLogs.filter((e) => !e.skipped).length} exercícios
                feitos · Cardio:{" "}
                {log.cardioDone
                  ? `${log.cardioMinutes ?? 0} min`
                  : "não realizado"}
                {log.effort ? ` · Esforço ${log.effort}/5` : ""}
              </p>
              {!!log.exerciseLogs.length && (
                <details className="log-details">
                  <summary>Ver exercícios e séries registradas</summary>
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
                                ? "badge parcial"
                                : "badge concluido"
                            }
                          >
                            {entry.skipped ? "Pulado" : "Feito"}
                          </span>
                        </div>
                        {entry.sets?.map(
                          (set, index) =>
                            set && (
                              <p key={index}>
                                Série {index + 1}: {set.reps ?? "—"} reps ·{" "}
                                {set.load ?? "—"} kg
                              </p>
                            ),
                        )}
                        {entry.note && <blockquote>{entry.note}</blockquote>}
                      </div>
                    );
                  })}
                </details>
              )}
              {log.studentNote && <blockquote>{log.studentNote}</blockquote>}
              {log.trainerComment && (
                <div className="comment">
                  <b>Seu personal comentou</b>
                  <p>{log.trainerComment}</p>
                </div>
              )}
              {user!.role === "personal" && (
                <form
                  className="row"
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
                  <button>Salvar comentário</button>
                </form>
              )}
            </section>
          );
        })}
    </>
  );
}
