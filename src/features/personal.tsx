import { weeklyGoal, inactivityThreshold } from "../domain/validation";
import { StudentSettings } from "./StudentSettings";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Plus, Search, Pencil } from "lucide-react";
import { useApp } from "../app/context";
import {
  Heading,
  Empty,
  Field,
  capital,
  Poster,
  plural,
  shortDate,
} from "../components/ui";
import { Disc, WeekBar } from "../components/Plates";
import { workoutColor, workoutOf } from "../domain/plates";
import { rhythmWeeks } from "../domain/rhythm";
import { format, subDays } from "date-fns";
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
      const monday = rhythmWeeks(logs, 1)[0][0].date;
      return {
        student,
        logs,
        days,
        week: logs.filter((l) => l.date >= monday),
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
  const found = students.filter((s) => matches(s.student.name, query));
  const attention = students.filter((s) => s.attention).length;
  const since = format(subDays(new Date(), 30), "yyyy-MM-dd");
  const recent = data.logs
    .filter((l) => l.status !== "nao_realizado")
    .slice(0, 6);
  return (
    <>
      <Heading
        title={`${plural(weekCount(data.logs), "treino", "treinos")} na semana`}
        description={`${
          attention
            ? `${plural(attention, "aluno precisa", "alunos precisam")} de você.`
            : "Ninguém parado."
        } A meta de todos soma ${students.reduce((sum, s) => sum + weeklyGoal(s.student), 0)}.`}
      >
        <div className="search">
          <Search size={22} strokeWidth={3} />
          <input
            aria-label="Buscar aluno"
            placeholder="Buscar aluno"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          className="primary"
          aria-expanded={adding}
          onClick={() => setAdding(!adding)}
        >
          <Plus size={20} strokeWidth={3} /> Novo aluno
        </button>
      </Heading>
      {adding && (
        <form
          className="slab"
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
      {found.map((summary) => {
        const { student, logs, week, attention } = summary;
        const note = logs.find(
          (l) => l.studentNote && !l.trainerComment && l.date >= since,
        );
        return (
          <article
            className={`slab student ${attention ? "f-red" : ""}`}
            key={student.id}
          >
            <div className="student-head">
              <h2>
                <Link to={`/personal/alunos/${student.id}`}>
                  {student.name}
                </Link>
              </h2>
              <b>
                {weekCount(logs)} de {weeklyGoal(student)}
              </b>
            </div>
            <WeekBar
              logs={week}
              plans={data.plans}
              goal={weeklyGoal(student)}
            />
            <p>{lastSeen(summary)}</p>
            {note && (
              <Link
                className="student-note"
                to={`/personal/alunos/${student.id}?dia=${note.date}#historico`}
              >
                <q>{note.studentNote}</q> <b>Responder</b>
              </Link>
            )}
          </article>
        );
      })}
      {!found.length && (
        <Empty>
          {students.length
            ? `Nenhum aluno com “${query}” no nome.`
            : "Cadastre o primeiro aluno para montar o treino."}
        </Empty>
      )}
      {!!recent.length && !query && (
        <section>
          <h2 className="slab-title">Últimos treinos</h2>
          <div className="rows">
            {recent.map((log) => {
              const label = workoutOf(data.plans, log)?.label;
              return (
                <Link
                  className="recent"
                  key={log.id}
                  to={`/personal/alunos/${log.studentId}?dia=${log.date}#historico`}
                >
                  <Disc
                    color={workoutColor(label)}
                    size={60}
                    className={log.status}
                  >
                    {label ?? "–"}
                  </Disc>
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
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
export function StudentDetail() {
  const { studentId } = useParams();
  const { data } = useApp();
  const summary = useStudents().find((s) => s.student.id === studentId);
  if (!summary) return <Empty>Aluno não encontrado.</Empty>;
  const { student: s, plan, week, attention, logs } = summary;
  return (
    <>
      <Heading
        color={attention ? "red" : "sky"}
        title={s.name}
        description={`${lastSeen(summary)}. ${weekCount(logs)} de ${weeklyGoal(s)} nesta semana.`}
      >
        <WeekBar logs={week} plans={data.plans} goal={weeklyGoal(s)} />
        <Link className="go f-black" to="treino">
          <i>
            <ArrowRight size={34} strokeWidth={3.5} />
          </i>
          {plan ? "Editar treino" : "Criar treino"}
        </Link>
        <div className="row">
          <Link className="button" to="progresso">
            Fotos e peso
          </Link>
          <Link className="button" to={`/personal/relatorios?aluno=${s.id}`}>
            Evolução
          </Link>
        </div>
      </Heading>
      <section>
        <h2 className="slab-title">{plan?.name ?? "Sem treino publicado"}</h2>
        <div className="rows">
          {plan?.days.map((d) => (
            <div key={d.id}>
              <Disc color={workoutColor(d.label)} size={76}>
                {d.label}
              </Disc>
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
        color="blue"
        title={plural(data.exercises.length, "exercício", "exercícios")}
        description="Toque em um exercício para mudar o nome, o vídeo ou a orientação."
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
            <Plus size={20} strokeWidth={3} /> Novo exercício
          </button>
        }
      >
        <div className="search">
          <Search size={22} strokeWidth={3} />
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
          className="slab"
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
      {groups.map(({ name, items }) => (
        <section key={name}>
          <div className="library-head">
            <Poster as="h2">{capital(name)}</Poster>
          </div>
          <div className="rows">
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
                <Pencil size={20} strokeWidth={2.5} />
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
