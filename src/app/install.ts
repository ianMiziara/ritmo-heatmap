import { useSyncExternalStore } from "react";
interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
// O navegador avisa uma vez só, antes de a pessoa chegar ao Perfil.
let event: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (next: InstallEvent | null) => {
  event = next;
  listeners.forEach((l) => l());
};
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  set(e as InstallEvent);
});
export function useInstall() {
  const available = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => event,
  );
  return (
    available &&
    (async () => {
      await available.prompt();
      await available.userChoice;
      set(null);
    })
  );
}
