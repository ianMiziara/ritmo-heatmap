import { useCallback, useRef, useState, type SetStateAction } from "react";
import { drafts } from "../data/drafts";
/** Write on each user action, before navigation; no debounce or unload race. */
export function useDraft<T>(scope: string, initial: () => T) {
  const [loaded] = useState(() => {
    try {
      const stored = drafts.read<T>(scope);
      return {
        value: stored ?? initial(),
        restored: stored !== null,
        error: "",
      };
    } catch {
      return {
        value: initial(),
        restored: false,
        error:
          "Não foi possível recuperar o rascunho. Os registros publicados não foram alterados.",
      };
    }
  });
  const [value, render] = useState<T>(loaded.value);
  const current = useRef(value);
  const [error, setError] = useState(loaded.error);
  const [saved, setSaved] = useState(loaded.restored);
  const setValue = useCallback(
    (update: SetStateAction<T>) => {
      const next =
        typeof update === "function"
          ? (update as (v: T) => T)(current.current)
          : update;
      current.current = next;
      render(next);
      try {
        drafts.write(scope, next);
        setSaved(true);
        setError("");
      } catch {
        setSaved(false);
        setError(
          "Não foi possível salvar o rascunho. Mantenha esta tela aberta e libere espaço no navegador.",
        );
      }
    },
    [scope],
  );
  const clear = useCallback(() => {
    try {
      drafts.remove(scope);
      setSaved(false);
      return true;
    } catch {
      setError("O registro foi salvo, mas não foi possível limpar o rascunho.");
      return false;
    }
  }, [scope]);
  return { value, setValue, clear, error, saved, restored: loaded.restored };
}
