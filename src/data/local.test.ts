import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { repositories as repo } from "./local";
import { drafts } from "./drafts";
beforeEach(() => {
  const map = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());
it("preserva versões antigas e mantém só um plano ativo por aluno", async () => {
  const old = (await repo.workouts.list())[0];
  await repo.workouts.save({ ...old, id: "version-2" });
  const plans = await repo.workouts.list(old.studentId);
  expect(plans.filter((p) => p.active)).toHaveLength(1);
  expect(plans.find((p) => p.id === old.id)?.active).toBe(false);
  expect(
    (await repo.logs.list(old.studentId)).some((l) => l.planId === old.id),
  ).toBe(true);
});
it("repetir um salvamento de execução não duplica o registro", async () => {
  const log = (await repo.logs.list())[0];
  const before = (await repo.logs.list()).length;
  await repo.logs.save(log);
  await repo.logs.save(log);
  expect((await repo.logs.list()).length).toBe(before);
});
it("rascunhos são isolados por usuário e versão, sem publicar treinos", async () => {
  const before = await repo.workouts.list();
  drafts.write("editor:u1:v1", { name: "A" });
  drafts.write("editor:u2:v1", { name: "B" });
  expect(drafts.read("editor:u1:v1")).toEqual({ name: "A" });
  expect(drafts.read("editor:u1:v2")).toBeNull();
  drafts.remove("editor:u1:v1");
  expect(drafts.read("editor:u2:v1")).toEqual({ name: "B" });
  expect(await repo.workouts.list()).toEqual(before);
});
it("metas inválidas não sobrescrevem o aluno", async () => {
  const user = (await repo.users.list())[1];
  await expect(repo.users.save({ ...user, weeklyGoal: 0 })).rejects.toThrow(
    "1 a 7",
  );
  expect(
    (await repo.users.list()).find((u) => u.id === user.id)?.weeklyGoal,
  ).toBeUndefined();
});
it("dados corrompidos não são apagados nem substituídos pelo seed", async () => {
  localStorage.setItem("ritmo.database.v1", "quebrado");
  await expect(repo.users.list()).rejects.toThrow(
    "Nenhum registro foi apagado",
  );
  expect(localStorage.getItem("ritmo.database.v1")).toBe("quebrado");
});

it("normaliza nome e e-mail antes de autenticar", async () => {
  const user = (await repo.users.list())[1];
  await repo.users.save({
    ...user,
    name: "  Aluno Teste  ",
    email: "  TESTE@EXEMPLO.COM  ",
  });
  const saved = await repo.auth.login(" teste@exemplo.com ", "treino123");
  expect(saved.name).toBe("Aluno Teste");
  expect(saved.email).toBe("teste@exemplo.com");
});
it("espaços e maiúsculas não permitem duplicar e-mail", async () => {
  const users = await repo.users.list();
  await expect(
    repo.users.save({
      ...users[1],
      email: "  " + users[0].email.toUpperCase() + "  ",
    }),
  ).rejects.toThrow("já está cadastrado");
  expect((await repo.users.list())[1].email).toBe(users[1].email);
});
it("migração do personal permite leitura mesmo sem espaço para gravar", async () => {
  await repo.users.list();
  const raw = localStorage.getItem("ritmo.database.v1")!;
  localStorage.setItem(
    "ritmo.database.v1",
    raw.replace("Lucas Guarilha", "Rafael Costa"),
  );
  vi.spyOn(localStorage, "setItem").mockImplementation(() => {
    throw new Error("QuotaExceededError");
  });
  expect((await repo.users.list())[0].name).toBe("Lucas Guarilha");
});
