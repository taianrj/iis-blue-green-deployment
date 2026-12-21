'use strict';
// Stand-in for an IIS slot, used only when IIS Express is not installed. Usage: node standin-slot.js <folder> <port>
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const [folder, port] = process.argv.slice(2);
const read = name => fs.readFileSync(path.join(folder, name), 'utf8').trim();
const exists = name => fs.existsSync(path.join(folder, name));
let answers = 0;
let loaded = '';
http.createServer((req, res) => {
  const send = (status, text) => { res.writeHead(status, { 'content-type': 'text/plain', 'cache-control': 'no-cache' }); res.end(text); };
  try {
    if (exists('app_offline.htm')) { answers = 0; return send(503, 'offline'); }
    const seal = /pattern="\^([a-f0-9]{32})\$"/.exec(read('Web.config'));
    if (seal && req.headers['x-ab-seal'] !== seal[1]) return send(404, 'not found');
    const version = read('version.txt');
    if (version !== loaded) { loaded = version; answers = 0; }
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/warmup.ashx') {
      const broken = exists('broken.txt') || (exists('breaks-after.txt') && ++answers > Number(read('breaks-after.txt')));
      return send(broken ? 500 : 200, (broken ? 'broken ' : 'ready ') + version);
    }
    if (url.pathname === '/slow.ashx') return void setTimeout(() => send(200, 'finished on version ' + version), 1000 * Number(url.searchParams.get('seconds') || 5));
    send(200, 'version ' + version);
  } catch (error) { send(500, error.message); }
}).listen(Number(port), '127.0.0.1');
