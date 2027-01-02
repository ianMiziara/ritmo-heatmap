import { useState } from "react";
import { Save } from "lucide-react";
import { useApp } from "../app/context";
import { Field } from "../components/ui";
import { repositories as repo } from "../data/local";
import { weeklyGoal, inactivityThreshold } from "../domain/validation";
import type { User } from "../domain/models";
export function StudentSettings({ student }: { student: User }) {
  const { perform } = useApp();
  const [goal, setGoal] = useState(weeklyGoal(student));
  const [days, setDays] = useState(inactivityThreshold(student));
  const [busy, setBusy] = useState(false);
  return (
    <section className="card">
      <div className="section-title">
        <h2>Metas e alerta</h2>
      </div>
      <p>
        A meta aparece na tela do aluno e nos relatórios. O alerta coloca o
        aluno em “Parados”, no alto da sua lista.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await perform(
            () =>
              repo.users.save({
                ...student,
                weeklyGoal: goal,
                inactivityDays: days,
              }),
            "Metas do aluno atualizadas.",
          );
          setBusy(false);
        }}
      >
        <div className="form-grid">
          <Field label="Treinos por semana">
            <input
              type="number"
              required
              min="1"
              max="7"
              step="1"
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
            />
          </Field>
          <Field label="Alertar após quantos dias sem treinar?">
            <input
              type="number"
              required
              min="1"
              max="30"
              step="1"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            />
          </Field>
        </div>
        <button className="primary" disabled={busy}>
          <Save size={18} />
          {busy ? "Salvando…" : "Salvar metas"}
        </button>
      </form>
    </section>
  );
}
