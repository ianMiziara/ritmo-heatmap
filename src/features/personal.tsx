import { weeklyGoal, inactivityThreshold } from "../domain/validation";
import { StudentSettings } from "./StudentSettings";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plus, Search, Users, Dumbbell } from "lucide-react";
import { useApp } from "../app/context";
import { Heading, Stat, Empty, Field, dateLabel } from "../components/ui";
import { weekCount, inactiveDays } from "../domain/metrics";
import { repositories as repo } from "../data/local";
import { muscleGroups, type Exercise } from "../domain/models";
import { History } from "./History";
export function Dashboard() {
  const { data, user } = useApp();
  const students = data.users.filter((u) => u.role === "aluno");
  const alert = students.filter(
    (s) =>
      (inactiveDays(data.logs.filter((l) => l.studentId === s.id)) ?? 99) >=
      inactivityThreshold(s),
  );
  return (
    <>
      <Heading
        eyebrow="PAINEL DO PERSONAL"
        title={`Bom te ver, ${user!.name.split(" ")[0]}.`}
        description="Cada aluno tem seu ritmo. Acompanhe de perto."
        action={
          <Link className="primary" to="/personal/alunos">
            <Plus size={18} /> Gerenciar alunos
          </Link>
        }
      />
      <section className="hero compact">
        <div>
          <span className="pill">ACOMPANHAMENTO QUE FAZ A DIFERENÇA</span>
          <h2>
            Pequenos passos.
            <br />
            Grandes conquistas.
          </h2>
          <p>Você orienta. Eles evoluem. Todo dia conta.</p>
        </div>
        <div className="hero-symbol" aria-hidden="true"></div>
      </section>
      <div className="stats">
        <Stat
          label="Alunos ativos"
          value={students.length}
          detail="Pessoas em movimento"
        />
        <Stat
          label="Treinos nesta semana"
          value={weekCount(data.logs)}
          detail="Execuções concluídas e parciais"
        />
        <Stat
          label="Precisam de atenção"
          value={alert.length}
          detail="Conforme o alerta individual de cada aluno"
        />
      </div>
      <div className="section-title">
        <h2>De olho na evolução</h2>
        <Link to="/personal/relatorios">Ver relatórios</Link>
      </div>
      <StudentCards />
    </>
  );
}
function StudentCards({ query = "" }: { query?: string }) {
  const { data } = useApp();
  const students = data.users.filter(
    (u) =>
      u.role === "aluno" && u.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="student-grid">
      {!students.length && <Empty>Nenhum aluno encontrado.</Empty>}
      {students.map((s) => {
        const logs = data.logs.filter((l) => l.studentId === s.id);
        const last = logs.find((l) => l.status !== "nao_realizado");
        const days = inactiveDays(logs);
        const warning = days === null || days >= inactivityThreshold(s);
        return (
          <Link
            className="student-card"
            key={s.id}
            to={`/personal/alunos/${s.id}`}
          >
            <div className="row between">
              <div className="avatar large">
                {s.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </div>
            </div>
            <h3>{s.name}</h3>
            <small>
              {data.plans.find((p) => p.studentId === s.id && p.active)
                ?.split ?? "Sem treino"}{" "}
              · Meta de {weeklyGoal(s)}x por semana
            </small>
            <div className="student-count">
              <b>
                {weekCount(logs)}
                <span> / {weeklyGoal(s)}</span>
              </b>
              <span>treinos nesta semana</span>
            </div>
            <div className={`student-status ${warning ? "warning" : ""}`}>
              <i />
              {days === null
                ? "Ainda sem registro"
                : warning
                  ? `${days} dias sem treinar`
                  : "Em movimento"}
            </div>
            <small>Último treino: {last ? dateLabel(last.date) : "—"}</small>
          </Link>
        );
      })}
    </div>
  );
}
export function Students() {
  const { perform } = useApp();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  return (
    <>
      <Heading
        title="Seus alunos"
        description="Pessoas, objetivos e evolução. Tudo por aqui."
        action={
          <button className="primary" onClick={() => setAdding(!adding)}>
            <Plus size={18} /> Novo aluno
          </button>
        }
      />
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
      <div className="search">
        <Search size={19} />
        <input
          aria-label="Buscar aluno"
          placeholder="Buscar por nome…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <StudentCards query={query} />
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
        eyebrow="ACOMPANHAMENTO INDIVIDUAL"
        title={s.name}
        description={s.email}
        action={
          <Link className="primary" to="treino">
            <Dumbbell size={18} />
            {plan ? "Editar treino" : "Criar treino"}
          </Link>
        }
      />
      <div className="tabs">
        <Link to="progresso">Fotos e progresso</Link>
        <Link to={`/personal/relatorios?aluno=${s.id}`}>
          Relatório individual
        </Link>
      </div>
      <section className="card">
        <div className="section-title">
          <h2>{plan?.name ?? "Sem treino ativo"}</h2>
          <Users size={22} />
        </div>
        <div className="day-cards">
          {plan?.days.map((d) => (
            <div className="day-card" key={d.id}>
              <strong>{d.label}</strong>
              <div>
                <b>{d.muscleGroups.join(", ")}</b>
                <small>{d.exercises.length} exercícios</small>
              </div>
            </div>
          ))}
        </div>
      </section>
      <StudentSettings
        key={`${s.id}:${s.weeklyGoal}:${s.inactivityDays}`}
        student={s}
      />
      <History studentId={s.id} embedded />
    </>
  );
}
export function Library() {
  const { data, perform } = useApp();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [editing, setEditing] = useState<Exercise | null>(null);
  return (
    <>
      <Heading
        title="Biblioteca de exercícios"
        description="A base de um bom treino começa aqui."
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
      />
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
      <div className="filters">
        <div className="search">
          <Search size={19} />
          <input
            aria-label="Buscar exercício"
            placeholder="Buscar exercício…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          aria-label="Filtrar por grupo"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          <option value="">Todos os grupos</option>
          {muscleGroups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>
      <div className="library-grid">
        {data.exercises
          .filter(
            (e) =>
              (!group || e.muscleGroup === group) &&
              e.name.toLowerCase().includes(query.toLowerCase()),
          )
          .map((e) => (
            <section className="card" key={e.id}>
              <div className="exercise-icon">
                <Dumbbell size={23} />
              </div>
              <small className="eyebrow">{e.muscleGroup}</small>
              <h3>{e.name}</h3>
              <p>{e.notes || "Sem orientações adicionais."}</p>
              <button onClick={() => setEditing(e)}>Editar exercício</button>
            </section>
          ))}
      </div>
    </>
  );
}
