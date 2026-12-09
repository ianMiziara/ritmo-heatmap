import { useRegisterSW } from "virtual:pwa-register/react";
export function PwaUpdate() {
  const {
    needRefresh: [refresh, setRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  if (!refresh) return null;
  return (
    <div className="pwa-update" role="status">
      <div>
        <b>Uma nova versão do Ritmo está disponível</b>
        <p>
          Conclua o envio de fotos antes de atualizar. Rascunhos de treino serão
          preservados.
        </p>
      </div>
      <button
        className="primary"
        onClick={() => void updateServiceWorker(true)}
      >
        Atualizar agora
      </button>
      <button onClick={() => setRefresh(false)}>Depois</button>
    </div>
  );
}
