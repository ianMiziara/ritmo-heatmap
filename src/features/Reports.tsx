import { weeklyGoal } from "../domain/validation";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Camera } from "lucide-react";
import {
  format,
  subDays,
  startOfWeek,
  parseISO,
  differenceInCalendarDays,
} from "date-fns";
import {
  ResponsiveContainer,
  LineChart,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Bar,
  Legend,
} from "recharts";
import { ptBR } from "date-fns/locale";
import { useApp } from "../app/context";
import {
  Heading,
  Stat,
  Field,
  Empty,
  plural,
  dateLabel,
} from "../components/ui";
const dayMonth = (date: string) => format(parseISO(date), "dd/MM");
const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted)", fontSize: 13 },
} as const;
const tooltip = {
  contentStyle: {
    background: "var(--card)",
    border: "1px solid var(--line)",
    borderRadius: 8,
    color: "var(--ink)",
  },
  itemStyle: { color: "var(--ink)" },
  cursor: { fill: "var(--raised)", stroke: "var(--line)" },
} as const;
export function Reports() {
  const { user, data } = useApp();
  const [params] = useSearchParams();
  const students = data.users.filter((u) => u.role === "aluno");
  const [selected, setSelected] = useState(
    params.get("aluno") ?? students[0]?.id ?? "",
  );
  const id = user!.role === "aluno" ? user!.id : selected;
  const [from, setFrom] = useState(
    format(subDays(new Date(), 29), "yyyy-MM-dd"),
  );
  const [to, setTo] = useState(format(new Date(), "yyyy-MM-dd"));
  const [exerciseId, setExerciseId] = useState(
    params.get("exercicio") ?? data.exercises[0]?.id ?? "",
  );
  const [grouping, setGrouping] = useState("week");
  const logs = data.logs.filter(
    (l) => l.studentId === id && l.date >= from && l.date <= to,
  );
  const goal = weeklyGoal(data.users.find((u) => u.id === id));
  const valid = logs.filter((l) => l.status !== "nao_realizado");
  const done = logs.filter((l) => l.status === "concluido");
  const entries = valid.flatMap((l) => l.exerciseLogs);
  const skipped = entries.filter((e) => e.skipped);
  const findPlanned = (log: (typeof logs)[number], pe: string) =>
    data.plans
      .find((p) => p.id === log.planId)
      ?.days.find((d) => d.id === log.dayId)
      ?.exercises.find((e) => e.id === pe);
  const cardio = valid.filter(
    (l) =>
      !!data.plans
        .find((p) => p.id === l.planId)
        ?.days.find((d) => d.id === l.dayId)?.cardio,
  );
  const cardioCount = cardio.filter((l) => l.cardioDone).length;
  const rank = new Map<string, number>();
  valid.forEach((l) =>
    l.exerciseLogs
      .filter((e) => e.skipped)
      .forEach((e) => {
        const ex = findPlanned(l, e.plannedExerciseId);
        if (ex) rank.set(ex.exerciseId, (rank.get(ex.exerciseId) ?? 0) + 1);
      }),
  );
  // Só oferece exercícios com carga anotada no período.
  const withLoad = new Set(
    valid.flatMap((l) =>
      l.exerciseLogs
        .filter((e) => !e.skipped && e.sets?.some((s) => s?.load !== undefined))
        .map((e) => findPlanned(l, e.plannedExerciseId)?.exerciseId),
    ),
  );
  const recorded = data.exercises.filter((e) => withLoad.has(e.id));
  const exercise = recorded.some((e) => e.id === exerciseId)
    ? exerciseId
    : (recorded[0]?.id ?? exerciseId);
  const load = valid
    .map((l) => {
      const values = l.exerciseLogs
        .filter(
          (e) =>
            !e.skipped &&
            findPlanned(l, e.plannedExerciseId)?.exerciseId === exercise,
        )
        .flatMap((e) => e.sets ?? [])
        .flatMap((s) => (s?.load === undefined ? [] : [s.load]));
      return {
        date: l.date,
        carga: values.length ? Math.max(...values) : null,
      };
    })
    .filter((v) => v.carga !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
  const buckets = new Map<
    string,
    {
      periodo: string;
      concluidos: number;
      parciais: number;
      planejados: number;
    }
  >();
  if (
    from &&
    to &&
    from <= to &&
    differenceInCalendarDays(parseISO(to), parseISO(from)) <= 366
  ) {
    for (
      let i = 0;
      i <= differenceInCalendarDays(parseISO(to), parseISO(from));
      i++
    ) {
      const date = subDays(parseISO(to), i);
      const key =
        grouping === "week"
          ? format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd")
          : format(date, "yyyy-MM");
      const b = buckets.get(key) ?? {
        periodo: key,
        concluidos: 0,
        parciais: 0,
        planejados: 0,
      };
      b.planejados += goal / 7;
      buckets.set(key, b);
    }
  }
  logs.forEach((l) => {
    const key =
      grouping === "week"
        ? format(
            startOfWeek(parseISO(l.date), { weekStartsOn: 1 }),
            "yyyy-MM-dd",
          )
        : l.date.slice(0, 7);
    const b = buckets.get(key);
    if (b) {
      if (l.status === "concluido") b.concluidos++;
      if (l.status === "parcial") b.parciais++;
    }
  });
  const frequency = [...buckets.values()]
    .map((b) => ({ ...b, planejados: Number(b.planejados.toFixed(1)) }))
    .sort((a, b) => a.periodo.localeCompare(b.periodo));
  const periodLabel = (key: string) =>
    grouping === "week"
      ? dayMonth(key)
      : format(parseISO(`${key}-01`), "MMM yy", { locale: ptBR });
  return (
    <>
      <Heading
        title={user!.role === "personal" ? "Relatórios" : "Evolução"}
        action={
          user!.role === "aluno" && (
            <Link className="button" to="/aluno/progresso">
              <Camera size={19} /> Fotos e peso
            </Link>
          )
        }
      >
        <div className="filters">
          {user!.role === "personal" && (
            <Field label="Aluno">
              <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <div className="chips" role="group" aria-label="Período">
            {[
              [30, "30 dias"],
              [90, "3 meses"],
              [365, "1 ano"],
            ].map(([days, label]) => {
              const start = format(
                subDays(new Date(), Number(days) - 1),
                "yyyy-MM-dd",
              );
              const active =
                from === start && to === format(new Date(), "yyyy-MM-dd");
              return (
                <button
                  key={days}
                  aria-pressed={active}
                  onClick={() => {
                    setFrom(start);
                    setTo(format(new Date(), "yyyy-MM-dd"));
                    setGrouping(Number(days) > 90 ? "month" : "week");
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <details className="period">
          <summary>
            De {dateLabel(from)} a {dateLabel(to)}
          </summary>
          <div className="filters">
            <Field label="De">
              <input
                type="date"
                required
                value={from}
                max={to}
                onChange={(e) => {
                  if (e.target.value) setFrom(e.target.value);
                }}
              />
            </Field>
            <Field label="Até">
              <input
                type="date"
                required
                value={to}
                min={from}
                onChange={(e) => {
                  if (e.target.value) setTo(e.target.value);
                }}
              />
            </Field>
            <Field label="Agrupar">
              <select
                value={grouping}
                onChange={(e) => setGrouping(e.target.value)}
              >
                <option value="week">Por semana</option>
                <option value="month">Por mês</option>
              </select>
            </Field>
          </div>
        </details>
        <div className="stats">
          <Stat
            label="Treinos concluídos"
            value={done.length}
            detail={`${plural(valid.length - done.length, "parcial", "parciais")}, ${plural(logs.length - valid.length, "não realizado", "não realizados")}`}
          />
          <Stat
            label="Exercícios pulados"
            value={`${entries.length ? Math.round((skipped.length / entries.length) * 100) : 0}%`}
            detail={`${skipped.length} de ${entries.length} exercícios registrados`}
          />
          <Stat
            label="Cardio feito"
            value={
              cardio.length
                ? `${Math.round((cardioCount / cardio.length) * 100)}%`
                : "—"
            }
            detail={`${cardioCount} de ${cardio.length} treinos com cardio previsto`}
          />
        </div>
      </Heading>
      {!logs.length && (
        <Empty title="Sem treinos neste período">
          Escolha um período maior para ver os registros.
        </Empty>
      )}
      <section className="card">
        <h2>Frequência {grouping === "week" ? "semanal" : "mensal"}</h2>
        <p>
          A linha mostra a meta de {goal} por semana, proporcional aos dias do
          período.
        </p>
        {!frequency.length ? (
          <p>Selecione um período válido de até 366 dias.</p>
        ) : (
          <div className="chart">
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={frequency} margin={{ left: -24, right: 8 }}>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis
                  {...axis}
                  dataKey="periodo"
                  tickFormatter={periodLabel}
                />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip
                  {...tooltip}
                  labelFormatter={(v) =>
                    grouping === "week"
                      ? `Semana de ${periodLabel(String(v))}`
                      : periodLabel(String(v))
                  }
                />
                <Legend
                  itemSorter={null}
                  formatter={(v) => (
                    <span style={{ color: "var(--ink)" }}>{v}</span>
                  )}
                />
                <Bar
                  dataKey="concluidos"
                  name="Concluídos"
                  stackId="treinos"
                  maxBarSize={44}
                  fill="var(--orange)"
                  stroke="var(--card)"
                  strokeWidth={2}
                />
                <Bar
                  dataKey="parciais"
                  name="Parciais"
                  stackId="treinos"
                  maxBarSize={44}
                  fill="var(--half)"
                  stroke="var(--card)"
                  strokeWidth={2}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  dataKey="planejados"
                  name="Meta"
                  stroke="var(--muted)"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
      <div className="report-grid">
        <section className="card">
          <div className="section-title">
            <h2>Evolução de carga</h2>
          </div>
          <Field label="Exercício">
            <select
              value={exercise}
              onChange={(e) => setExerciseId(e.target.value)}
            >
              {(recorded.length ? recorded : data.exercises).map((e) => (
                <option value={e.id} key={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Field>
          <p>Maior carga registrada por execução, em kg.</p>
          {load.length ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart
                  data={load}
                  margin={{ left: -18, right: 12, top: 8 }}
                >
                  <CartesianGrid stroke="var(--line)" vertical={false} />
                  <XAxis
                    {...axis}
                    dataKey="date"
                    tickFormatter={dayMonth}
                    tickMargin={10}
                    padding={{ left: 14, right: 14 }}
                  />
                  <YAxis {...axis} domain={["auto", "auto"]} />
                  <Tooltip
                    {...tooltip}
                    labelFormatter={(v) => dayMonth(String(v))}
                  />
                  <Line
                    dataKey="carga"
                    name="Carga (kg)"
                    stroke="var(--orange)"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty>Registre cargas para visualizar a evolução.</Empty>
          )}
        </section>
        <section className="card">
          <h2>Exercícios mais pulados</h2>
          <p>Quantidade de vezes no período selecionado.</p>
          {[...rank.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([id, count], i) => (
              <div className="ranking" key={id}>
                <span>{i + 1}</span>
                <b>{data.exercises.find((e) => e.id === id)?.name}</b>
                <strong>{count}×</strong>
              </div>
            ))}
          {!rank.size && <Empty>Nenhum exercício pulado neste período.</Empty>}
        </section>
      </div>
    </>
  );
}
