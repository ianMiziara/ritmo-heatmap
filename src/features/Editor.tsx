import { useDraft } from "../app/useDraft";
import { validatePlan } from "../domain/validation";
import { useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { GripVertical, Trash2, ArrowUp, ArrowDown, Save } from "lucide-react";
import { useApp } from "../app/context";
import { Heading, Empty, Field } from "../components/ui";
import {
  muscleGroups,
  type WorkoutPlan,
  type WorkoutDay,
  type PlannedExercise,
} from "../domain/models";
import { repositories as repo } from "../data/local";
const newDay = (label: string): WorkoutDay => ({
  id: crypto.randomUUID(),
  label,
  muscleGroups: [],
  exercises: [],
});
export function Editor() {
  const { studentId } = useParams();
  const { data } = useApp();
  const student = data.users.find(
    (u) => u.id === studentId && u.role === "aluno",
  );
  if (!student) return <Empty>Aluno não encontrado.</Empty>;
  return (
    <EditorForm key={student.id} studentId={student.id} name={student.name} />
  );
}
function EditorForm({ studentId, name }: { studentId: string; name: string }) {
  const { data, user, perform, notify } = useApp();
  const navigate = useNavigate();
  const [baseline] = useState(
    () =>
      data.plans.find((p) => p.studentId === studentId && p.active)?.id ??
      "new",
  );
  const draft = useDraft<WorkoutPlan>(
    `editor:${user!.id}:${studentId}:${baseline}`,
    () =>
      structuredClone(
        data.plans.find((p) => p.studentId === studentId && p.active) ?? {
          id: crypto.randomUUID(),
          studentId,
          name: `Treino - ${name}`,
          split: "ABC",
          days: ["A", "B", "C"].map(newDay),
          active: true,
          createdAt: new Date().toISOString(),
        },
      ),
  );
  const { value: plan, setValue: setPlan } = draft;
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [undo, setUndo] = useState<WorkoutPlan | null>(null);
  const day = plan.days[active];
  const changeDay = (patch: Partial<WorkoutDay>) =>
    setPlan((p) => ({
      ...p,
      days: p.days.map((d, i) => (i === active ? { ...d, ...patch } : d)),
    }));
  const changeExercise = (index: number, patch: Partial<PlannedExercise>) =>
    changeDay({
      exercises: day.exercises.map((e, i) =>
        i === index ? { ...e, ...patch } : e,
      ),
    });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= day.exercises.length) return;
    const list = [...day.exercises];
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    changeDay({ exercises: list });
  };
  const setCount = (count: number, split = plan.split) => {
    if (!Number.isInteger(count) || count < 1 || count > 10) return;
    if (count < plan.days.length) setUndo(structuredClone(plan));
    setPlan((p) => ({
      ...p,
      split,
      days: Array.from(
        { length: count },
        (_, i) => p.days[i] ?? newDay(String.fromCharCode(65 + i)),
      ),
    }));
    setActive(0);
  };
  return (
    <>
      <Heading
        eyebrow={`PROGRAMA DE ${name.toUpperCase()}`}
        title="Monte o próximo passo."
        description="Organize os dias. Ajuste os detalhes. Faça o treino ser dele."
        action={
          <Link className="button" to={`/personal/alunos/${studentId}`}>
            Voltar
          </Link>
        }
      />
      <div
        className={`draft-status ${draft.error ? "error" : ""}`}
        role="status"
      >
        {draft.error ||
          (draft.saved
            ? "Rascunho salvo neste dispositivo. O aluno só verá as alterações após salvar o treino."
            : "Suas alterações serão salvas como rascunho automaticamente.")}
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (submitting.current) return;
          const error = validatePlan(plan);
          if (error) {
            notify(error);
            return;
          }
          submitting.current = true;
          setBusy(true);
          /* Versionar preserva as referências dos logs anteriores. */ const saved =
            {
              ...plan,
              id: crypto.randomUUID(),
              createdAt: new Date().toISOString(),
            };
          if (
            await perform(
              () => repo.workouts.save(saved),
              "Treino publicado para o aluno.",
            )
          ) {
            draft.clear();
            navigate(`/personal/alunos/${studentId}`);
          }
          submitting.current = false;
          setBusy(false);
        }}
      >
        <fieldset disabled={busy} className="execution-fieldset">
          {undo && (
            <div className="draft-status" role="status">
              Restaurar o treino anterior à última remoção ou troca de modelo.
              <button
                type="button"
                onClick={() => {
                  setPlan(undo);
                  setActive(0);
                  setUndo(null);
                }}
              >
                Desfazer alteração
              </button>
            </div>
          )}
          <section className="card">
            <div className="step-title">
              <span>01</span>
              <h2>O programa</h2>
            </div>
            <div className="form-grid">
              <Field label="Nome do treino">
                <input
                  required
                  value={plan.name}
                  onChange={(e) => setPlan({ ...plan, name: e.target.value })}
                />
              </Field>
              <Field label="Divisão">
                <select
                  value={plan.split}
                  onChange={(e) => {
                    const split = e.target.value as WorkoutPlan["split"];
                    if (split !== "custom") setCount(split.length, split);
                    else setPlan((p) => ({ ...p, split }));
                  }}
                >
                  {["AB", "ABC", "ABCD", "ABCDE", "custom"].map((s) => (
                    <option key={s} value={s}>
                      {s === "custom" ? "Personalizada" : s}
                    </option>
                  ))}
                </select>
              </Field>
              {plan.split === "custom" && (
                <Field label="Quantidade de dias (1 a 10)">
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={plan.days.length}
                    onChange={(e) => setCount(Number(e.target.value))}
                  />
                </Field>
              )}
              <Field label="Usar treino como modelo">
                <select
                  value=""
                  onChange={(e) => {
                    const source = data.plans.find(
                      (p) => p.id === e.target.value,
                    );
                    if (source) {
                      setUndo(structuredClone(plan));
                      setPlan((p) => ({
                        ...p,
                        split: source.split,
                        days: source.days.map((d) => ({
                          ...structuredClone(d),
                          id: crypto.randomUUID(),
                          exercises: d.exercises.map((ex) => ({
                            ...ex,
                            id: crypto.randomUUID(),
                          })),
                        })),
                      }));
                      setActive(0);
                      notify(
                        "Modelo copiado. Revise as cargas antes de salvar.",
                      );
                    }
                  }}
                >
                  <option value="">Selecione um treino…</option>
                  {data.plans
                    .filter((p) => p.active && p.studentId !== studentId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </Field>
            </div>
          </section>
          <div className="editor-tabs">
            {plan.days.map((d, i) => (
              <button
                type="button"
                className={active === i ? "active" : ""}
                key={d.id}
                onClick={() => setActive(i)}
              >
                Treino {d.label}
                <small>{d.exercises.length} exercícios</small>
              </button>
            ))}
          </div>
          <section className="card">
            <div className="step-title">
              <span>02</span>
              <h2>Grupos musculares</h2>
            </div>
            <div className="chips">
              {muscleGroups.map((g) => (
                <button
                  type="button"
                  key={g}
                  aria-pressed={day.muscleGroups.includes(g)}
                  className={day.muscleGroups.includes(g) ? "selected" : ""}
                  onClick={() =>
                    changeDay({
                      muscleGroups: day.muscleGroups.includes(g)
                        ? day.muscleGroups.filter((x) => x !== g)
                        : [...day.muscleGroups, g],
                    })
                  }
                >
                  {g}
                </button>
              ))}
            </div>
          </section>
          <section className="card">
            <div className="step-title">
              <span>03</span>
              <h2>Exercícios do dia {day.label}</h2>
            </div>
            <p>Arraste para reordenar ou use as setas.</p>
            {day.exercises.map((ex, index) => (
              <div
                className="editor-exercise"
                key={ex.id}
                draggable
                onDragStart={() => setDrag(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag !== null) move(drag, index);
                  setDrag(null);
                }}
              >
                <div className="row between">
                  <div className="row">
                    <GripVertical size={18} />
                    <b>
                      {index + 1}.{" "}
                      {data.exercises.find((e) => e.id === ex.exerciseId)?.name}
                    </b>
                  </div>
                  <div className="row">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Mover para cima"
                      disabled={index === 0}
                      onClick={() => move(index, index - 1)}
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Mover para baixo"
                      disabled={index === day.exercises.length - 1}
                      onClick={() => move(index, index + 1)}
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Remover exercício"
                      onClick={() => {
                        setUndo(structuredClone(plan));
                        changeDay({
                          exercises: day.exercises.filter(
                            (_, i) => i !== index,
                          ),
                        });
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="exercise-fields">
                  <Field label="Séries">
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={ex.sets}
                      onChange={(e) =>
                        changeExercise(index, { sets: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label="Repetições">
                    <input
                      required
                      value={ex.reps}
                      onChange={(e) =>
                        changeExercise(index, { reps: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Descanso (s)">
                    <input
                      type="number"
                      min="0"
                      max="600"
                      value={ex.restSeconds ?? ""}
                      onChange={(e) =>
                        changeExercise(index, {
                          restSeconds: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                    />
                  </Field>
                  <Field label="Carga (kg)">
                    <input
                      type="number"
                      min="0"
                      max="1000"
                      step="0.5"
                      value={ex.suggestedLoad ?? ""}
                      onChange={(e) =>
                        changeExercise(index, {
                          suggestedLoad: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                    />
                  </Field>
                </div>
                <Field label="Observações">
                  <input
                    value={ex.notes ?? ""}
                    onChange={(e) =>
                      changeExercise(index, { notes: e.target.value })
                    }
                  />
                </Field>
              </div>
            ))}
            <Field label="Adicionar da biblioteca">
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value)
                    changeDay({
                      exercises: [
                        ...day.exercises,
                        {
                          id: crypto.randomUUID(),
                          exerciseId: e.target.value,
                          sets: 3,
                          reps: "10–12",
                          restSeconds: 60,
                        },
                      ],
                    });
                }}
              >
                <option value="">+ Escolha um exercício</option>
                {data.exercises
                  .filter(
                    (e) =>
                      !day.muscleGroups.length ||
                      day.muscleGroups.includes(e.muscleGroup),
                  )
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Link to="/personal/biblioteca">Criar exercício na biblioteca</Link>
          </section>
          <section className="card">
            <div className="step-title">
              <span>04</span>
              <h2>Cardio</h2>
            </div>
            <label className="check-field">
              <input
                type="checkbox"
                checked={!!day.cardio}
                onChange={(e) =>
                  changeDay({
                    cardio: e.target.checked
                      ? { required: false, minutes: 20 }
                      : undefined,
                  })
                }
              />{" "}
              Incluir cardio neste dia
            </label>
            {day.cardio && (
              <div className="form-grid">
                <Field label="Orientação">
                  <select
                    value={day.cardio.required ? "required" : "optional"}
                    onChange={(e) =>
                      changeDay({
                        cardio: {
                          ...day.cardio!,
                          required: e.target.value === "required",
                        },
                      })
                    }
                  >
                    <option value="required">Obrigatório</option>
                    <option value="optional">Opcional</option>
                  </select>
                </Field>
                <Field label="Minutos">
                  <input
                    type="number"
                    min="1"
                    max="600"
                    required
                    value={day.cardio.minutes ?? 20}
                    onChange={(e) =>
                      changeDay({
                        cardio: {
                          ...day.cardio!,
                          minutes: Number(e.target.value),
                        },
                      })
                    }
                  />
                </Field>
                <Field label="Observações do cardio">
                  <input
                    value={day.cardio.notes ?? ""}
                    onChange={(e) =>
                      changeDay({
                        cardio: { ...day.cardio!, notes: e.target.value },
                      })
                    }
                  />
                </Field>
              </div>
            )}
          </section>
          <div className="save-bar">
            <span>As alterações serão aplicadas ao salvar.</span>
            <button className="primary" disabled={busy}>
              <Save size={18} />
              {busy ? "Salvando…" : "Salvar treino"}
            </button>
          </div>
        </fieldset>
      </form>
    </>
  );
}
