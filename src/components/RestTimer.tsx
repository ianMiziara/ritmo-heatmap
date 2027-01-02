import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { remainingSeconds } from "../domain/validation";
import { signalRestEnd } from "./restSignal";
/** Durante o descanso, ocupa o lugar do botão da série; depois o devolve. */
export function RestTimer({
  until,
  onChange,
  children,
}: {
  until: number;
  onChange: (deadline: number) => void;
  children: ReactNode;
}) {
  const [now, setNow] = useState(Date.now());
  const length = useRef({ until: 0, seconds: 1 });
  if (length.current.until !== until)
    length.current = { until, seconds: Math.max(1, remainingSeconds(until)) };
  useEffect(() => {
    setNow(Date.now());
    if (until <= Date.now()) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) {
        clearInterval(timer);
        signalRestEnd();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [until]);
  const seconds = remainingSeconds(until, now);
  if (!seconds) return children;
  return (
    <aside className="rest-timer" aria-label="Cronômetro de descanso">
      <i
        className="rest-disc"
        style={{
          background: `conic-gradient(#ffc51f ${(seconds / length.current.seconds) * 360}deg, #ffffff30 0)`,
        }}
      />
      <strong role="timer" aria-label={`${seconds} segundos restantes`}>
        {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
      </strong>
      <button type="button" onClick={() => onChange(until + 30000)}>
        +30 s
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label="Pular descanso"
        onClick={() => onChange(0)}
      >
        <X size={26} strokeWidth={3} />
      </button>
    </aside>
  );
}
