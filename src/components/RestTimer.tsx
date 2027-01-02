import { useEffect, useRef, useState } from "react";
import { remainingSeconds } from "../domain/validation";
import { signalRestEnd } from "./restSignal";
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;
export function RestTimer({
  until,
  onChange,
}: {
  until: number;
  onChange: (deadline: number) => void;
}) {
  const [now, setNow] = useState(Date.now());
  const total = useRef(1);
  useEffect(() => {
    setNow(Date.now());
    if (until <= Date.now()) {
      total.current = 1;
      return;
    }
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
  if (!seconds) return null;
  // O maior tempo visto é o tamanho da barra, mesmo depois de somar 15 s.
  total.current = Math.max(total.current, seconds);
  return (
    <aside className="rest-timer" aria-label="Cronômetro de descanso">
      <div className="rest-track">
        <i style={{ transform: `scaleX(${seconds / total.current})` }} />
      </div>
      <button
        type="button"
        aria-label="Tirar 15 segundos"
        onClick={() => onChange(Math.max(Date.now(), until - 15000))}
      >
        −15
      </button>
      <strong role="timer" aria-label={`${seconds} segundos de descanso`}>
        {clock(seconds)}
      </strong>
      <button
        type="button"
        aria-label="Somar 15 segundos"
        onClick={() => onChange(until + 15000)}
      >
        +15
      </button>
      <button type="button" onClick={() => onChange(0)}>
        Pular
      </button>
    </aside>
  );
}
