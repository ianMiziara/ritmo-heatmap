import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { remainingSeconds } from "../domain/validation";
import { signalRestEnd } from "./restSignal";
export function RestTimer({
  until,
  onChange,
}: {
  until: number;
  onChange: (deadline: number) => void;
}) {
  const [now, setNow] = useState(Date.now());
  const length = useRef({ until: 0, seconds: 1 });
  if (length.current.until !== until)
    length.current = { until, seconds: Math.max(1, remainingSeconds(until)) };
  useEffect(() => {
    setNow(Date.now());
    if (!until) return;
    // Um descanso que já tinha acabado ao abrir a tela não avisa de novo.
    let pending = until > Date.now();
    const timer = setInterval(() => {
      setNow(Date.now());
      if (pending && Date.now() >= until) {
        pending = false;
        signalRestEnd();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [until]);
  if (!until) return null;
  const seconds = remainingSeconds(until, now);
  return (
    <aside
      className={`rest-timer ${seconds ? "" : "over"}`}
      aria-label="Cronômetro de descanso"
    >
      <i
        className="rest-fill"
        style={{ transform: `scaleX(${seconds / length.current.seconds})` }}
      />
      <strong role="timer" aria-label={`${seconds} segundos restantes`}>
        {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
      </strong>
      <span role="status">
        {seconds ? "Descanso" : "Hora da próxima série"}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.max(until, Date.now()) + 30000)}
      >
        +30 s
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
