import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Download, LogOut, Moon, Sun, X } from "lucide-react";
import { useApp } from "./context";
import { preferences } from "../data/local";
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
const studentLinks = [
  ["/aluno", "Hoje", "yellow"],
  ["/aluno/historico", "Histórico", "black"],
  ["/aluno/progresso", "Fotos", "green"],
  ["/aluno/relatorio", "Evolução", "red"],
] as const;
const trainerLinks = [
  ["/personal", "Alunos", "yellow"],
  ["/personal/biblioteca", "Exercícios", "blue"],
  ["/personal/relatorios", "Evolução", "red"],
] as const;
export function Layout() {
  const { user, logout } = useApp();
  const { pathname } = useLocation();
  const [theme, setTheme] = useState(preferences.theme);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const menu = useRef<HTMLDialogElement>(null);
  const links = user!.role === "personal" ? trainerLinks : studentLinks;
  const home = `/${user!.role}`;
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
  useEffect(() => menu.current?.close(), [pathname]);
  return (
    <div
      className={`shell ${pathname.startsWith("/aluno/treino/") ? "training" : ""}`}
    >
      <div className="topbar">
        <Link className="brand" to={home}>
          ritmo
        </Link>
        {!online && <span className="online">Sem internet</span>}
        <nav aria-label="Atalhos">
          {links.map(([path, label]) => (
            <NavLink key={path} to={path} end={path === home}>
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          className="menu-button"
          aria-haspopup="dialog"
          onClick={() => menu.current?.showModal()}
        >
          <span>Menu</span>
          <i className="dots" aria-hidden="true" />
        </button>
      </div>
      <main>
        <Outlet />
      </main>
      <dialog ref={menu} className="menu" aria-label="Menu">
        <div className="menu-head">
          <span>{user!.name}</span>
          <button
            className="icon-button"
            aria-label="Fechar menu"
            onClick={() => menu.current?.close()}
          >
            <X size={30} strokeWidth={3} />
          </button>
        </div>
        <nav aria-label="Principal">
          {links.map(([path, label, color]) => (
            <NavLink
              key={path}
              to={path}
              end={path === home}
              className={`f-${color}`}
              onClick={() => menu.current?.close()}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="menu-foot">
          <button
            onClick={() => {
              const next = theme === "dark" ? "light" : "dark";
              document.documentElement.dataset.theme = next;
              preferences.setTheme(next);
              setTheme(next);
            }}
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            {theme === "dark" ? "Tema claro" : "Tema escuro"}
          </button>
          {install && (
            <button
              onClick={async () => {
                await install.prompt();
                await install.userChoice;
                setInstall(null);
              }}
            >
              <Download size={20} /> Instalar
            </button>
          )}
          <button onClick={() => void logout()}>
            <LogOut size={20} /> Sair
          </button>
        </div>
      </dialog>
    </div>
  );
}
