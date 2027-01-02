import type { ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
export const dateLabel = (date: string) =>
  format(parseISO(date), "d 'de' MMM 'de' yyyy", { locale: ptBR });
export const shortDate = (date: string) =>
  format(parseISO(date), "EEE, d 'de' MMM", { locale: ptBR });
export const monthLabel = (month: string) =>
  format(parseISO(`${month}-01`), "MMMM 'de' yyyy", { locale: ptBR });
export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;
export const statusLabel = (status: string) =>
  (
    ({
      concluido: "Concluído",
      parcial: "Parcial",
      nao_realizado: "Não realizado",
    }) as Record<string, string>
  )[status] ?? status;
export const kg = (value: number) => value.toLocaleString("pt-BR");
export const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join("");
export function Heading({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="page-title">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </header>
  );
}
/** Quantos treinos da meta já saíram na semana. */
export function GoalDashes({ done, goal }: { done: number; goal: number }) {
  return (
    <span className="dashes" aria-hidden="true">
      {Array.from({ length: Math.max(goal, done) }, (_, i) => (
        <i key={i} className={i < done ? "on" : ""} />
      ))}
    </span>
  );
}
export function Empty({
  title,
  children,
  action,
}: {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      {title && <h3>{title}</h3>}
      <p>{children}</p>
      {action}
    </div>
  );
}
export function Stat({
  label,
  value,
  detail,
  alert,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  alert?: boolean;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong className={alert ? "accent" : ""}>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}
export function Badge({ status }: { status: string }) {
  return <span className={`badge ${status}`}>{statusLabel(status)}</span>;
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
