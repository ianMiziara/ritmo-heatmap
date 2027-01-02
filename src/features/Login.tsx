import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Disc } from "../components/Plates";
import { useApp } from "../app/context";
import { Field } from "../components/ui";
export function Login() {
  const { user, login } = useApp();
  const [email, setEmail] = useState("ian@ritmo.app");
  const [password, setPassword] = useState("treino123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={`/${user.role}`} replace />;
  return (
    <div className="login">
      <section className="stage f-yellow login-story">
        <Disc color="red" className="today-disc" />
        <span className="login-brand">ritmo</span>
        <p>Cada treino feito coloca uma anilha na barra da semana.</p>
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
