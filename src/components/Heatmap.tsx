import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { WorkoutLog } from "../domain/models";
import { rhythmWeeks } from "../domain/rhythm";
import { dateLabel, statusLabel } from "./ui";

/** Uma coluna por semana, de segunda (topo) a domingo. */
export function Heatmap({
  logs,
  weeks = 16,
  compact = false,
}: {
  logs: WorkoutLog[];
  weeks?: number;
  compact?: boolean;
}) {
  const columns = rhythmWeeks(logs, weeks);
  const days = columns.flat();
  const trained = days.filter(
    (d) => d.status && d.status !== "nao_realizado",
  ).length;
  const month = (week: number) =>
    format(parseISO(columns[week][0].date), "MMM", { locale: ptBR });
  return (
    <div className={`heatmap ${compact ? "compact" : ""}`}>
      <div
        className="heatmap-grid"
        style={{ "--weeks": weeks } as React.CSSProperties}
        role="img"
        aria-label={`${trained} dias com treino nas últimas ${weeks} semanas`}
      >
        {!compact &&
          ["seg", "", "qua", "", "sex", "", "dom"].map((label, i) => (
            <span
              className="heatmap-day"
              key={i}
              style={{ gridRow: i + 2, gridColumn: 1 }}
            >
              {label}
            </span>
          ))}
        {!compact &&
          columns.map(
            (week, i) =>
              // O rótulo ocupa três colunas: não cabe nas duas últimas.
              i < weeks - 2 &&
              (i ? month(i) !== month(i - 1) : month(0) === month(2)) && (
                <span
                  className="heatmap-month"
                  key={week[0].date}
                  style={{ gridRow: 1, gridColumn: `${i + 2} / span 3` }}
                >
                  {month(i)}
                </span>
              ),
          )}
        {columns.map((week, i) =>
          week.map((day, j) => (
            <i
              key={day.date}
              className={`cell ${day.status ?? ""} ${day.today ? "is-today" : ""} ${day.future ? "future" : ""}`}
              style={{
                gridRow: j + (compact ? 1 : 2),
                gridColumn: i + (compact ? 1 : 2),
              }}
              title={
                day.future
                  ? undefined
                  : `${dateLabel(day.date)}: ${day.status ? statusLabel(day.status).toLowerCase() : "sem registro"}`
              }
            />
          )),
        )}
      </div>
      {!compact && <Legend />}
    </div>
  );
}

export function Legend() {
  return (
    <div className="legend">
      {(["concluido", "parcial", "nao_realizado"] as const).map((status) => (
        <span key={status}>
          <i className={`cell ${status}`} />
          {statusLabel(status)}
        </span>
      ))}
    </div>
  );
}
