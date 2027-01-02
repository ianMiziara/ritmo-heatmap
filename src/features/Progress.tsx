import { saveCheckinWithPhotos } from "../data/saveCheckin";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { format } from "date-fns";
import { Camera } from "lucide-react";
import { useApp } from "../app/context";
import { Heading, Empty, Field, capital, monthLabel } from "../components/ui";
import { repositories as repo } from "../data/local";
import type { ProgressCheckin } from "../domain/models";
type Angle = "front" | "side" | "back";
const labels: Record<Angle, string> = {
  front: "Frente",
  side: "Lado",
  back: "Costas",
};
function Photo({ url, label }: { url?: string; label: string }) {
  const [src, setSrc] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    let objectUrl = "";
    setSrc("");
    setError(false);
    if (url)
      repo.photos
        .resolve(url)
        .then((s) => {
          objectUrl = s;
          if (live) setSrc(s);
          else if (s.startsWith("blob:")) URL.revokeObjectURL(s);
        })
        .catch(() => {
          if (live) setError(true);
        });
    return () => {
      live = false;
      if (objectUrl.startsWith("blob:")) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  return src ? (
    <img className="progress-photo" src={src} alt={label} />
  ) : (
    <div className="photo-placeholder">
      <Camera />
      <span>{error ? "Foto indisponível" : label}</span>
    </div>
  );
}
export function Progress() {
  const { studentId } = useParams();
  const { user, data, perform } = useApp();
  const id = user!.role === "aluno" ? user!.id : studentId;
  const student = data.users.find((u) => u.id === id);
  const checkins = data.checkins.filter((c) => c.studentId === id);
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const [weight, setWeight] = useState("");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<Partial<Record<Angle, File>>>({});
  const [previews, setPreviews] = useState<Partial<Record<Angle, string>>>({});
  const [busy, setBusy] = useState(false);
  const [angle, setAngle] = useState<Angle>("front");
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  useEffect(() => {
    const urls: Partial<Record<Angle, string>> = {};
    for (const key of Object.keys(files) as Angle[])
      urls[key] = URL.createObjectURL(files[key]!);
    setPreviews(urls);
    return () => Object.values(urls).forEach(URL.revokeObjectURL);
  }, [files]);
  const currentCheckin = checkins.find((c) => c.month === month);
  useEffect(() => {
    setWeight(currentCheckin?.weight?.toString() ?? "");
    setNote(currentCheckin?.note ?? "");
    setFiles({});
  }, [month, id, currentCheckin?.id]);
  const first =
    checkins.find((c) => c.id === left) ?? checkins[checkins.length - 1];
  const last = checkins.find((c) => c.id === right) ?? checkins[0];
  if (!student) return <Empty>Aluno não encontrado.</Empty>;
  return (
    <>
      <Heading
        color="green"
        title="Fotos e peso"
        description={
          user!.role === "personal"
            ? student.name
            : "Um check-in por mês para comparar depois."
        }
      />
      {user!.role === "aluno" && (
        <form
          className="slab"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const previous = checkins.find((c) => c.month === month);
            const ok = await perform(
              () =>
                saveCheckinWithPhotos(
                  {
                    id: previous?.id ?? crypto.randomUUID(),
                    studentId: id!,
                    month,
                    weight: weight ? Number(weight) : undefined,
                    photos: {},
                    note,
                  },
                  files,
                  previous,
                  repo.photos,
                  repo.checkins,
                ),
              "Check-in mensal salvo.",
            );
            if (ok) setFiles({});
            setBusy(false);
          }}
        >
          <fieldset disabled={busy} className="execution-fieldset">
            <h2>Check-in de {monthLabel(month)}</h2>
            <p>
              Preencha o que quiser. Fotos e peso são opcionais e ficam só neste
              aparelho.
            </p>
            <div className="form-grid">
              <Field label="Mês">
                <input
                  type="month"
                  required
                  max={format(new Date(), "yyyy-MM")}
                  value={month}
                  onChange={(e) => {
                    if (e.target.value) setMonth(e.target.value);
                  }}
                />
              </Field>
              <Field label="Peso (kg, opcional)">
                <input
                  type="number"
                  min="20"
                  max="400"
                  step="0.1"
                  value={weight}
                  placeholder="Ex.: 78,5"
                  onChange={(e) => setWeight(e.target.value)}
                />
              </Field>
            </div>
            <div className="photo-grid">
              {(["front", "side", "back"] as Angle[]).map((key) => (
                <label className="upload" key={key}>
                  {previews[key] ? (
                    <img
                      className="progress-photo"
                      src={previews[key]}
                      alt={`Prévia ${labels[key]}`}
                    />
                  ) : (
                    <Photo
                      url={currentCheckin?.photos[key]}
                      label={labels[key]}
                    />
                  )}
                  <span className="upload-action">
                    {previews[key] || currentCheckin?.photos[key]
                      ? "Trocar foto"
                      : "Escolher foto"}
                  </span>
                  <input
                    aria-label={`Foto ${labels[key]}`}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setFiles((v) => ({ ...v, [key]: file }));
                      // Permite escolher o mesmo arquivo de novo em outro mês.
                      e.target.value = "";
                    }}
                  />
                </label>
              ))}
            </div>
            <Field label="Observação (opcional)">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Como foi seu mês?"
              />
            </Field>
            <button className="primary" disabled={busy}>
              {busy ? "Comprimindo e salvando…" : "Salvar check-in"}
            </button>
          </fieldset>
        </form>
      )}
      {checkins.length ? (
        <>
          {checkins.length > 1 && (
            <section className="slab">
              <div className="section-title">
                <h2>Antes e depois</h2>
                <select
                  aria-label="Ângulo das fotos"
                  value={angle}
                  onChange={(e) => setAngle(e.target.value as Angle)}
                >
                  {Object.entries(labels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="compare">
                {[
                  { value: first, set: setLeft },
                  { value: last, set: setRight },
                ].map(({ value, set }, i) => (
                  <div key={i}>
                    <Field label={i === 0 ? "Antes" : "Depois"}>
                      <select
                        value={value?.id ?? ""}
                        onChange={(e) => set(e.target.value)}
                      >
                        {checkins.map((c) => (
                          <option key={c.id} value={c.id}>
                            {monthLabel(c.month)}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Photo
                      url={value?.photos[angle]}
                      label={`${labels[angle]}, ${value ? monthLabel(value.month) : ""}`}
                    />
                    <p>
                      {value?.weight
                        ? `${value.weight} kg`
                        : "Peso não informado"}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
          <h2 className="slab-title">Todos os check-ins</h2>
          {checkins.map((c: ProgressCheckin) => (
            <section key={c.id} className="slab">
              <div className="section-title">
                <h3>{capital(monthLabel(c.month))}</h3>
                <b>{c.weight ? `${c.weight} kg` : ""}</b>
              </div>
              <div className="photo-grid">
                {(["front", "side", "back"] as Angle[]).map((key) => (
                  <Photo key={key} url={c.photos[key]} label={labels[key]} />
                ))}
              </div>
              {c.note && <p>{c.note}</p>}
            </section>
          ))}
        </>
      ) : (
        <Empty title="Nenhum check-in ainda">
          Com dois meses registrados, a comparação de antes e depois aparece
          aqui.
        </Empty>
      )}
    </>
  );
}
