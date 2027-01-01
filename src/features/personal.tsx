import { weeklyGoal, inactivityThreshold } from "../domain/validation";
import { StudentSettings } from "./StudentSettings";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plus, Search, Dumbbell, Pencil } from "lucide-react";
import { useApp } from "../app/context";
import {
  Heading,
  Badge,
  Stat,
  Empty,
  Field,
  capital,
  initials,
  plural,
  shortDate,
} from "../components/ui";
import { DayCard } from "../components/DayCard";
import { MuscleMap } from "../components/MuscleMap";
import { format, subDays } from "date-fns";
import { Heatmap } from "../components/Heatmap";
import { weekCount, inactiveDays } from "../domain/metrics";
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
export function Dashboard() {
  const { data, user } = useApp();
  const students = useStudents();
  const attention = students.filter((s) => s.attention);
  const others = students.filter((s) => !s.attention);
  const since = format(subDays(new Date(), 30), "yyyy-MM-dd");
  const unanswered = data.logs.filter(
    (l) => l.studentNote && !l.trainerComment && l.date >= since,
  ).length;
  const recent = data.logs
    .filter((l) => l.status !== "nao_realizado")
    .slice(0, 6);
  return (
    <>
      <Heading title={`Bom te ver, ${user!.name.split(" ")[0]}.`}>
        <div className="stats">
          <Stat
            label="Treinos na semana"
            value={weekCount(data.logs)}
            detail={`Meta somada de ${students.reduce((sum, s) => sum + weeklyGoal(s.student), 0)}`}
          />
          <Stat
            label="Precisam de atenção"
            value={attention.length}
            detail={`De ${plural(students.length, "aluno", "alunos")}`}
          />
          <Stat
            label="Recados sem resposta"
            value={unanswered}
            detail="Nos últimos 30 dias"
          />
        </div>
      </Heading>
      <div className="dashboard">
        <div>
          {!students.length && (
            <Empty
              title="Nenhum aluno ainda"
              action={
                <Link className="primary" to="/personal/alunos">
                  Cadastrar aluno
                </Link>
              }
            >
              Cadastre o primeiro aluno para montar o treino.
            </Empty>
          )}
          {!!attention.length && (
            <>
              <h2>Precisam de atenção</h2>
              <StudentList students={attention} />
            </>
          )}
          {!!others.length && (
            <>
              <h2>Em dia</h2>
              <StudentList students={others} />
            </>
          )}
        </div>
        <section>
          <h2>Treinos recentes</h2>
          {!recent.length && (
            <Empty>Os treinos dos alunos aparecem aqui.</Empty>
          )}
          <div className="list">
            {recent.map((log) => {
              const student = data.users.find((u) => u.id === log.studentId);
              const day = data.plans
                .find((p) => p.id === log.planId)
                ?.days.find((d) => d.id === log.dayId);
              return (
                <Link
                  className="recent"
                  key={log.id}
                  to={`/personal/alunos/${log.studentId}?dia=${log.date}#historico`}
                >
                  <div>
                    <b>{student?.name}</b>
                    <small>
                      Treino {day?.label ?? "arquivado"}, {shortDate(log.date)}
                    </small>
                    {log.studentNote && (
                      <blockquote>{log.studentNote}</blockquote>
                    )}
                    {log.studentNote && !log.trainerComment && (
                      <small className="reply-hint">Responder ao aluno</small>
                    )}
                  </div>
                  <Badge status={log.status} />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
function StudentList({ students }: { students: StudentSummary[] }) {
  return (
    <div className="list">
      {students.map(({ student, logs, days, plan, attention }) => (
        <Link
          className="student-row"
          key={student.id}
          to={`/personal/alunos/${student.id}`}
        >
          <div className="avatar">{initials(student.name)}</div>
          <div className="student-info">
            <b>{student.name}</b>
            <small>
              {!plan
                ? "Sem treino publicado"
                : `${weekCount(logs)} de ${weeklyGoal(student)} nesta semana`}
            </small>
            <small className={attention ? "warning" : ""}>
              {days === null
                ? "Ainda sem registro"
                : days === 0
                  ? "Treinou hoje"
                  : days === 1
                    ? "Treinou ontem"
                    : `${attention ? "Parado" : "Treinou"} há ${days} dias`}
            </small>
          </div>
          <Heatmap logs={logs} weeks={12} compact />
        </Link>
      ))}
    </div>
  );
}
export function Students() {
  const { perform } = useApp();
  const students = useStudents();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const found = students.filter((s) => matches(s.student.name, query));
  return (
    <>
      <Heading
        title="Seus alunos"
        action={
          <button className="primary" onClick={() => setAdding(!adding)}>
            <Plus size={18} /> Novo aluno
          </button>
        }
      >
        <div className="search">
          <Search size={19} />
          <input
            aria-label="Buscar aluno"
            placeholder="Buscar por nome…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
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
              <input name="name" required minLength={2} />
            </Field>
            <Field label="E-mail">
              <input name="email" type="email" required />
            </Field>
          </div>
          <button className="primary">Cadastrar aluno</button>
        </form>
      )}
      {found.length ? (
        <StudentList students={found} />
      ) : (
        <Empty>
          {students.length
            ? `Nenhum aluno com “${query}” no nome.`
            : "Cadastre o primeiro aluno para montar o treino."}
        </Empty>
      )}
    </>
  );
}
export function StudentDetail() {
  const { studentId } = useParams();
  const { data } = useApp();
  const s = data.users.find((u) => u.id === studentId && u.role === "aluno");
  const plan = data.plans.find((p) => p.studentId === studentId && p.active);
  if (!s) return <Empty>Aluno não encontrado.</Empty>;
  return (
    <>
      <Heading
        title={s.name}
        description={s.email}
        action={
          <Link className="primary" to="treino">
            <Dumbbell size={18} />
            {plan ? "Editar treino" : "Criar treino"}
          </Link>
        }
      >
        <Heatmap
          logs={data.logs.filter((l) => l.studentId === s.id)}
          weeks={26}
        />
        <div className="tabs">
          <Link className="button" to="progresso">
            Fotos e peso
          </Link>
          <Link className="button" to={`/personal/relatorios?aluno=${s.id}`}>
            Relatório
          </Link>
        </div>
      </Heading>
      <section>
        <h2>{plan?.name ?? "Sem treino publicado"}</h2>
        <div className="day-cards">
          {plan?.days.map((d) => (
            <div className="day-card" key={d.id}>
              <DayCard day={d} />
            </div>
          ))}
        </div>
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
        title="Biblioteca de exercícios"
        description={plural(data.exercises.length, "exercício", "exercícios")}
        action={
          <button
            className="primary"
            onClick={() =>
              setEditing({
                id: crypto.randomUUID(),
                name: "",
                muscleGroup: "peito",
              })
            }
          >
            <Plus size={18} /> Novo exercício
          </button>
        }
      >
        <div className="search">
          <Search size={19} />
          <input
            aria-label="Buscar exercício"
            placeholder="Buscar exercício…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="chips scroll" role="group" aria-label="Grupo muscular">
          {["", ...muscleGroups].map((g) => (
            <button
              key={g}
              aria-pressed={group === g}
              className={group === g ? "selected" : ""}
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
          <section key={name}>
            <div className="library-head">
              <MuscleMap groups={[name]} />
              <h2>{name}</h2>
            </div>
            <div className="list">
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
                  <Pencil size={17} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
