import { useEffect, useState } from "react";
import { Timer, X } from "lucide-react";
import { remainingSeconds } from "../domain/validation";
export function RestTimer({
  until,
  onChange,
}: {
  until: number;
  onChange: (deadline: number) => void;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!until) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [until]);
  if (!until) return null;
  const seconds = remainingSeconds(until, now);
  return (
    <aside className="rest-timer" aria-label="Cronômetro de descanso">
      <Timer size={23} />
      <div>
        <small>{seconds ? "Tempo de descanso" : "Descanso concluído"}</small>
        <strong role="timer" aria-label={`${seconds} segundos restantes`}>
          {Math.floor(seconds / 60)
            .toString()
            .padStart(2, "0")}
          :{(seconds % 60).toString().padStart(2, "0")}
        </strong>
        {!seconds && <span role="status">Pronto para a próxima série.</span>}
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.max(until, Date.now()) + 30000)}
      >
        +30s
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label="Fechar cronômetro"
        onClick={() => onChange(0)}
      >
        <X size={20} />
      </button>
    </aside>
  );
}
