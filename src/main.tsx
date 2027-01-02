import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import { PwaUpdate } from "./components/PwaUpdate";
import { ScrollToTop } from "./components/ScrollToTop";
import { Provider, useApp } from "./app/context";
import { Layout } from "./app/Layout";
import { Profile } from "./features/Profile";
import { Login } from "./features/Login";
import { Today, Execution } from "./features/student";
import { History } from "./features/History";
import { Dashboard, StudentDetail, Library } from "./features/personal";
import { Editor } from "./features/Editor";
const ReportsPage = React.lazy(() =>
  import("./features/Reports").then((module) => ({ default: module.Reports })),
);
function Reports() {
  return (
    <React.Suspense
      fallback={<div className="skeleton">Carregando relatório…</div>}
    >
      <ReportsPage />
    </React.Suspense>
  );
}
import { Progress } from "./features/Progress";
import "@fontsource-variable/inter/index.css";
import "@fontsource/barlow-condensed/700.css";
import "./app/install";
import "./styles.css";
import { preferences } from "./data/local";
function Guard({ role }: { role: "personal" | "aluno" }) {
  const { user, loading } = useApp();
  if (loading) return <div className="skeleton">Carregando…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return user.role === role ? (
    <Outlet />
  ) : (
    <Navigate to={`/${user.role}`} replace />
  );
}
function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <PwaUpdate />
      <Provider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Guard role="aluno" />}>
            <Route path="/aluno" element={<Layout />}>
              <Route index element={<Today />} />
              <Route path="treino/:dayId" element={<Execution />} />
              <Route path="historico" element={<History />} />
              <Route path="progresso" element={<Progress />} />
              <Route path="relatorio" element={<Reports />} />
              <Route path="perfil" element={<Profile />} />
            </Route>
          </Route>
          <Route element={<Guard role="personal" />}>
            <Route path="/personal" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route
                path="alunos"
                element={<Navigate to="/personal" replace />}
              />
              <Route path="alunos/:studentId" element={<StudentDetail />} />
              <Route path="alunos/:studentId/treino" element={<Editor />} />
              <Route
                path="alunos/:studentId/progresso"
                element={<Progress />}
              />
              <Route path="biblioteca" element={<Library />} />
              <Route path="relatorios" element={<Reports />} />
              <Route path="perfil" element={<Profile />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Provider>
    </BrowserRouter>
  );
}
document.documentElement.dataset.theme = preferences.theme();
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
