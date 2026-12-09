'use strict';
const $ = id => document.getElementById(id);
let games = [], category = 'Todos', previousScroll = 0, activeId = null, lastButton = null;
const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function node(tag, className, text) { const el = document.createElement(tag); if (className) el.className = className; if (text != null) el.textContent = text; return el; }
function localURL(value) {
  const base = new URL('.', location.href);
  const url = new URL(value, base);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) throw new Error('Caminho fora do projeto.');
  return url;
}
function render() {
  const query = normalize($('search').value.trim());
  const visible = games.filter(g => (category === 'Todos' || g.tags.includes(category)) && normalize([g.titulo, g.descricao, ...g.tags].join(' ')).includes(query));
  $('result-count').textContent = visible.length;
  $('status').hidden = visible.length > 0;
  $('status').textContent = 'Nenhum jogo encontrado. Tente outro nome ou categoria.';
  $('games-grid').replaceChildren(...visible.map(g => {
    const card = node('article', 'game-card');
    card.style.setProperty('--card-color', /^#[0-9a-f]{6}$/i.test(g.cor || '') ? g.cor : '#b8a1ff');
    const art = node('div', 'art'); art.setAttribute('aria-hidden', 'true');
    art.append(node('span', 'initial', Array.from(g.titulo.trim())[0].toUpperCase()), node('span', 'card-number', String(games.indexOf(g) + 1).padStart(2, '0')), node('span', 'art-label', 'PLAYROOM'));
    if (g.thumbnail) { const img = node('img'); img.alt = ''; img.loading = 'lazy'; img.addEventListener('error', () => img.remove(), { once: true }); try { img.src = localURL(g.thumbnail); art.append(img); } catch {} }
    const body = node('div', 'card-body'), tags = node('div', 'tags');
    tags.append(...g.tags.map(tag => node('span', '', tag)));
    const button = node('button', 'play-button', 'Jogar'); button.type = 'button'; button.setAttribute('aria-label', `Jogar ${g.titulo}`); button.dataset.game = g.id;
    const arrow = node('span', '', '↗'); arrow.setAttribute('aria-hidden', 'true'); button.append(arrow);
    button.addEventListener('click', () => { lastButton = button; location.hash = `jogo=${encodeURIComponent(g.id)}`; });
    body.append(tags, node('h3', '', g.titulo), node('p', 'description', g.descricao), button); card.append(art, body); return card;
  }));
}
function renderFilters() {
  $('filters').replaceChildren(...['Todos', ...new Set(games.flatMap(g => g.tags))].map(tag => {
    const button = node('button', 'filter', tag); button.type = 'button'; button.setAttribute('aria-pressed', String(category === tag));
    button.addEventListener('click', () => { category = tag; for (const b of $('filters').children) b.setAttribute('aria-pressed', String(b === button)); render(); });
    return button;
  }));
}
function message(text) { $('player-message').textContent = text; $('player-message').hidden = !text; }
function route() {
  let id; try { id = new URLSearchParams(location.hash.slice(1)).get('jogo'); } catch { id = null; }
  const game = games.find(g => g.id === id);
  if (!game) {
    $('frame-host').replaceChildren(); activeId = null;
    $('player').hidden = true; $('library').hidden = false; document.body.classList.remove('is-playing');
    document.title = 'Playroom — Seus jogos, um só lugar'; message('');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    window.scrollTo(0, previousScroll); if (lastButton?.isConnected) lastButton.focus({ preventScroll: true });
    return;
  }
  if (activeId === id) return;
  if (!activeId) previousScroll = window.scrollY;
  activeId = id; $('library').hidden = true; $('player').hidden = false; document.body.classList.add('is-playing');
  $('game-title').textContent = game.titulo; document.title = `${game.titulo} — Playroom`; message('');
  const frame = node('iframe'); frame.title = game.titulo; frame.allow = 'autoplay; fullscreen'; frame.allowFullscreen = true;
  frame.src = new URL('index.html', localURL(game.pasta.endsWith('/') ? game.pasta : `${game.pasta}/`));
  frame.addEventListener('load', () => { frame.contentWindow?.focus(); });
  $('frame-host').replaceChildren(frame);
}
$('search').addEventListener('input', render);
$('back-button').addEventListener('click', () => { location.hash = ''; });
$('fullscreen-button').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if ($('player').requestFullscreen) await $('player').requestFullscreen();
    else { message('Tela cheia não está disponível neste navegador.'); return; }
    message(''); $('frame-host').querySelector('iframe')?.contentWindow?.focus();
  } catch { message('O navegador não permitiu entrar em tela cheia.'); }
});
document.addEventListener('fullscreenchange', () => {
  const full = Boolean(document.fullscreenElement);
  $('fullscreen-button').querySelector('span').textContent = full ? 'Sair da tela cheia' : 'Tela cheia';
  $('fullscreen-button').setAttribute('aria-label', full ? 'Sair da tela cheia' : 'Entrar em tela cheia');
});
window.addEventListener('hashchange', route);
(async () => {
  try {
    const response = await fetch('games.json'); if (!response.ok) throw new Error('Não foi possível ler games.json.');
    const data = await response.json(), ids = new Set();
    if (!Array.isArray(data)) throw new Error('games.json deve conter uma lista.');
    for (const g of data) {
      if (!g || !/^[a-z0-9-]+$/.test(g.id) || ids.has(g.id) || !g.titulo?.trim() || typeof g.descricao !== 'string' || typeof g.pasta !== 'string' || !Array.isArray(g.tags) || !g.tags.every(t => typeof t === 'string')) throw new Error('Confira os metadados e IDs únicos em games.json.');
      localURL(g.pasta); ids.add(g.id);
    }
    games = data; $('total-count').textContent = games.length; renderFilters(); render(); route();
  } catch (error) {
    $('status').hidden = false; $('status').textContent = location.protocol === 'file:' ? 'Abra o projeto pelo servidor local. Consulte o README para iniciar.' : `Não foi possível carregar a coleção. ${error.message}`;
  }
})();
