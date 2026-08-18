import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import neo4j from 'neo4j-driver';
import { config, hasDatabaseConfig } from './config.js';
import { CareerRepository } from './repository.js';
import { roles, findPaths, findMentors } from './demo-data.js';

let driver;
let repository;
if (hasDatabaseConfig) {
  driver = neo4j.driver(config.uri, neo4j.auth.basic(config.username, config.password));
  repository = new CareerRepository(driver, config.database);
}

const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body));
};

async function queryDatabase(action, fallback) {
  if (!repository) {
    if (config.demoMode) return { data: fallback(), source: 'demo' };
    const error = new Error('Database credentials are not configured. Add COGNODB_URI and COGNODB_PASSWORD.');
    error.status = 503;
    throw error;
  }
  try {
    return { data: await action(repository), source: 'cognodb' };
  } catch (cause) {
    if (config.demoMode) return { data: fallback(), source: 'demo', warning: 'CognoDB is unreachable; showing demo data.' };
    const error = new Error('CognoDB is temporarily unavailable. Please try again shortly.');
    error.status = 503;
    error.cause = cause;
    throw error;
  }
}

async function api(req, res, url) {
  if (url.pathname === '/api/health') {
    if (!driver) return send(res, 200, { status: config.demoMode ? 'demo' : 'unconfigured', database: false });
    try { await driver.verifyConnectivity(); return send(res, 200, { status: 'ok', database: true }); }
    catch { return send(res, 503, { status: 'degraded', database: false }); }
  }
  if (url.pathname === '/api/roles') {
    const result = await queryDatabase(repo => repo.roles(), () => roles);
    return send(res, 200, result, { 'Cache-Control': 'public, max-age=60' });
  }
  if (url.pathname === '/api/paths') {
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    if (!from || !to || from === to) return send(res, 400, { error: 'Choose two different roles.' });
    const result = await queryDatabase(repo => repo.paths(from, to), () => findPaths(from, to));
    return send(res, 200, result);
  }
  if (url.pathname === '/api/mentors') {
    const role = url.searchParams.get('role');
    if (!role) return send(res, 400, { error: 'Choose a role.' });
    const result = await queryDatabase(repo => repo.mentors(role), () => findMentors(role));
    return send(res, 200, result);
  }
  return false;
}

async function serveStatic(res, pathname) {
  const requested = pathname === '/' ? 'index.html' : pathname.slice(1);
  const safePath = normalize(requested).replace(/^(\.\.[/\\])+/, '');
  try {
    const body = await readFile(join(process.cwd(), 'public', safePath));
    res.writeHead(200, { 'Content-Type': mime[extname(safePath)] || 'application/octet-stream' });
    res.end(body);
  } catch { send(res, 404, { error: 'Not found' }); }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      const handled = await api(req, res, url);
      if (handled !== false) return;
    }
    await serveStatic(res, url.pathname);
  } catch (error) {
    console.error(error.cause || error);
    send(res, error.status || 500, { error: error.message || 'Unexpected server error.' });
  }
});

server.listen(config.port, () => console.log(`SkillBridge is running at http://localhost:${config.port}`));
const shutdown = async () => { await driver?.close(); server.close(() => process.exit(0)); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
