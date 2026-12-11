'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const C = require('./lib/core');
const R1 = require('./lib/routes1');
const R2 = require('./lib/routes2');
const R3 = require('./lib/routes3');
const R4 = require('./lib/routes4');
const R5 = require('./lib/routes5');
const R6 = require('./lib/routes6');
const R7 = require('./lib/routes7');

const PORT = Number(process.env.PORT || 10000);
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.apk': 'application/vnd.android.package-archive',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.join(PUBLIC_DIR, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(PUBLIC_DIR)) {
    res.writeHead(403); res.end('forbidden'); return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      if (pathname.startsWith('/downloads/')) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('not found'); return; }
      // SPA fallback
      fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (e2, html) => {
        if (e2) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return; }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
        res.end(html);
      });
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const isHtml = ext === '.html';
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Frame-Options': 'SAMEORIGIN',
      ...(ext === '.apk' ? { 'Content-Disposition': 'attachment; filename="money-os-bridge.apk"' } : {}),
    });
    res.end(data);
  });
}

// route table: [method, pattern, handler]
const ROUTES = [
  ['POST', /^\/api\/auth\/signup$/, R1.signup],
  ['POST', /^\/api\/auth\/login$/, R1.login],
  ['POST', /^\/api\/auth\/logout$/, R1.logout],
  ['GET', /^\/api\/me$/, R1.me],
  ['PATCH', /^\/api\/me$/, R1.updateMe],
  ['POST', /^\/api\/me\/password$/, R1.changePassword],
  ['GET', /^\/api\/accounts$/, R1.listAccounts],
  ['POST', /^\/api\/accounts$/, R1.createAccount],
  ['PATCH', /^\/api\/accounts\/([^/]+)$/, R1.updateAccount, ['id']],
  ['DELETE', /^\/api\/accounts\/([^/]+)$/, R1.archiveAccount, ['id']],
  ['GET', /^\/api\/categories$/, R1.listCategories],
  ['POST', /^\/api\/categories$/, R1.createCategory],
  ['PATCH', /^\/api\/categories\/([^/]+)$/, R1.updateCategory, ['id']],
  ['DELETE', /^\/api\/categories\/([^/]+)$/, R1.deleteCategory, ['id']],
  ['POST', /^\/api\/entries$/, R2.createEntry],
  ['GET', /^\/api\/entries$/, R2.listEntries],
  ['POST', /^\/api\/entries\/([^/]+)\/reverse$/, R2.reverseEntry, ['id']],
  ['GET', /^\/api\/summary$/, R2.summary],
  ['GET', /^\/api\/reports\/monthly$/, R2.reportMonthly],
  ['GET', /^\/api\/reports\/categories$/, R2.reportCategories],
  ['GET', /^\/api\/export\.csv$/, R2.exportCsv],
  ['GET', /^\/api\/budgets$/, R3.listBudgets],
  ['POST', /^\/api\/budgets$/, R3.saveBudget],
  ['DELETE', /^\/api\/budgets\/([^/]+)$/, R3.deleteBudget, ['id']],
  ['GET', /^\/api\/debts$/, R3.listDebts],
  ['POST', /^\/api\/debts$/, R3.createDebt],
  ['POST', /^\/api\/debts\/([^/]+)\/pay$/, R3.payInstallment, ['id']],
  ['DELETE', /^\/api\/debts\/([^/]+)$/, R3.deleteDebt, ['id']],
  ['GET', /^\/api\/goals$/, R3.listGoals],
  ['POST', /^\/api\/goals$/, R3.createGoal],
  ['POST', /^\/api\/goals\/([^/]+)\/contribute$/, R3.contributeGoal, ['id']],
  ['DELETE', /^\/api\/goals\/([^/]+)$/, R3.deleteGoal, ['id']],
  ['GET', /^\/api\/subs$/, R3.listSubs],
  ['POST', /^\/api\/subs$/, R3.createSub],
  ['PATCH', /^\/api\/subs\/([^/]+)$/, R3.updateSub, ['id']],
  ['POST', /^\/api\/subs\/([^/]+)\/pay$/, R3.paySub, ['id']],
  ['DELETE', /^\/api\/subs\/([^/]+)$/, R3.deleteSub, ['id']],
  ['GET', /^\/api\/alerts$/, R3.alerts],
  ['GET', /^\/api\/reports\/networth$/, R4.netWorth],
  ['GET', /^\/api\/reports\/cashflow$/, R4.cashflow],
  ['GET', /^\/api\/export\/accounts\.csv$/, R4.exportAccountsCsv],
  ['GET', /^\/api\/export\/planning\.csv$/, R4.exportPlanningCsv],
  ['GET', /^\/api\/export\/backup\.json$/, R4.exportJson],
  ['GET', /^\/api\/spaces$/, R5.listSpaces],
  ['POST', /^\/api\/spaces$/, R5.createSpace],
  ['PATCH', /^\/api\/spaces$/, R5.updateSpace],
  ['POST', /^\/api\/spaces\/([^/]+)\/switch$/, R5.switchSpace, ['id']],
  ['GET', /^\/api\/members$/, R5.listMembers],
  ['POST', /^\/api\/members$/, R5.addMember],
  ['PATCH', /^\/api\/members\/([^/]+)$/, R5.updateMember, ['userId']],
  ['DELETE', /^\/api\/members\/([^/]+)$/, R5.removeMember, ['userId']],
  ['POST', /^\/api\/import\/preview$/, R6.preview],
  ['POST', /^\/api\/import\/commit$/, R6.commit],
  ['GET', /^\/api\/import\/history$/, R6.history],
  ['GET', /^\/api\/devices$/, R7.listDevices],
  ['POST', /^\/api\/devices$/, R7.createDevice],
  ['DELETE', /^\/api\/devices\/([^/]+)$/, R7.revokeDevice, ['id']],
  ['POST', /^\/api\/bank\/sms$/, R7.ingest],
  ['GET', /^\/api\/sms\/inbox$/, R7.inbox],
  ['GET', /^\/api\/bank\/ingest-log$/, R7.ingestLog],
];

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    const pathname = url.pathname;

    if (pathname === '/api/health') {
      return C.json(res, 200, {
        ok: true,
        db: { type: C.db.kind, persistent: !!C.db.persistent },
        uptime_s: Math.round(process.uptime()),
        version: '1.0.0',
      });
    }

    if (pathname.startsWith('/api/')) {
      const method = req.method.toUpperCase();
      // viewers are read-only on every money endpoint
      if (method !== 'GET' && /^\/api\/(entries|accounts|categories|budgets|debts|goals|subs)/.test(pathname)) {
        const u = await C.currentUser(req);
        if (!u) return C.fail(res, 401, 'unauthorized');
        const role = await R5.roleFor(u.id, (await C.spaceFor(u)));
        if (role === 'viewer') return C.fail(res, 403, 'read_only');
      }
      let pathMatched = false;
      for (const [m, re, handler, names] of ROUTES) {
        const match = re.exec(pathname);
        if (!match) continue;
        pathMatched = true;
        if (m !== method) continue;
        req.params = {};
        if (names) names.forEach((n, i) => { req.params[n] = decodeURIComponent(match[i + 1]); });
        await handler(req, res);
        return;
      }
      return C.fail(res, pathMatched ? 405 : 404, pathMatched ? 'method_not_allowed' : 'not_found');
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405); res.end('method not allowed'); return;
    }
    serveStatic(req, res, pathname);
  } catch (err) {
    const msg = err && err.message ? err.message : 'server_error';
    if (/invalid json|body too large/.test(msg)) return C.fail(res, 400, msg.replace(/\s+/g, '_'));
    console.error('request failed', req.method, req.url, msg);
    C.fail(res, 500, 'server_error');
  } finally {
    if (process.env.LOG_REQUESTS) console.log(req.method, req.url, res.statusCode, Date.now() - started + 'ms');
  }
});

async function boot() {
  await C.initDb();
  server.listen(PORT, '0.0.0.0', () => {
    console.log('finance-os listening on ' + PORT + ' (db: ' + C.db.kind + ')');
  });
}

boot().catch((err) => {
  console.error('boot failed', err);
  process.exit(1);
});
