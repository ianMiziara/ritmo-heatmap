import { openDB } from "idb";
import type { Database, User } from "../domain/models";
import type {
  AuthRepository,
  WorkoutRepository,
  LogRepository,
  PhotoRepository,
  CheckinRepository,
  ExerciseRepository,
  UserRepository,
} from "../domain/repositories";
import { createSeed } from "./seed";
import { latestFirst } from "../domain/metrics";
import { validatePlan, safeVideoUrl } from "../domain/validation";
const KEY = "ritmo.database.v1";
function read(): Database {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (
        !["users", "plans", "logs", "exercises", "checkins"].every((key) =>
          Array.isArray(parsed[key]),
        )
      )
        throw new Error();
      // Update the original demo profile without replacing existing user data.
      const demoPersonal = (parsed as Database).users.find(
        (user) =>
          user.id === "personal" &&
          user.role === "personal" &&
          user.email === "personal@ritmo.app" &&
          user.name === "Rafael Costa",
      );
      if (demoPersonal) {
        demoPersonal.name = "Lucas Guarilha";
        try {
          localStorage.setItem(KEY, JSON.stringify(parsed));
        } catch {
          /* Cosmetic migration retries on next write. */
        }
      }
      return parsed;
    } catch {
      throw new Error(
        "Não foi possível ler os dados deste navegador. Nenhum registro foi apagado. Preserve o armazenamento antes de tentar recuperá-lo.",
      );
    }
  }
  const db = createSeed();
  localStorage.setItem(KEY, JSON.stringify(db));
  return db;
}
function write(db: Database) {
  localStorage.setItem(KEY, JSON.stringify(db));
}
function upsert<K extends keyof Database>(key: K, item: Database[K][number]) {
  const db = read();
  const list = db[key] as { id: string }[];
  const i = list.findIndex((v) => v.id === item.id);
  if (i < 0) list.push(item);
  else list[i] = item;
  write(db);
}
const auth: AuthRepository = {
  async session() {
    return (
      read().users.find(
        (u) => u.id === localStorage.getItem("ritmo.session"),
      ) ?? null
    );
  },
  async login(email, password) {
    const user = read().users.find(
      (u) => u.email.trim().toLowerCase() === email.trim().toLowerCase(),
    );
    if (!user || password !== "treino123")
      throw new Error("E-mail ou senha incorretos.");
    localStorage.setItem("ritmo.session", user.id);
    return user;
  },
  async logout() {
    localStorage.removeItem("ritmo.session");
  },
};
const users: UserRepository = {
  async list() {
    return read().users;
  },
  async save(u: User) {
    u = { ...u, name: u.name.trim(), email: u.email.trim().toLowerCase() };
    if (!u.name || !u.email) throw new Error("Preencha nome e e-mail.");
    if (
      u.weeklyGoal !== undefined &&
      (!Number.isInteger(u.weeklyGoal) || u.weeklyGoal < 1 || u.weeklyGoal > 7)
    )
      throw new Error("A meta deve ser de 1 a 7 treinos por semana.");
    if (
      u.inactivityDays !== undefined &&
      (!Number.isInteger(u.inactivityDays) ||
        u.inactivityDays < 1 ||
        u.inactivityDays > 30)
    )
      throw new Error("O alerta deve ser de 1 a 30 dias.");
    if (
      read().users.some(
        (x) => x.id !== u.id && x.email.trim().toLowerCase() === u.email,
      )
    )
      throw new Error("Este e-mail já está cadastrado.");
    upsert("users", u);
  },
};
const workouts: WorkoutRepository = {
  async list(id) {
    return read().plans.filter((p) => !id || p.studentId === id);
  },
  async save(p) {
    const error = validatePlan(p);
    if (error) throw new Error(error);
    const db = read();
    if (p.active)
      db.plans.forEach((v) => {
        if (v.studentId === p.studentId) v.active = false;
      });
    const i = db.plans.findIndex((v) => v.id === p.id);
    if (i < 0) db.plans.push(p);
    else db.plans[i] = p;
    write(db);
  },
};
const exercises: ExerciseRepository = {
  async list() {
    return read().exercises;
  },
  async save(e) {
    if (!e.name.trim()) throw new Error("Dê um nome ao exercício.");
    if (e.videoUrl && !safeVideoUrl(e.videoUrl))
      throw new Error("Use um endereço de vídeo HTTP ou HTTPS válido.");
    upsert("exercises", e);
  },
};
const logs: LogRepository = {
  async list(id) {
    return read()
      .logs.filter((l) => !id || l.studentId === id)
      .sort(latestFirst);
  },
  async save(l) {
    upsert("logs", l);
  },
};
const checkins: CheckinRepository = {
  async list(id) {
    return read()
      .checkins.filter((c) => !id || c.studentId === id)
      .sort((a, b) => b.month.localeCompare(a.month));
  },
  async save(c) {
    const previous = read().checkins.find(
      (v) => v.studentId === c.studentId && v.month === c.month,
    );
    upsert("checkins", { ...c, id: previous?.id ?? c.id });
  },
};
const photoDb = () =>
  openDB("ritmo.photos", 1, {
    upgrade(db) {
      db.createObjectStore("photos");
    },
  });
const photos: PhotoRepository = {
  async upload(file) {
    if (!file.type.startsWith("image/"))
      throw new Error("Selecione uma imagem.");
    if (file.size > 25 * 1024 * 1024)
      throw new Error("Escolha uma foto menor que 25 MB.");
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b
            ? resolve(b)
            : reject(new Error("Não foi possível comprimir a foto.")),
        "image/jpeg",
        0.8,
      ),
    );
    const id = `local-photo:${crypto.randomUUID()}`;
    await (await photoDb()).put("photos", blob, id);
    return id;
  },
  async resolve(id) {
    if (!id.startsWith("local-photo:")) return id;
    const blob = await (await photoDb()).get("photos", id);
    if (!blob) throw new Error("Foto não encontrada neste dispositivo.");
    return URL.createObjectURL(blob);
  },
  async remove(id) {
    await (await photoDb()).delete("photos", id);
  },
};
export const repositories = {
  auth,
  users,
  workouts,
  exercises,
  logs,
  checkins,
  photos,
};
const barbellKey = (exerciseId: string) => `ritmo.barbell.${exerciseId}`;
export const preferences = {
  /** Se a carga do exercício conta a barra; sem escolha, devolve null. */
  barbell: (exerciseId: string) => {
    const saved = localStorage.getItem(barbellKey(exerciseId));
    return saved === null ? null : saved === "1";
  },
  setBarbell(exerciseId: string, on: boolean) {
    try {
      localStorage.setItem(barbellKey(exerciseId), on ? "1" : "0");
    } catch {
      /* Preferência visual: sem espaço, vale só nesta tela. */
    }
  },
  /** Sem escolha salva, acompanha o tema do aparelho. */
  theme: () =>
    localStorage.getItem("ritmo.theme") ??
    (window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"),
  setTheme: (v: string) => localStorage.setItem("ritmo.theme", v),
};
