import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Activity,
  Home,
  Users,
  Dumbbell,
  BarChart3,
  CalendarDays,
  Camera,
  LogOut,
  Moon,
  Sun,
  Download,
} from "lucide-react";
import { initials } from "../components/ui";
import { useApp } from "./context";
import { preferences } from "../data/local";
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
export function Layout() {
  const { user, logout } = useApp();
  const training = useLocation().pathname.startsWith("/aluno/treino/");
  const [theme, setTheme] = useState(preferences.theme);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const listener = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const status = () => setOnline(navigator.onLine);
    window.addEventListener("beforeinstallprompt", listener);
    window.addEventListener("online", status);
    window.addEventListener("offline", status);
    return () => {
      window.removeEventListener("beforeinstallprompt", listener);
      window.removeEventListener("online", status);
      window.removeEventListener("offline", status);
    };
  }, []);
  const links =
    user?.role === "personal"
      ? ([
          ["/personal", "Visão geral", Home],
          ["/personal/alunos", "Alunos", Users],
          ["/personal/biblioteca", "Biblioteca", Dumbbell],
          ["/personal/relatorios", "Relatórios", BarChart3],
        ] as const)
      : ([
          ["/aluno", "Hoje", Home],
          ["/aluno/historico", "Histórico", CalendarDays],
          ["/aluno/progresso", "Progresso", Camera],
          ["/aluno/relatorio", "Relatório", BarChart3],
        ] as const);
  return (
    <div className={`shell ${training ? "training" : ""}`}>
      <aside className="sidebar">
        <Link className="brand" to={`/${user!.role}`}>
          <Activity />
          <b>ritmo</b>
        </Link>
        <nav aria-label="Principal">
          {links.map(([path, label, Icon]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/aluno" || path === "/personal"}
            >
              <Icon size={21} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main-wrap">
        <div className="topbar">
          <Link className="brand" to={`/${user!.role}`}>
            <Activity />
            <b>ritmo</b>
          </Link>
          <div className="row">
            {!online && <span className="online">Sem internet</span>}
            <div className="identity">
              <div className="avatar">{initials(user!.name)}</div>
              <span>{user!.name}</span>
            </div>
            <button
              className="icon-button"
              aria-label={
                theme === "dark" ? "Usar tema claro" : "Usar tema escuro"
              }
              onClick={() => {
                const next = theme === "dark" ? "light" : "dark";
                document.documentElement.dataset.theme = next;
                preferences.setTheme(next);
                setTheme(next);
              }}
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              className="icon-button"
              aria-label="Sair da conta"
              onClick={() => void logout()}
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
        <main>
          <Outlet />
          {install && !training && (
            <button
              className="install"
              onClick={async () => {
                await install.prompt();
                await install.userChoice;
                setInstall(null);
              }}
            >
              <Download size={18} /> Instalar o Ritmo neste aparelho
            </button>
          )}
        </main>
      </div>
    </div>
  );
}
