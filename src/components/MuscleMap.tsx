import type { MuscleGroup } from "../domain/models";

type Box = [
  x: number,
  y: number,
  width: number,
  height: number,
  radius?: number,
];
/** Metade esquerda de cada músculo; a direita é espelhada em x = 50. */
const front: Partial<Record<MuscleGroup, Box[]>> = {
  ombro: [[15, 37, 16, 20, 8]],
  peito: [[32.5, 39, 16.5, 20, 6]],
  bíceps: [[13, 59, 12, 25, 6]],
  antebraço: [[9, 87, 11, 29, 5.5]],
  abdômen: [
    [38, 62, 11, 9, 3],
    [38, 73, 11, 9, 3],
    [38, 84, 11, 10, 3],
  ],
  quadríceps: [[32, 110, 16, 45, 8]],
};
const back: Partial<Record<MuscleGroup, Box[]>> = {
  ombro: [[15, 37, 16, 20, 8]],
  trapézio: [[38, 30, 11, 20, 5]],
  costas: [
    [32.5, 52, 16.5, 20, 6],
    [36, 74, 13, 19, 6],
  ],
  tríceps: [[13, 59, 12, 25, 6]],
  antebraço: [[9, 87, 11, 29, 5.5]],
  glúteos: [[32, 96, 17, 18, 8]],
  posterior: [[32, 117, 16, 38, 8]],
  panturrilha: [[33, 159, 14, 32, 7]],
};
const neutral = {
  front: [
    [32, 97, 17, 10, 5],
    [33, 159, 13, 34, 6],
  ] as Box[],
  back: [] as Box[],
};

function Figure({
  side,
  groups,
}: {
  side: "front" | "back";
  groups: readonly MuscleGroup[];
}) {
  const muscles = side === "front" ? front : back;
  const draw = (boxes: Box[], key: string, on = false) =>
    boxes.flatMap(([x, y, width, height, rx], i) =>
      [x, 100 - x - width].map((left) => (
        <rect
          key={`${key}-${i}-${left}`}
          className={on ? "on" : undefined}
          x={left}
          y={y}
          width={width}
          height={height}
          rx={rx}
        />
      )),
    );
  return (
    <svg viewBox="6 2 88 196">
      <rect x="40" y="4" width="20" height="23" rx="10" />
      {draw(neutral[side], "base")}
      {Object.entries(muscles).map(([name, boxes]) =>
        draw(boxes, name, groups.includes(name as MuscleGroup)),
      )}
    </svg>
  );
}

/** Corpo de frente e de costas com os músculos do treino acesos. */
export function MuscleMap({
  groups,
  both = false,
}: {
  groups: readonly MuscleGroup[];
  both?: boolean;
}) {
  const inFront = groups.filter((g) => front[g]).length;
  const behind = groups.filter((g) => back[g]).length;
  return (
    <div className="muscle-map" aria-hidden="true">
      {(both || inFront >= behind) && <Figure side="front" groups={groups} />}
      {(both || behind > inFront) && <Figure side="back" groups={groups} />}
    </div>
  );
}
