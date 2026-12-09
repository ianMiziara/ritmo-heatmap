import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const games = JSON.parse(await fs.readFile(path.join(root, 'games.json'), 'utf8'));
const manifest = JSON.parse(await fs.readFile(path.join(root, 'backup_original/manifest.json'), 'utf8'));
for (let i = 0; i < games.length; i++) {
  const g = games[i]; let html = await fs.readFile(path.join(root, 'backup_original', manifest[i].file), 'utf8');
  const replace = (from, to) => { if (!html.includes(from)) throw new Error(`${g.id}: trecho não encontrado: ${from.slice(0, 80)}`); html = html.replace(from, to); };
  replace('<html lang="pt-BR">', `<html lang="pt-BR" data-game="${g.id}">`);
  html = html.replace(/<script src="https:\/\/cdn.tailwindcss.com"><\/script>/, '<link rel="stylesheet" href="../../assets/css/games-tailwind.css">');
  html = html.replace(/<link[^>]+href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>/g, '');
  replace('</head>', '<link rel="icon" href="data:,">\n<link rel="stylesheet" href="../../assets/fonts/fonts.css">\n<link rel="stylesheet" href="../../assets/css/game-compat.css">\n<script src="../../assets/js/game-runtime.js"></script>\n</head>');
  html = html.replaceAll('localStorage.', 'gameStorage.');
  if (g.id === 'desvio-neon') {
    replace('const isInvincible = player.dashDuration > 0 || player.invulnTimer > 0;', '// Invulnerability must be rechecked after each collision.');
    replace('} else if (!isInvincible) {', '} else if (player.invulnTimer <= 0) {');
    replace('Espaço / Shift / Clique', 'Espaço / Shift / Clique duplo');
  }
  if (g.id === 'cyberduel') {
    replace('function startMatch() {', 'let roundTimer = null;\n        function startMatch() {\n            clearTimeout(roundTimer);');
    html = html.replaceAll('setTimeout(() => {', 'roundTimer = setTimeout(() => {');
    replace('function returnToMenu() {', 'function returnToMenu() {\n            clearTimeout(roundTimer);');
    replace('function setupRound() {', 'function setupRound() {\n            clearTimeout(roundTimer);');
  }
  if (g.id === 'neon-range') {
    replace('function startGame(selectedMode) {', 'let endTimer = null;\nfunction startGame(selectedMode) {\n    clearTimeout(endTimer);');
    replace('setTimeout(() => {', 'endTimer = setTimeout(() => {');
    replace("if (state.status === 'playing') {\n                endGame", "if (state.status === 'playing' && state.mode === 'precision' && state.ammo <= 0) {\n                endGame");
    html = html.replaceAll("state.status = 'menu';", "clearTimeout(endTimer);\n    state.status = 'menu';");
    replace('function resizeCanvas() {\n    width = window.innerWidth;', 'function resizeCanvas() {\n    const oldWidth = width, oldHeight = height;\n    width = window.innerWidth;');
    replace('height = window.innerHeight;\n    const dpr', 'height = window.innerHeight;\n    targets.forEach(t => { t.x *= width / oldWidth; t.y *= height / oldHeight; t.baseY *= height / oldHeight; });\n    const dpr');
  }
  if (g.id === 'quebra-nucleo') {
    replace('const rect = arena.getBoundingClientRect();', 'const rect = arena.getBoundingClientRect();\n            const previousHeight = paddle.y + 34;\n            const previousWidth = canvas.width / Math.min(window.devicePixelRatio || 1, 2);\n            if (previousHeight > 34 && previousWidth > 0) balls.forEach(b => { b.x *= rect.width / previousWidth; b.y *= rect.height / previousHeight; b.trail = []; });');
  }
  if (g.id === 'spider-pulse') {
    replace('player.vy += GRAVITY * 0.25 * dt;\n            } else if (player.swinging)', 'player.vy += GRAVITY * 0.25 * dt;\n                player.x += player.vx * dt;\n                player.y += player.vy * dt;\n            } else if (player.swinging)');
  }
  if (g.id === 'surf-nos-trilhos') {
    replace("let selectedSkin = parseInt(gameStorage.getItem('surf_trilhos_skin') || '0', 10);", "let selectedSkin = parseInt(gameStorage.getItem('surf_trilhos_skin') || '0', 10);\n        if (!Number.isInteger(selectedSkin) || selectedSkin < 0 || selectedSkin >= RUNNER_SKINS.length) selectedSkin = 0;");
    replace("window.addEventListener('keydown', e => {", "window.addEventListener('keydown', e => {\n            if (e.repeat) return;");
  }
  if (g.id === 'sobrevivente-arcano') {
    html = html.replaceAll('if (e.key in keys) keys[e.key] = true;', "const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;\n            if (key in keys) keys[key] = true;");
    html = html.replaceAll('if (e.key in keys) keys[e.key] = false;', "const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;\n            if (key in keys) keys[key] = false;");
  }
  if (g.id.startsWith('urban-grind')) {
    replace('function gameLoop() {\n    update();\n    draw();', 'let physicsLastTime = null, physicsAccumulator = 0;\nfunction gameLoop(now) {\n    now = now ?? performance.now();\n    if (physicsLastTime === null) physicsLastTime = now;\n    physicsAccumulator += Math.min(0.25, (now - physicsLastTime) / 1000);\n    physicsLastTime = now;\n    while (physicsAccumulator >= 1 / 60) { update(); physicsAccumulator -= 1 / 60; }\n    draw();');
    if (g.id === 'urban-grind') {
      replace('resizeCanvas();\n\n//', '// Initial resize runs on load after game state is initialized.\n\n//');
      replace('function resizeCanvas() {', 'function resizeCanvas() {\n    const oldGroundY = groundY;');
      replace('groundY = Math.min(height - 95, height * 0.78);', 'groundY = Math.min(height - 95, height * 0.78);\n    const shift = groundY - oldGroundY;\n    skater.x = Math.max(115, width * 0.19);\n    skater.y += shift;\n    obstacles.forEach(o => o.y += shift);\n    skater.trail = [];');
    } else {
      html = html.replaceAll('Math.pow(norm, 2.4)', 'Math.pow(Math.abs(norm), 2.4)');
      replace("<title>Urban Grind 2D - Jogo de Skate</title>", '<title>Urban Grind 2D — Mundo Aberto</title>');
      replace('if ((prevX <= g.x && skater.x > g.x + g.w) || (prevX >= g.x + g.w && skater.x < g.x)) {', 'if (prevX <= g.x && skater.x > g.x) g.entrySide = "left";\n            if (prevX >= g.x + g.w && skater.x < g.x + g.w) g.entrySide = "right";\n            if ((g.entrySide === "left" && skater.x > g.x + g.w) || (g.entrySide === "right" && skater.x < g.x)) {');
      replace("sound.updateLoops(false, false, 0);\n    sound.playCrash();", "sound.updateLoops(false, false, 0);\n    worldGaps.forEach(g => { g.entrySide = null; });\n    sound.playCrash();");
    }
  }
  if (g.id === 'super-futebol') {
    replace('let lastTime = performance.now();', 'let lastTime = performance.now();\n        let physicsAccumulator = 0;');
    replace('const dt = Math.min(0.05, (now - lastTime) / 1000);', 'const dt = Math.min(0.25, (now - lastTime) / 1000);');
    replace('updatePhysics(dt);', 'physicsAccumulator += dt;\n                while (physicsAccumulator >= 1 / 60) {\n                    if (state.screen === "playing" || state.screen === "goal_celebration") updatePhysics(1 / 60);\n                    physicsAccumulator -= 1 / 60;\n                }');
    replace('function startMatch() {', 'function startMatch() {\n            window.dispatchEvent(new Event("hub:reset-input"));\n            physicsAccumulator = 0;');
    replace('`${Math.max(280, Math.floor(targetW))}px`', '`${Math.max(1, Math.floor(targetW))}px`');
    replace('`${Math.max(175, Math.floor(targetH))}px`', '`${Math.max(1, Math.floor(targetH))}px`');
  }
  let reset = '';
  if (g.id !== 'neon-range' && g.id !== 'surf-nos-trilhos') reset += 'Object.keys(keys).forEach(key => { keys[key] = false; });\n';
  if (g.id === 'cyberduel') reset += 'mouse.down = false; touchInput.dx = touchInput.dy = 0; touchInput.firing = false; joyKnob.style.transform = "translate(0px,0px)";';
  if (g.id === 'desvio-neon') reset += 'isMouseDown = false; player.targetX = player.targetY = null;';
  if (g.id === 'spider-pulse') reset += 'player.swinging = false;';
  if (g.id === 'sobrevivente-arcano') reset += 'pointer.active = false; pointer.dx = pointer.dy = 0;';
  if (g.id === 'super-futebol') reset += 'touchJoy.active = touchJoy.sprint = false; touchJoy.dx = touchJoy.dy = 0; for (const input of Object.values(inputState)) { input.charging = false; input.chargePower = 0; } document.getElementById("touch-joystick-knob").style.transform = "translate(0px,0px)";';
  reset += '\ndocument.querySelectorAll(".pressed").forEach(el => el.classList.remove("pressed"));';
  const at = html.lastIndexOf('</script>');
  html = html.slice(0, at) + `\nwindow.addEventListener('hub:reset-input', () => { ${reset} });\n` + html.slice(at);
  await fs.writeFile(path.join(root, g.pasta, 'index.html'), html);
  console.log('Atualizado:', g.id);
}
