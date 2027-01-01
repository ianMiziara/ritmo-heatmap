let audio: AudioContext | undefined;

/** O navegador só libera som após um toque; chame ao iniciar o descanso. */
export function prepareRestSignal() {
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => undefined);
  } catch {
    /* Sem áudio disponível: o aviso na tela continua funcionando. */
  }
}

export function signalRestEnd() {
  navigator.vibrate?.([180, 90, 180]);
  if (audio?.state !== "running") return;
  for (const delay of [0, 0.22]) {
    const start = audio.currentTime + delay;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.18, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.18);
  }
}
