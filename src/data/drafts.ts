/** Small synchronous drafts are separate from published domain records. */
export interface DraftRepository {
  read<T>(scope: string): T | null;
  write<T>(scope: string, value: T): void;
  remove(scope: string): void;
}
export const drafts: DraftRepository = {
  read<T>(scope: string): T | null {
    const value = localStorage.getItem(`ritmo.draft.v1:${scope}`);
    if (!value) return null;
    return JSON.parse(value).value as T;
  },
  write(scope, value) {
    localStorage.setItem(
      `ritmo.draft.v1:${scope}`,
      JSON.stringify({ value, savedAt: new Date().toISOString() }),
    );
  },
  remove(scope) {
    localStorage.removeItem(`ritmo.draft.v1:${scope}`);
  },
};
