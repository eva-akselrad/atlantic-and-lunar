import { DurableObject } from 'cloudflare:workers';

/* One counter for the whole company. It stores a number and nothing else:
   passenger names stay in the visitor's browser. */
export class Turnstile extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS tally (id INTEGER PRIMARY KEY CHECK (id = 1), n INTEGER NOT NULL)');
    ctx.storage.sql.exec('INSERT OR IGNORE INTO tally (id, n) VALUES (1, 0)');
  }
  next() { return this.ctx.storage.sql.exec('UPDATE tally SET n = n + 1 WHERE id = 1 RETURNING n').one().n; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/passenger') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response('Use POST', { status: 405, headers: { Allow: 'POST' } });
    if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403 });
    const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
    if (!success) return Response.json({ error: 'One at a time, please' }, { status: 429 });
    const number = await env.TURNSTILE.get(env.TURNSTILE.idFromName('front-desk')).next();
    return Response.json({ number }, { headers: { 'Cache-Control': 'no-store' } });
  },
};
