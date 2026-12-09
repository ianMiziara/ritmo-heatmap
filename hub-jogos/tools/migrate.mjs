import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const original = 'C:/Users/ipmiz/OneDrive/Desktop/Jogos';
const entries = [
  ['cyberduel_1x1_jogo_de_tiro.html', 'cyberduel', 'CyberDuel 1x1', 'Dispute duelos de tiro contra a IA ou um amigo.', ['Tiro', '2 jogadores'], '#40dbc9'],
  ['desvio_neon_arcade_game1.html', 'desvio-neon', 'Desvio Neon', 'Desvie de meteoros, colete cristais e domine o dash.', ['Arcade', 'Sobrevivência'], '#ac8dff'],
  ['estande_de_tiro_neon.html', 'neon-range', 'Neon Range', 'Teste sua mira em três modos de tiro ao alvo.', ['Tiro', 'Arcade'], '#ffb86b'],
  ['quebra_n_cleo_cyber_breaker.html', 'quebra-nucleo', 'Quebra-Núcleo', 'Quebre as defesas do núcleo com bolas e poderes.', ['Arcade'], '#76dca3'],
  ['sobrevivente_arcano_arena_roguelike.html', 'sobrevivente-arcano', 'Sobrevivente Arcano', 'Escolha seu herói e enfrente hordas com magia e aliados.', ['Sobrevivência', 'RPG'], '#bf9aff'],
  ['spider_pulse_ny_parkour.html', 'spider-pulse', 'Spider-Pulse', 'Balance entre prédios e encadeie manobras de parkour.', ['Ação', 'Corrida'], '#ff7f92'],
  ['super_futebol_2d.html', 'super-futebol', 'Super Futebol 2D', 'Entre em campo contra a CPU ou dispute uma partida local.', ['Esporte', '2 jogadores'], '#94df78'],
  ['surf_nos_trilhos_runner_3d.html', 'surf-nos-trilhos', 'Surf nos Trilhos', 'Salte, deslize e colete moedas em uma corrida sem fim.', ['Corrida', 'Arcade'], '#79c4ff'],
  ['urban_grind_2d_jogo_de_skate.html', 'urban-grind', 'Urban Grind', 'Encaixe manobras e combos em uma pista de skate infinita.', ['Esporte', 'Arcade'], '#ffd479'],
  ['urban_grind_2d_mundo_aberto.html', 'urban-grind-mundo-aberto', 'Urban Grind: Mundo Aberto', 'Explore a cidade de skate, descubra pistas e colete fitas.', ['Esporte', 'Exploração'], '#ff9b76'],
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
await fs.mkdir(path.join(root, 'backup_original'), { recursive: true });
const manifest = [];
for (const [file, slug] of entries) {
  const data = await fs.readFile(path.join(original, file));
  const backup = path.join(root, 'backup_original', file);
  try { await fs.writeFile(backup, data, { flag: 'wx' }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  if (hash(await fs.readFile(backup)) !== hash(data)) throw new Error(`Backup divergente: ${file}`);
  manifest.push({ file, bytes: data.length, sha256: hash(data) });
  await fs.mkdir(path.join(root, 'games', slug), { recursive: true });
  // Never overwrite an already migrated game.
  try { await fs.writeFile(path.join(root, 'games', slug, 'index.html'), data, { flag: 'wx' }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
}
await fs.writeFile(path.join(root, 'backup_original', 'manifest.json'), JSON.stringify(manifest, null, 2));
const games = entries.map(([source, id, titulo, descricao, tags, cor]) => ({ id, titulo, descricao, thumbnail: null, pasta: `games/${id}/`, tags, cor }));
await fs.writeFile(path.join(root, 'games.json'), JSON.stringify(games, null, 2));
console.log(`Backup verificado e ${games.length} jogos copiados; originais preservados.`);
