import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await fs.mkdir(path.join(root, 'assets/fonts'), { recursive: true });
await fs.mkdir(path.join(root, 'assets/licenses'), { recursive: true });
const files = (await fs.readdir(path.join(root, 'backup_original'))).filter(n => n.endsWith('.html'));
const urls = new Set();
for (const file of files) {
  const html = await fs.readFile(path.join(root, 'backup_original', file), 'utf8');
  for (const m of html.matchAll(/href="(https:\/\/fonts.googleapis.com\/css2[^\"]+)"/g)) urls.add(m[1]);
}
let combined = '/* Google Fonts, local copies; licenses in ../licenses/ */\n';
for (const url of urls) {
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/120.0.0.0 Safari/537.36' } });
  if (!response.ok) throw new Error(`Font CSS: ${response.status}`);
  let css = await response.text();
  for (const match of [...css.matchAll(/url\((https:[^)]+)\)/g)]) {
    const remote = match[1]; const name = crypto.createHash('sha256').update(remote).digest('hex').slice(0, 20) + '.woff2';
    const dest = path.join(root, 'assets/fonts', name);
    try { await fs.access(dest); } catch {
      const font = await fetch(remote); if (!font.ok) throw new Error(`Font download: ${font.status}`);
      await fs.writeFile(dest, Buffer.from(await font.arrayBuffer()));
    }
    css = css.replaceAll(remote, name);
  }
  combined += css + '\n';
}
await fs.writeFile(path.join(root, 'assets/fonts/fonts.css'), combined);
for (const name of ['inter','orbitron','rajdhani','bangers','chakrapetch']) {
  const res = await fetch(`https://raw.githubusercontent.com/google/fonts/main/ofl/${name}/OFL.txt`);
  if (!res.ok) throw new Error(`License ${name}: ${res.status}`);
  await fs.writeFile(path.join(root, `assets/licenses/${name}-OFL.txt`), await res.text());
}
await fs.copyFile(path.join(root, 'tools/node_modules/tailwindcss/LICENSE'), path.join(root, 'assets/licenses/tailwindcss-MIT.txt'));
console.log('Fontes e licenças locais incluídas.');
