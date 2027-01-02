import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parseISO,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { WorkoutLog, WorkoutPlan } from "../domain/models";
import { workoutColor, workoutOf } from "../domain/plates";
import { dayStatus } from "../domain/rhythm";
import { capital, dateLabel, monthLabel, statusLabel } from "./ui";
/** Um mês de anilhas: a cor é do treino, o preenchimento é do resultado. */
export function MonthCalendar({
  logs,
  plans,
  month,
  selected,
  onMonth,
  onSelect,
}: {
  logs: WorkoutLog[];
  plans: WorkoutPlan[];
  month: string;
  selected: string;
  onMonth: (month: string) => void;
  onSelect: (date: string) => void;
}) {
  const first = parseISO(`${month}-01`);
  const days = eachDayOfInterval({ start: first, end: endOfMonth(first) });
  return (
    <div className="month">
      <div className="month-head">
        <h2>{capital(monthLabel(month))}</h2>
        <button
          className="icon-button"
          aria-label="Mês anterior"
          onClick={() => onMonth(format(addMonths(first, -1), "yyyy-MM"))}
        >
          <ChevronLeft size={26} strokeWidth={3} />
        </button>
        <button
          className="icon-button"
          aria-label="Próximo mês"
          disabled={month >= format(new Date(), "yyyy-MM")}
          onClick={() => onMonth(format(addMonths(first, 1), "yyyy-MM"))}
        >
          <ChevronRight size={26} strokeWidth={3} />
        </button>
      </div>
      <div className="calendar">
        {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => (
          <small key={i} aria-hidden="true">
            {d}
          </small>
        ))}
        {Array.from({ length: (getDay(first) + 6) % 7 }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const status = dayStatus(logs, key);
          const log = logs.find((l) => l.date === key && l.status === status);
          const label = log && workoutOf(plans, log)?.label;
          return (
            <button
              key={key}
              className={`${status ? `disc p-${workoutColor(label)} ${status}` : ""} ${selected === key ? "selected" : ""}`}
              aria-label={`${dateLabel(key)}: ${status ? `treino ${label ?? ""}, ${statusLabel(status).toLowerCase()}` : "sem registro"}`}
              aria-pressed={selected === key}
              disabled={!status}
              onClick={() => onSelect(selected === key ? "" : key)}
            >
              {format(d, "d")}
            </button>
          );
        })}
      </div>
      <div className="legend">
        {(["concluido", "parcial", "nao_realizado"] as const).map((status) => (
          <span key={status}>
            <i className={`disc p-blue ${status}`} />
            {statusLabel(status)}
          </span>
        ))}
      </div>
    </div>
  );
}
