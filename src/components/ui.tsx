import type { CSSProperties, ReactNode } from "react";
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
export type FieldColor = "yellow" | "red" | "blue" | "green" | "black" | "sky";
/** Título na maior largura que cabe sem quebrar palavras. */
export function Poster({
  as: Tag = "h1",
  children,
}: {
  as?: "h1" | "h2" | "b";
  children: string;
}) {
  const longest = Math.max(...children.split(/\s+/).map((w) => w.length), 7);
  return (
    <Tag className="poster" style={{ "--longest": longest } as CSSProperties}>
      {children}
    </Tag>
  );
}
/** Painel de cor da tela: topo no celular, metade fixa no computador. */
export function Heading({
  title,
  description,
  action,
  color = "yellow",
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  color?: FieldColor;
  children?: ReactNode;
}) {
  return (
    <header className={`stage f-${color}`}>
      <div className="stage-title">
        <Poster>{title}</Poster>
        {description && <p>{description}</p>}
        {action}
      </div>
      {children}
    </header>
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
}: {
  label: string;
  value: ReactNode;
  detail?: string;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value}</strong>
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
