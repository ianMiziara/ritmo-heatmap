/* Shared compatibility layer. Each game still owns an independent document. */
(() => {
  'use strict';
  const slug = document.documentElement.dataset.game;
  const memory = new Map();
  const keys = {
    desvio_neon_highscore: 'highscore', quebra_nucleo_highscore: 'highscore',
    neonRange_classic: 'classic', neonRange_precision: 'precision', neonRange_frenzy: 'frenzy',
    sobrevivente_best_time: 'best-time', sobrevivente_best_kills: 'best-kills',
    spiderPulseHighScore: 'highscore', surf_trilhos_highscore: 'highscore',
    surf_trilhos_totalcoins: 'totalcoins', surf_trilhos_skin: 'skin',
    urbanGrindHighScore: 'highscore', urbanGrindBestComboOW: 'best-combo'
  };
  window.gameStorage = {
    getItem(legacy) {
      const key = `${slug}:${keys[legacy] || legacy}`;
      let value = memory.get(key) ?? null;
      try {
        value = localStorage.getItem(key);
        if (value === null) {
          value = localStorage.getItem(legacy);
          if (value !== null) localStorage.setItem(key, value);
        }
      } catch {}
      // All existing saved values are nonnegative numbers.
      if (value !== null && (!Number.isFinite(Number(value)) || Number(value) < 0)) return null;
      return value;
    },
    setItem(legacy, value) {
      const key = `${slug}:${keys[legacy] || legacy}`;
      memory.set(key, String(value));
      try { localStorage.setItem(key, String(value)); } catch {}
    }
  };
  const reset = () => window.dispatchEvent(new Event('hub:reset-input'));
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  document.addEventListener('touchcancel', event => {
    reset();
    event.target.dispatchEvent(new Event('touchend', { bubbles: true, cancelable: true }));
  }, { passive: true });
  // Arrow keys are gameplay controls; keep them from scrolling a short viewport.
  window.addEventListener('keydown', event => {
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) && event.key.startsWith('Arrow')) event.preventDefault();
  });
  // Allow games without Web Audio support to remain playable silently.
  if (!window.AudioContext && !window.webkitAudioContext) {
    const silentParam = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} };
    const silentNode = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: { ...silentParam }, frequency: { ...silentParam }, Q: { ...silentParam }, playbackRate: { ...silentParam } });
    window.AudioContext = class {
      state = 'running'; currentTime = 0; sampleRate = 44100; destination = {};
      resume() { return Promise.resolve(); }
      createOscillator() { return silentNode(); } createGain() { return silentNode(); }
      createBiquadFilter() { return silentNode(); } createBufferSource() { return silentNode(); }
      createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
    };
  }
})();
