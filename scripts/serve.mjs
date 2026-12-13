// Servidor local de prévia: `node scripts/serve.mjs` → http://localhost:4173
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const PORTA = Number(process.env.PORT || 4173);
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};

createServer(async (req, res) => {
  try {
    let caminho = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let arquivo = join(RAIZ, caminho);
    if (!arquivo.startsWith(RAIZ)) throw new Error('fora da raiz');
    if ((await stat(arquivo)).isDirectory()) arquivo = join(arquivo, 'index.html');
    const corpo = await readFile(arquivo);
    res.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(corpo);
  } catch {
    const corpo = await readFile(join(RAIZ, '404.html')).catch(() => 'Não encontrado');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(corpo);
  }
}).listen(PORTA, '127.0.0.1', () => console.log(`Prévia em http://localhost:${PORTA}`));
