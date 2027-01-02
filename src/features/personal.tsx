import { weeklyGoal, inactivityThreshold } from "../domain/validation";
import { StudentSettings } from "./StudentSettings";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Camera,
  ChartColumn,
  Dumbbell,
  Plus,
  Search,
  Pencil,
} from "lucide-react";
import { useApp } from "../app/context";
import {
  Heading,
  Stat,
  Empty,
  Field,
  capital,
  GoalDashes,
  initials,
  plural,
  shortDate,
} from "../components/ui";
import { format, subDays } from "date-fns";
import { weekCount, inactiveDays, workoutOf } from "../domain/metrics";
import { repositories as repo } from "../data/local";
import { muscleGroups, type Exercise } from "../domain/models";
import { History } from "./History";
const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Busca sem diferenciar acentos: "triceps" encontra "Tríceps". */
const matches = (text: string, query: string) =>
  plain(text).includes(plain(query.trim()));
function useStudents() {
  const { data } = useApp();
  return data.users
    .filter((u) => u.role === "aluno")
    .map((student) => {
      const logs = data.logs.filter((l) => l.studentId === student.id);
      const days = inactiveDays(logs);

      return {
        student,
        logs,
        days,
        plan: data.plans.find((p) => p.studentId === student.id && p.active),
        attention: days === null || days >= inactivityThreshold(student),
      };
    })
    .sort(
      (a, b) =>
        Number(b.attention) - Number(a.attention) ||
        (b.days ?? Infinity) - (a.days ?? Infinity) ||
        a.student.name.localeCompare(b.student.name),
    );
}
type StudentSummary = ReturnType<typeof useStudents>[number];
const lastSeen = ({ days, attention, plan }: StudentSummary) =>
  !plan
    ? "Sem treino publicado"
    : days === null
      ? "Ainda sem registro"
      : days === 0
        ? "Treinou hoje"
        : days === 1
          ? "Treinou ontem"
          : `${attention ? "Parado" : "Treinou"} há ${days} dias`;
export function Dashboard() {
  const { data, perform } = useApp();
  const students = useStudents();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState("Todos");
  const since = format(subDays(new Date(), 30), "yyyy-MM-dd");
  const noteOf = (s: StudentSummary) =>
    s.logs.find((l) => l.studentNote && !l.trainerComment && l.date >= since);
  const attention = students.filter((s) => s.attention).length;
  const notes = students.flatMap((s) => {
    const log = noteOf(s);
    return log ? [{ log, student: s.student }] : [];
  });
  const found = students.filter(
    (s) =>
      matches(s.student.name, query) &&
      (filter === "Todos" ||
        (filter === "Parados" ? s.attention : !!noteOf(s))),
  );
  const recent = data.logs
    .filter((l) => l.status !== "nao_realizado")
    .slice(0, 6);
  return (
    <>
      <Heading
        title="Seus alunos"
        action={
          <button
            className="square"
            aria-label="Novo aluno"
            aria-expanded={adding}
            onClick={() => setAdding(!adding)}
          >
            <Plus size={26} />
          </button>
        }
      >
        <div className="stats">
          <Stat
            label={
              weekCount(data.logs) === 1
                ? "treino na semana"
                : "treinos na semana"
            }
            value={weekCount(data.logs)}
          />
          <Stat
            label={attention === 1 ? "aluno parado" : "alunos parados"}
            value={attention}
            alert={attention > 0}
          />
          <Stat
            label={notes.length === 1 ? "recado novo" : "recados novos"}
            value={notes.length}
          />
        </div>
        <div className="search">
          <Search size={20} />
          <input
            aria-label="Buscar aluno"
            placeholder="Buscar aluno"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="chips" role="group" aria-label="Filtrar alunos">
          {["Todos", "Parados", "Recados"].map((name) => (
            <button
              key={name}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </Heading>
      {adding && (
        <form
          className="card"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            if (
              await perform(
                () =>
                  repo.users.save({
                    id: crypto.randomUUID(),
                    name: String(fd.get("name")).trim(),
                    email: String(fd.get("email")).trim(),
                    role: "aluno",
                  }),
                "Aluno criado. A senha demonstrativa é treino123.",
              )
            )
              setAdding(false);
          }}
        >
          <h2>Novo aluno</h2>
          <div className="form-grid">
            <Field label="Nome completo">
              <input name="name" required minLength={2} autoFocus />
            </Field>
            <Field label="E-mail">
              <input name="email" type="email" required />
            </Field>
          </div>
          <button className="primary">Cadastrar aluno</button>
        </form>
      )}
      <div className="columns">
        <div>
          {found.map((summary) => {
            const { student, logs, attention } = summary;
            const done = weekCount(logs);
            const goal = weeklyGoal(student);
            return (
              <Link
                className={`card student ${attention ? "attention" : ""}`}
                key={student.id}
                to={`/personal/alunos/${student.id}`}
              >
                <span className="tile">{initials(student.name)}</span>
                <div>
                  <b>{student.name}</b>
                  <p>{lastSeen(summary)}</p>
                </div>
                <div className="student-goal">
                  <strong aria-label={`${done} de ${goal} na semana`}>
                    {done}
                    <span>/{goal}</span>
                  </strong>
                  <GoalDashes done={done} goal={goal} />
                </div>
              </Link>
            );
          })}
          {!found.length && (
            <Empty>
              {!students.length
                ? "Cadastre o primeiro aluno para montar o treino."
                : query
                  ? `Nenhum aluno com “${query}” no nome.`
                  : filter === "Parados"
                    ? "Ninguém parado. Todos treinaram dentro do prazo."
                    : "Nenhum recado esperando resposta."}
            </Empty>
          )}
        </div>
        <div>
          {notes.map(({ log, student }) => (
            <section className="card note" key={log.id}>
              <div className="card-head">
                <h2>Recado de {student.name.split(" ")[0]}</h2>
                <small>{shortDate(log.date)}</small>
              </div>
              <p>{log.studentNote}</p>
              <Link
                className="button full"
                to={`/personal/alunos/${student.id}?dia=${log.date}#historico`}
              >
                Responder
              </Link>
            </section>
          ))}
          {!!recent.length && (
            <section className="card">
              <h2>Últimos treinos</h2>
              <div className="lines">
                {recent.map((log) => (
                  <Link
                    className="recent"
                    key={log.id}
                    to={`/personal/alunos/${log.studentId}?dia=${log.date}#historico`}
                  >
                    <span className={`tile ${log.status}`}>
                      {workoutOf(data.plans, log)?.label ?? "–"}
                    </span>
                    <div>
                      <b>
                        {data.users.find((u) => u.id === log.studentId)?.name}
                      </b>
                      <p>
                        {capital(shortDate(log.date))}
                        {log.status === "parcial" && ", parcial"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
export function StudentDetail() {
  const { studentId } = useParams();
  const { data } = useApp();
  const summary = useStudents().find((s) => s.student.id === studentId);
  if (!summary) return <Empty>Aluno não encontrado.</Empty>;
  const { student: s, plan, attention, logs } = summary;
  return (
    <>
      <Heading
        title={s.name}
        description={
          <>
            <span className={attention ? "accent" : ""}>
              {lastSeen(summary)}
            </span>
            . {weekCount(logs)} de {weeklyGoal(s)} nesta semana.
          </>
        }
      >
        <div className="actions">
          <Link className="primary" to="treino">
            <Dumbbell size={20} />
            {plan ? "Editar treino" : "Criar treino"}
          </Link>
          <Link className="button" to="progresso">
            <Camera size={19} /> Fotos e peso
          </Link>
          <Link className="button" to={`/personal/relatorios?aluno=${s.id}`}>
            <ChartColumn size={19} /> Relatório
          </Link>
        </div>
      </Heading>
      <section className="card">
        <h2>{plan?.name ?? "Sem treino publicado"}</h2>
        {!!plan && (
          <div className="lines">
            {plan.days.map((d) => (
              <div className="recent" key={d.id}>
                <span className="tile">{d.label}</span>
                <div>
                  <b>{capital(d.muscleGroups.join(", ")) || "Personalizado"}</b>
                  <p>
                    {plural(d.exercises.length, "exercício", "exercícios")}
                    {d.cardio && ` e ${d.cardio.minutes ?? 20} min de cardio`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <div id="historico">
        <History studentId={s.id} embedded />
      </div>
      <StudentSettings
        key={`${s.id}:${s.weeklyGoal}:${s.inactivityDays}`}
        student={s}
      />
    </>
  );
}
export function Library() {
  const { data, perform } = useApp();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [editing, setEditing] = useState<Exercise | null>(null);
  const groups = muscleGroups
    .map((name) => ({
      name,
      items: data.exercises.filter(
        (e) =>
          e.muscleGroup === name &&
          (!group || group === name) &&
          matches(e.name, query),
      ),
    }))
    .filter((g) => g.items.length);
  return (
    <>
      <Heading
        title="Exercícios"
        description={`${data.exercises.length} na biblioteca. Toque em um para editar.`}
        action={
          <button
            className="square"
            aria-label="Novo exercício"
            onClick={() =>
              setEditing({
                id: crypto.randomUUID(),
                name: "",
                muscleGroup: "peito",
              })
            }
          >
            <Plus size={26} />
          </button>
        }
      >
        <div className="search">
          <Search size={20} />
          <input
            aria-label="Buscar exercício"
            placeholder="Buscar exercício"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="chips scroll" role="group" aria-label="Grupo muscular">
          {["", ...muscleGroups].map((g) => (
            <button
              key={g}
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
            >
              {capital(g) || "Todos"}
            </button>
          ))}
        </div>
      </Heading>
      {editing && (
        <form
          className="card"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await perform(() => repo.exercises.save(editing)))
              setEditing(null);
          }}
        >
          <h2>{editing.name || "Novo exercício"}</h2>
          <div className="form-grid">
            <Field label="Nome">
              <input
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
              />
            </Field>
            <Field label="Grupo muscular">
              <select
                value={editing.muscleGroup}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    muscleGroup: e.target.value as Exercise["muscleGroup"],
                  })
                }
              >
                {muscleGroups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </Field>
            <Field label="Vídeo (URL opcional)">
              <input
                type="url"
                value={editing.videoUrl ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, videoUrl: e.target.value })
                }
              />
            </Field>
            <Field label="Orientações">
              <input
                value={editing.notes ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, notes: e.target.value })
                }
              />
            </Field>
          </div>
          <div className="row">
            <button className="primary">Salvar exercício</button>
            <button type="button" onClick={() => setEditing(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {!groups.length && (
        <Empty>Nenhum exercício encontrado com esse filtro.</Empty>
      )}
      <div className="library">
        {groups.map(({ name, items }) => (
          <section className="card" key={name}>
            <h2>{capital(name)}</h2>
            <div className="lines">
              {items.map((e) => (
                <button
                  className="library-row"
                  key={e.id}
                  aria-label={`Editar ${e.name}`}
                  onClick={() => {
                    setEditing(e);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <span>
                    <b>{e.name}</b>
                    {e.notes && <small>{e.notes}</small>}
                  </span>
                  <Pencil size={18} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
