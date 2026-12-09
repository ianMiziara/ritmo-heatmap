import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Activity } from "lucide-react";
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
      <section className="login-story">
        <div className="brand">
          <Activity />
          <b>ritmo®</b>
        </div>
        <div>
          <div className="eyebrow">TREINO. CONSTÂNCIA. EVOLUÇÃO.</div>
          <h1>
            O seu próximo
            <br />
            passo começa
            <br />
            <em>aqui.</em>
          </h1>
          <p>
            Seu treino na palma da mão.
            <br />
            Seu personal com você em cada conquista.
          </p>
        </div>
        <span>MENOS DISTRAÇÃO. MAIS MOVIMENTO.</span>
      </section>
      <section className="login-form">
        <div className="eyebrow">BEM-VINDO AO RITMO</div>
        <h2>Vamos treinar?</h2>
        <p>Acesse seu espaço e continue de onde parou.</p>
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
            {busy ? "Entrando…" : "Entrar no meu espaço"}
          </button>
        </form>
        <div className="demo">
          <b>Experimente o MVP</b>
          <p>Contas demonstrativas · senha: treino123</p>
          <div className="row">
            <button onClick={() => setEmail("ian@ritmo.app")}>Sou aluno</button>
            <button onClick={() => setEmail("personal@ritmo.app")}>
              Sou personal
            </button>
          </div>
          <small>Os dados ficam apenas neste navegador.</small>
        </div>
      </section>
    </div>
  );
}
