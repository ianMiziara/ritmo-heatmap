import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.TEST_URL || 'http://127.0.0.1:8087';
const games = JSON.parse(await fs.readFile(path.join(root, 'games.json'), 'utf8'));
const out = path.join(root, 'test-results'); await fs.mkdir(out, { recursive: true });
const starts = { cyberduel: '#btn-start-game', 'desvio-neon': '#btn-start', 'neon-range': '[onclick="startGame(\'classic\')"]', 'quebra-nucleo': '#btn-play', 'sobrevivente-arcano': '#btn-play', 'spider-pulse': '#btnStart', 'super-futebol': '#btn-start-game', 'surf-nos-trilhos': '#btn-start', 'urban-grind': '#startBtn', 'urban-grind-mundo-aberto': '#startBtn' };
const report = { started: new Date().toISOString(), checks: [], errors: [] };
const check = (name, detail = '') => { report.checks.push({ name, detail }); console.log('PASS', name, detail); };
for (const game of games) {
  const html = await fs.readFile(path.join(root, game.pasta, 'index.html'), 'utf8');
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) if (m[1].trim()) new vm.Script(m[1]);
  assert(!/(?:src|href)="https?:\/\//.test(html), `${game.id}: dependência remota`);
}
check('Sintaxe e dependências locais', '10 jogos');
const backup = JSON.parse(await fs.readFile(path.join(root, 'backup_original/manifest.json'), 'utf8'));
for (const record of backup) assert.equal(crypto.createHash('sha256').update(await fs.readFile(path.join(root, 'backup_original', record.file))).digest('hex'), record.sha256);
check('Integridade do backup', '10 hashes SHA-256');
const executablePath = process.env.BROWSER_PATH || path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
const browser = await chromium.launch({ executablePath, headless: true });
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    // Only loopback requests are allowed: equivalent to internet unavailable while the local server stays on.
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === new URL(base).origin) return route.continue();
      report.errors.push(`Recurso externo: ${route.request().url()}`); return route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(`${mobile ? 'mobile' : 'desktop'} ${page.url()}: ${error.message}`));
    page.on('console', message => { if (message.type() === 'error') report.errors.push(`console ${page.url()}: ${message.text()}`); });
    page.on('response', response => { if (response.status() >= 400) report.errors.push(`HTTP ${response.status()} ${response.url()}`); });
    await page.goto(base); await page.locator('.game-card').last().waitFor(); assert.equal(await page.locator('.game-card').count(), 10);
    await page.screenshot({ path: path.join(out, `hub-${mobile ? 'mobile' : 'desktop'}.png`), fullPage: true });
    await page.locator('#search').fill('nucleo'); assert.equal(await page.locator('.game-card').count(), 1);
    await page.locator('#search').fill('inexistente123'); assert.equal(await page.locator('.game-card').count(), 0);
    await page.locator('#search').fill(''); await page.getByRole('button', { name: '2 jogadores', exact: true }).click(); assert.equal(await page.locator('.game-card').count(), 2);
    await page.getByRole('button', { name: 'Todos', exact: true }).click(); check(`Hub: busca, acentos e filtros (${mobile ? 'mobile' : 'desktop'})`);
    for (const game of games) {
      const before = report.errors.length;
      await page.locator(`[data-game="${game.id}"]`).click();
      const frameElement = page.locator('iframe'); await frameElement.waitFor(); const frame = await frameElement.elementHandle().then(el => el.contentFrame());
      await frame.locator(starts[game.id]).click({ timeout: 10000 });
      await page.waitForTimeout(500);
      if (mobile) {
        const box = await frame.locator('canvas').first().boundingBox();
        if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * .65);
      } else {
        await frame.locator('canvas').first().click({ position: { x: 50, y: 100 }, force: true });
        await page.keyboard.down('ArrowRight'); await page.waitForTimeout(120); await page.keyboard.up('ArrowRight');
        await page.keyboard.press('Space');
      }
      await page.waitForTimeout(300);
      const canvas = await frame.locator('canvas').first().evaluate(el => ({ width: el.width, height: el.height }));
      assert(canvas.width > 0 && canvas.height > 0, `${game.id}: canvas vazio`);
      if (!mobile) await page.screenshot({ path: path.join(out, `${game.id}.png`) });
      if (mobile) {
        await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(100);
        if (['cyberduel', 'spider-pulse', 'super-futebol'].includes(game.id)) {
          const selector = game.id === 'cyberduel' ? '#mobile-controls' : game.id === 'spider-pulse' ? '#touchControls' : '#touch-controls';
          assert(await frame.locator(selector).isVisible(), `${game.id}: controles ocultos na horizontal`);
        }
        await page.setViewportSize({ width: 390, height: 844 });
      }
      await page.locator('#back-button').click(); await page.locator('#library').waitFor({ state: 'visible' });
      assert.equal(await page.locator('iframe').count(), 0, 'iframe não descarregado');
      assert.equal(report.errors.length, before, `${game.id}: erros detectados`);
      check(`Abrir, jogar e voltar: ${game.id} (${mobile ? 'mobile' : 'desktop'})`);
    }
    await context.close();
  }
  const context = await browser.newContext({ reducedMotion: 'reduce' }); const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(`regressão: ${error.message}`));
  async function gamePage(id) { await page.goto(`${base}/games/${id}/`); await page.locator(starts[id]).waitFor(); }
  await gamePage('desvio-neon');
  const livesResult = await page.evaluate(() => {
    startGame(); sfx.muted = true; obstacles = [0, 1].map(() => ({ x: player.x, y: player.y, vx: 0, vy: 0, radius: 20, angle: 0, rotSpeed: 0 })); spawnTimer = 1; const before = lives; update(0); return before - lives;
  }); assert.equal(livesResult, 1); check('Regressão: um dano por quadro no Desvio Neon');
  await gamePage('urban-grind-mundo-aberto');
  const surface = await page.evaluate(() => [getSurfaceAt(-2780, -200).y, getSurfaceAt(-2440, -200).y]);
  assert(Number.isFinite(surface[0]) && surface[0] < 0); assert.equal(surface[0], surface[1]); check('Regressão: half-pipe simétrico e finito');
  await gamePage('spider-pulse');
  const delta = await page.evaluate(() => { startGame(); triggerWebZip(); const x = player.x; update(1 / 60); return player.x - x; }); assert(delta > 0); check('Regressão: Web-Zip movimenta o jogador');
  await page.addInitScript(() => { localStorage.setItem('surf-nos-trilhos:skin', '999'); });
  await gamePage('surf-nos-trilhos'); assert.equal(await page.evaluate(() => selectedSkin), 0); check('Regressão: skin inválida recuperada');
  await gamePage('cyberduel');
  await page.evaluate(() => { startMatch(); state.screen = 'playing'; handleRoundWin(0); returnToMenu(); }); await page.waitForTimeout(2100);
  assert.equal(await page.evaluate(() => state.screen), 'menu'); check('Regressão: rodada não reabre após sair');
  await gamePage('sobrevivente-arcano'); await page.keyboard.down('W'); assert.equal(await page.evaluate(() => keys.w), true); await page.keyboard.up('W');
  await page.evaluate(() => { keys.w = true; window.dispatchEvent(new Event('blur')); }); assert.equal(await page.evaluate(() => keys.w), false); check('Regressão: WASD maiúsculo e perda de foco');
  await page.goto(base); await page.locator('[data-game="desvio-neon"]').click(); await page.locator('#fullscreen-button').click();
  assert(await page.evaluate(() => Boolean(document.fullscreenElement))); await page.locator('#back-button').click(); check('Tela cheia e retorno');
  await context.close();
  const storageContext = await browser.newContext({ reducedMotion: 'reduce' });
  await storageContext.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  const blockedPage = await storageContext.newPage(); blockedPage.on('pageerror', error => report.errors.push(`storage bloqueado: ${error.message}`));
  for (const g of games) { await blockedPage.goto(`${base}/${g.pasta}`); await blockedPage.locator(starts[g.id]).click(); await blockedPage.waitForTimeout(80); }
  await storageContext.close(); check('Armazenamento indisponível não impede os 10 jogos');
  assert.equal(report.errors.length, 0, report.errors.join('\n'));
} catch (error) {
  report.errors.push(error.stack); console.error(error); process.exitCode = 1;
} finally {
  await browser.close(); report.finished = new Date().toISOString();
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`${report.checks.length} verificações; ${report.errors.length} erros. Relatório: test-results/report.json`);
}
