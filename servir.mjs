// Petit serveur local pour dist/.      Usage : npm run jouer, puis http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const port = +process.env.PORT || 8080;
createServer(async (req, res) => {
  const nom = new URL(req.url, 'http://x').pathname.slice(1) || 'index.html';
  try {
    if (!/^[\w.-]+$/.test(nom)) throw 0; // dist/ est à plat : aucun sous-dossier à servir
    const contenu = await readFile(new URL('dist/' + nom, import.meta.url));
    res.writeHead(200, { 'Content-Type': TYPES[extname(nom)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(contenu);
  } catch { res.writeHead(404).end('Introuvable'); }
}).listen(port, '127.0.0.1', () => console.log(`Le jeu tourne sur http://localhost:${port}`));
