import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  CalendarDays,
  ChartColumn,
  Dumbbell,
  House,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { useApp } from "./context";
const studentLinks = [
  ["/aluno", "Hoje", House],
  ["/aluno/historico", "Histórico", CalendarDays],
  ["/aluno/relatorio", "Evolução", TrendingUp],
  ["/aluno/perfil", "Perfil", User],
] as const;
const trainerLinks = [
  ["/personal", "Alunos", Users],
  ["/personal/biblioteca", "Exercícios", Dumbbell],
  ["/personal/relatorios", "Relatórios", ChartColumn],
  ["/personal/perfil", "Perfil", User],
] as const;
export function Layout() {
  const { user } = useApp();
  const { pathname } = useLocation();
  const [online, setOnline] = useState(navigator.onLine);
  const links = user!.role === "personal" ? trainerLinks : studentLinks;
  const home = `/${user!.role}`;
  useEffect(() => {
    const status = () => setOnline(navigator.onLine);
    window.addEventListener("online", status);
    window.addEventListener("offline", status);
    return () => {
      window.removeEventListener("online", status);
      window.removeEventListener("offline", status);
    };
  }, []);
  // A ficha do aluno faz parte de Alunos; as fotos, de Evolução.
  const inside = (path: string) =>
    (path === "/personal" && pathname.startsWith("/personal/alunos")) ||
    (path === "/aluno/relatorio" && pathname === "/aluno/progresso");
  return (
    <div
      className={`shell ${pathname.startsWith("/aluno/treino/") ? "training" : ""}`}
    >
      <nav className="tabs" aria-label="Principal">
        <Link className="brand" to={home}>
          Ritmo
        </Link>
        {links.map(([path, label, Icon]) => (
          <NavLink
            key={path}
            to={path}
            end={path === home}
            className={({ isActive }) =>
              isActive || inside(path) ? "active" : ""
            }
          >
            <Icon size={25} />
            {label}
          </NavLink>
        ))}
      </nav>
      <main>
        {!online && (
          <p className="offline" role="status">
            Sem internet. Tudo continua salvo neste aparelho.
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
