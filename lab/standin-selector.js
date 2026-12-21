'use strict';
// Stand-in for Caddy, used only when caddy.exe is not informed. Usage: node standin-selector.js <stateFolder> <port> <portA> <portB>
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const [state, port, portA, portB] = process.argv.slice(2);
http.createServer((req, res) => {
  const slot = fs.existsSync(path.join(state, 'active-B')) ? 'B' : 'A';
  const target = { host: '127.0.0.1', port: slot === 'B' ? portB : portA, path: req.url, method: req.method, headers: req.headers };
  const upstream = http.request(target, answer => { res.writeHead(answer.statusCode, { ...answer.headers, 'x-ab-slot': slot }); answer.pipe(res); });
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  req.pipe(upstream);
}).listen(Number(port), '127.0.0.1');
