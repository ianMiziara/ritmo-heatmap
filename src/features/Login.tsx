import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Activity } from "lucide-react";
import { useApp } from "../app/context";
import { Field } from "../components/ui";
// Desenho fixo de 18 semanas: o começo irregular que vira constância.
const beat = Array.from({ length: 18 * 7 }, (_, i) => {
  const week = Math.floor(i / 7);
  const day = i % 7;
  const planned = day === 0 || day === 2 || day === 4;
  const extra = day === 5 && week > 10;
  const missed = (week * 5 + day * 3) % 11 > week * 0.6 + 1;
  if ((!planned && !extra) || missed) return "";
  return (week + day) % 5 === 0 ? "parcial" : "concluido";
});
export function Login() {
  const { user, login } = useApp();
  const [email, setEmail] = useState("ian@ritmo.app");
  const [password, setPassword] = useState("treino123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={`/${user.role}`} replace />;
  return (
    <div className="login">
      <section className="login-story">
        <div className="brand">
          <Activity />
          <b>ritmo</b>
        </div>
        <div className="login-beat" aria-hidden="true">
          {beat.map((level, i) => (
            <i key={i} className={`cell ${level}`} />
          ))}
        </div>
        <p>Cada quadrado é um dia de treino.</p>
      </section>
      <section className="login-form">
        <h1>Vamos treinar?</h1>
        <p>Entre para ver o treino de hoje.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await login(email, password);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="E-mail">
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Senha">
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="primary full" disabled={busy}>
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
        <div className="demo">
          <b>Contas de demonstração</b>
          <p>A senha é treino123.</p>
          <div className="row">
            <button type="button" onClick={() => setEmail("ian@ritmo.app")}>
              Sou aluno
            </button>
            <button
              type="button"
              onClick={() => setEmail("personal@ritmo.app")}
            >
              Sou personal
            </button>
          </div>
          <small>Os dados ficam apenas neste navegador.</small>
        </div>
      </section>
    </div>
  );
}
