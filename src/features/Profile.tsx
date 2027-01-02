import { useState } from "react";
import { Link } from "react-router-dom";
import { Camera, ChevronRight, Download, LogOut } from "lucide-react";
import { useApp } from "../app/context";
import { useInstall } from "../app/install";
import { Heading, initials } from "../components/ui";
import { preferences } from "../data/local";
import { weeklyGoal } from "../domain/validation";
export function Profile() {
  const { user, data, logout } = useApp();
  const install = useInstall();
  const [theme, setTheme] = useState(preferences.theme);
  const account = data.users.find((u) => u.id === user!.id);
  return (
    <>
      <Heading title="Perfil" />
      <section className="card profile">
        <span className="tile">{initials(user!.name)}</span>
        <div>
          <b>{user!.name}</b>
          <p>{user!.email}</p>
          {user!.role === "aluno" && (
            <p>Meta de {weeklyGoal(account)} treinos por semana</p>
          )}
        </div>
      </section>
      {user!.role === "aluno" && (
        <Link className="card menu-row" to="/aluno/progresso">
          <Camera size={22} />
          <b>Fotos e peso</b>
          <ChevronRight size={22} />
        </Link>
      )}
      <section className="card">
        <div className="card-head">
          <h2>Aparência</h2>
          <div className="chips" role="group" aria-label="Tema">
            {[
              ["dark", "Noite"],
              ["light", "Claro"],
            ].map(([value, name]) => (
              <button
                key={value}
                aria-pressed={theme === value}
                onClick={() => {
                  document.documentElement.dataset.theme = value;
                  preferences.setTheme(value);
                  setTheme(value);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      </section>
      {install && (
        <button className="card menu-row" onClick={() => void install()}>
          <Download size={22} />
          <b>Instalar no aparelho</b>
        </button>
      )}
      <button className="card menu-row" onClick={() => void logout()}>
        <LogOut size={22} />
        <b>Sair da conta</b>
      </button>
    </>
  );
}
