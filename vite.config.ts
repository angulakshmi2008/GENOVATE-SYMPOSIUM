import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

let lastEnvSignature = '';

function applyEnvFile(fullPath: string) {
  const raw = fs.readFileSync(fullPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).replace(/^export\s+/, '').trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[key] = val;
  }
}

function loadLocalEnvFiles() {
  const root = process.cwd();
  const envFiles = ['.env', '.env.local'];
  const sig = envFiles
    .map((file) => {
      const fullPath = path.join(root, file);
      if (!fs.existsSync(fullPath)) return `${file}:missing`;
      try {
        return `${file}:${fs.statSync(fullPath).mtimeMs}`;
      } catch {
        return `${file}:err`;
      }
    })
    .join('|');

  if (sig === lastEnvSignature) return;
  lastEnvSignature = sig;

  for (const file of envFiles) {
    const fullPath = path.join(root, file);
    if (!fs.existsSync(fullPath)) continue;
    try {
      applyEnvFile(fullPath);
    } catch {
      // Ignore malformed local env files cleanly
    }
  }
}

function vercelApiDevPlugin(): Plugin {
  return {
    name: 'genovate-vercel-api-dev',
    configureServer(server) {
      loadLocalEnvFiles();

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          next();
          return;
        }
        loadLocalEnvFiles();

        const parsedUrl = new URL(req.url, 'http://localhost');
        const relPath = parsedUrl.pathname.replace(/^\/+/, '') + '.ts';
        const handlerPath = path.resolve(process.cwd(), relPath);

        if (!handlerPath.startsWith(path.resolve(process.cwd(), 'api')) || !fs.existsSync(handlerPath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'API route not found' }));
          return;
        }

        try {
          const chunks: Buffer[] = [];
          let totalBytes = 0;
          const rawBody = await new Promise<string>((resolve, reject) => {
            req.on('data', (chunk: Buffer) => {
              totalBytes += chunk.length;
              if (totalBytes > 6 * 1024 * 1024) {
                reject(new Error('Payload too large'));
                return;
              }
              chunks.push(chunk);
            });
            req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
            req.on('error', reject);
          });

          const contentType = String(req.headers['content-type'] || '');
          let parsedBody: unknown = rawBody;
          if (rawBody && contentType.includes('application/json')) {
            parsedBody = JSON.parse(rawBody);
          }

          const query: Record<string, string> = {};
          parsedUrl.searchParams.forEach((v, k) => {
            query[k] = v;
          });

          const vercelReq = Object.assign(req, { query, body: parsedBody });

          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(payload: unknown) {
              if (!res.headersSent) {
                res.setHeader('Content-Type', 'application/json');
              }
              res.end(JSON.stringify(payload));
              return vercelRes;
            },
            send(payload: unknown) {
              if (Buffer.isBuffer(payload) || typeof payload === 'string') {
                res.end(payload);
              } else {
                if (!res.headersSent) {
                  res.setHeader('Content-Type', 'application/json');
                }
                res.end(JSON.stringify(payload));
              }
              return vercelRes;
            },
            redirect(statusOrUrl: number | string, maybeUrl?: string) {
              const statusCode = typeof statusOrUrl === 'number' ? statusOrUrl : 307;
              const targetUrl = typeof statusOrUrl === 'number' ? (maybeUrl ?? '/') : statusOrUrl;
              res.statusCode = statusCode;
              res.setHeader('Location', targetUrl);
              res.end();
              return vercelRes;
            },
          });

          const mod = await server.ssrLoadModule('/' + relPath.replace(/\\/g, '/'));
          if (typeof mod.default !== 'function') {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Invalid API handler module' }));
            return;
          }

          await mod.default(vercelReq, vercelRes);
        } catch (err: unknown) {
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
          }
          const message = err instanceof Error ? err.message : 'Internal server error';
          res.end(JSON.stringify({ error: message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), vercelApiDevPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
