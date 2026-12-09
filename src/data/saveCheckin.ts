import type { ProgressCheckin } from "../domain/models";
import type {
  PhotoRepository,
  CheckinRepository,
} from "../domain/repositories";
type Angle = keyof ProgressCheckin["photos"];
/** Only uncommitted uploads may be rolled back. Cleanup must never remove committed images. */
export async function saveCheckinWithPhotos(
  checkin: ProgressCheckin,
  files: Partial<Record<Angle, File>>,
  previous: ProgressCheckin | undefined,
  photos: PhotoRepository,
  checkins: CheckinRepository,
) {
  const uploaded: string[] = [];
  const next = { ...checkin, photos: { ...previous?.photos } };
  try {
    for (const key of Object.keys(files) as Angle[]) {
      const url = await photos.upload(files[key]!);
      uploaded.push(url);
      next.photos[key] = url;
    }
    await checkins.save(next);
  } catch (error) {
    await Promise.allSettled(uploaded.map((url) => photos.remove(url)));
    throw error;
  }
  // A failed cleanup leaves an orphan, rather than breaking the saved record.
  await Promise.allSettled(
    (Object.keys(files) as Angle[]).flatMap((key) =>
      previous?.photos[key] ? [photos.remove(previous.photos[key]!)] : [],
    ),
  );
}
