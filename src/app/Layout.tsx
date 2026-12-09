import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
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
import { useApp } from "./context";
import { preferences } from "../data/local";
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
export function Layout() {
  const { user, logout } = useApp();
  const [theme, setTheme] = useState(preferences.theme);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    preferences.setTheme(theme);
  }, [theme]);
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
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="/">
          <Activity />
          <b>
            ritmo<span>®</span>
          </b>
        </a>
        <div className="workspace-label">
          {user?.role === "personal" ? "ESPAÇO DO PERSONAL" : "SEU ESPAÇO"}
        </div>
        <nav>
          {links.map(([path, label, Icon]) => (
            <NavLink key={path} to={path} end>
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-note">
            <i /> Fase 1 · Dados locais
            <small>
              Um passo de cada vez.
              <br />
              Evolução todos os dias.
            </small>
          </div>
          <button className="ghost" onClick={() => void logout()}>
            <LogOut size={18} /> Sair da conta
          </button>
        </div>
      </aside>
      <div className="main-wrap">
        <div className="topbar">
          <span className="top-caption">CONSISTÊNCIA TRANSFORMA.</span>
          <div className="row">
            <span className="online">
              <i />
              {online ? "Modo local" : "Offline"}
            </span>
            <button
              className="icon-button"
              aria-label="Alternar tema"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <div className="avatar">
              {user?.name
                .split(" ")
                .map((v) => v[0])
                .slice(0, 2)
                .join("")}
            </div>
            <button
              className="icon-button"
              aria-label="Sair da conta"
              onClick={() => void logout()}
            >
              <LogOut size={18} />
            </button>
            <div className="identity">
              <b>{user?.name}</b>
              <small>
                {user?.role === "personal" ? "Personal trainer" : "Aluno"}
              </small>
            </div>
          </div>
        </div>
        <main>
          <Outlet />
          {install && (
            <button
              className="install"
              onClick={async () => {
                await install.prompt();
                await install.userChoice;
                setInstall(null);
              }}
            >
              <Download size={18} /> Instalar Ritmo no dispositivo
            </button>
          )}
        </main>
        <footer>
          RITMO <span>Feito para acompanhar a sua evolução.</span>
        </footer>
      </div>
    </div>
  );
}
