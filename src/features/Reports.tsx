import { weeklyGoal } from "../domain/validation";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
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
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { useApp } from "../app/context";
import { Heading, Stat, Field, Empty } from "../components/ui";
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
  const [exerciseId, setExerciseId] = useState(data.exercises[0]?.id ?? "");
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
  const load = valid
    .map((l) => {
      const values = l.exerciseLogs
        .filter(
          (e) =>
            !e.skipped &&
            findPlanned(l, e.plannedExerciseId)?.exerciseId === exerciseId,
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
  return (
    <>
      <Heading
        eyebrow="DADOS QUE ORIENTAM"
        title={
          user!.role === "personal"
            ? "Evolução em perspectiva."
            : "Seu esforço ganha forma."
        }
        description="Acompanhe a constância e encontre o próximo passo."
      />
      <section className="card filters">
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
      </section>
      <div className="stats">
        <Stat
          label="Treinos concluídos"
          value={done.length}
          detail={`${valid.length - done.length} parciais · ${logs.length - valid.length} não realizados`}
        />
        <Stat
          label="Exercícios pulados"
          value={`${entries.length ? Math.round((skipped.length / entries.length) * 100) : 0}%`}
          detail={`${skipped.length} de ${entries.length} exercícios registrados`}
        />
        <Stat
          label="Aderência ao cardio"
          value={
            cardio.length
              ? `${Math.round((cardioCount / cardio.length) * 100)}%`
              : "—"
          }
          detail={`${cardioCount} de ${cardio.length} execuções com cardio previsto`}
        />
      </div>
      {!logs.length && (
        <Empty>
          Não há registros neste período. Ajuste as datas ou registre um treino.
        </Empty>
      )}
      <section className="card">
        <h2>Frequência {grouping === "week" ? "semanal" : "mensal"}</h2>
        <p>
          Planejados: referência proporcional da meta atual de {goal} treinos
          por semana. Não há agenda fixa nesta fase.
        </p>
        {!frequency.length ? (
          <p>Selecione um período válido de até 366 dias.</p>
        ) : (
          <div className="chart">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={frequency}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="periodo" tickFormatter={(v) => v.slice(5)} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="planejados"
                  name="Meta proporcional"
                  fill="#aebdb2"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="concluidos"
                  name="Concluídos"
                  fill="#54852d"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="parciais"
                  name="Parciais"
                  fill="#d49c35"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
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
              value={exerciseId}
              onChange={(e) => setExerciseId(e.target.value)}
            >
              {data.exercises.map((e) => (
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
                <LineChart data={load}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} />
                  <YAxis />
                  <Tooltip />
                  <Line
                    dataKey="carga"
                    name="Carga (kg)"
                    stroke="#54852d"
                    strokeWidth={3}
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
