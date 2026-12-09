import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Database, User } from "../domain/models";
import { repositories as repo } from "../data/local";
interface State {
  user: User | null;
  data: Database;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  notify: (message: string) => void;
  perform: (action: () => Promise<void>, message?: string) => Promise<boolean>;
}
const Context = createContext<State>(null!);
export function Provider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Database>({
    users: [],
    exercises: [],
    plans: [],
    logs: [],
    checkins: [],
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [startupError, setStartupError] = useState("");
  async function refresh() {
    const [users, exercises, plans, logs, checkins] = await Promise.all([
      repo.users.list(),
      repo.exercises.list(),
      repo.workouts.list(),
      repo.logs.list(),
      repo.checkins.list(),
    ]);
    setData({ users, exercises, plans, logs, checkins });
  }
  async function initialize() {
    setLoading(true);
    setStartupError("");
    try {
      await Promise.all([refresh(), repo.auth.session().then(setUser)]);
    } catch (error) {
      setStartupError(
        error instanceof Error
          ? error.message
          : "Não foi possível acessar os dados deste navegador.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void initialize();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 4500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const value: State = {
    user,
    data,
    loading,
    refresh,
    notify: setToast,
    async login(e, p) {
      setUser(await repo.auth.login(e, p));
      await refresh();
    },
    async logout() {
      await repo.auth.logout();
      setUser(null);
    },
    async perform(action, message = "Salvo neste dispositivo.") {
      try {
        await action();
        try {
          await refresh();
        } catch {
          setToast(
            "Registro salvo, mas a tela não pôde ser atualizada. Recarregue para consultar.",
          );
          return true;
        }
        setToast(message);
        return true;
      } catch (e) {
        setToast(
          e instanceof Error
            ? e.message
            : "Não foi possível salvar. Verifique o espaço disponível.",
        );
        return false;
      }
    },
  };
  return (
    <Context.Provider value={value}>
      {startupError ? (
        <main
          className="card"
          style={{ maxWidth: 560, margin: "10vh auto", padding: 24 }}
          role="alert"
        >
          <h1>Não foi possível abrir seus dados</h1>
          <p>{startupError}</p>
          <p>
            Seus registros foram mantidos. Tente novamente sem apagar o
            armazenamento.
          </p>
          <button className="primary" onClick={() => void initialize()}>
            Tentar novamente
          </button>
        </main>
      ) : (
        children
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button aria-label="Fechar aviso" onClick={() => setToast("")}>
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
export const useApp = () => useContext(Context);
