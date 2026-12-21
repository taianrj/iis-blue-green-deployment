'use strict';
const http = require('node:http');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { setTimeout: wait } = require('node:timers/promises');

// The whole idea in one file: two versions, one selector, a switch under load and an automatic return.
const say = text => console.log('  ' + text);

async function demo() {
  const servers = [];
  const host = '127.0.0.1';
  async function listen(handler) {
    const server = http.createServer(handler);
    servers.push(server);
    server.listen(0, host);
    await once(server, 'listening');
    return server.address().port;
  }
  async function get(port, path = '/') {
    const res = await fetch('http://' + host + ':' + port + path, { signal: AbortSignal.timeout(3000) });
    const text = await res.text();
    assert.equal(res.status, 200);
    return text;
  }
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let started;
  const inFlight = new Promise(resolve => { started = resolve; });
  let broken = false;
  try {
    const slots = {};
    for (const id of ['A', 'B']) {
      slots[id] = await listen(async (req, res) => {
        if (req.url === '/slow') { started(); await gate; }
        if (id === 'B' && broken && req.url === '/health') res.statusCode = 503;
        res.end(id);
      });
    }
    let active = 'A';
    const front = await listen((req, res) => {
      const port = slots[active];
      const upstream = http.request({host, port, path: req.url, method: req.method}, response => {
        res.writeHead(response.statusCode);
        response.pipe(res);
      });
      upstream.on('error', () => { res.statusCode = 502; res.end(); });
      req.pipe(upstream);
    });
    async function publish(next, simulateFailure = false) {
      const previous = active;
      assert.equal(await get(slots[next], '/health'), next);
      active = next;
      try {
        broken = simulateFailure;
        for (let i = 0; i < 5; i++) {
          assert.equal(await get(front, '/health'), next);
          await wait(10);
        }
      } catch (error) {
        active = previous;
        assert.equal(await get(front, '/health'), previous);
        throw error;
      }
    }
    console.log('Version A is live. Version B is being warmed up.');
    const slow = get(front, '/slow');
    await Promise.race([inFlight, slow]);
    const clients = Promise.all(Array.from({length: 20}, async () => {
      for (let i = 0; i < 10; i++) assert.match(await get(front), /^[AB]$/);
    }));
    say('A long request started on A and 20 visitors are browsing.');
    await publish('B');
    assert.equal(await get(front), 'B');
    say('Traffic moved to B. The long request is still open on A.');
    release();
    assert.equal(await slow, 'A');
    say('The long request finished on A, where it started.');
    await publish('A');
    say('Rollback: traffic is on A again.');
    await assert.rejects(publish('B', true), {code: 'ERR_ASSERTION'});
    assert.equal(active, 'A');
    say('B was published with a defect. The check failed and traffic returned to A.');
    await assert.rejects(publish('B'), {code: 'ERR_ASSERTION'});
    assert.equal(await get(front), 'A');
    say('A new attempt with the same defect was refused before the switch.');
    await clients;
    console.log('OK. 200 requests during the switches, and none of them failed.');
  } finally {
    release();
    for (const s of servers) { s.close(); s.closeAllConnections(); }
  }
}
demo().catch(error => { console.error(error); process.exitCode = 1; });
