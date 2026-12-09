import { it, expect, vi } from "vitest";
import { saveCheckinWithPhotos } from "./saveCheckin";
import type {
  PhotoRepository,
  CheckinRepository,
} from "../domain/repositories";
const checkin = {
  id: "c",
  studentId: "s",
  month: "2026-11",
  photos: { front: "old" },
};
const file = {} as File;
function mocks() {
  const photos: PhotoRepository = {
    upload: vi.fn().mockResolvedValue("new"),
    resolve: vi.fn(),
    remove: vi.fn().mockResolvedValue(undefined),
  };
  const checkins: CheckinRepository = {
    list: vi.fn(),
    save: vi.fn().mockResolvedValue(undefined),
  };
  return { photos, checkins };
}
it("não apaga foto nova se a limpeza da antiga falhar", async () => {
  const { photos, checkins } = mocks();
  vi.mocked(photos.remove).mockRejectedValue(new Error("cleanup"));
  await expect(
    saveCheckinWithPhotos(checkin, { front: file }, checkin, photos, checkins),
  ).resolves.toBeUndefined();
  expect(checkins.save).toHaveBeenCalledWith({
    ...checkin,
    photos: { front: "new" },
  });
  expect(photos.remove).toHaveBeenCalledExactlyOnceWith("old");
});
it("reverte somente upload novo quando salvar o registro falha", async () => {
  const { photos, checkins } = mocks();
  vi.mocked(checkins.save).mockRejectedValue(new Error("quota"));
  await expect(
    saveCheckinWithPhotos(checkin, { front: file }, checkin, photos, checkins),
  ).rejects.toThrow("quota");
  expect(photos.remove).toHaveBeenCalledExactlyOnceWith("new");
});
it("preserva a foto existente ao editar apenas peso e nota", async () => {
  const { photos, checkins } = mocks();
  await saveCheckinWithPhotos(
    { ...checkin, weight: 80, note: "" },
    {},
    checkin,
    photos,
    checkins,
  );
  expect(photos.upload).not.toHaveBeenCalled();
  expect(photos.remove).not.toHaveBeenCalled();
  expect(checkins.save).toHaveBeenCalledWith({
    ...checkin,
    weight: 80,
    note: "",
  });
});
