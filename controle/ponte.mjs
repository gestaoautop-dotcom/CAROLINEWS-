#!/usr/bin/env node
// Ponte do Controle TV: liga a página do celular a uma TV LG webOS.
// Uso: node ponte.mjs   (Node 18 ou mais novo, sem instalar mais nada)
// Funciona só dentro da rede de casa; nada passa pela internet.
import http from 'node:http';
import net from 'node:net';
import tls from 'node:tls';
import dgram from 'node:dgram';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT || 8090);
const PAGE_URL = 'https://carolinew.net/controle/';
const CONFIG = process.env.CONTROLE_CONFIG || path.join(os.homedir(), '.controle-tv.json');
const [WSS, WS] = (process.env.TV_PORTS || '3001,3000').split(',').map(Number);
const here = path.dirname(fileURLToPath(import.meta.url));

const isPrivate = ip => net.isIPv4(ip) &&
  /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- WebSocket mínimo (cliente) ----------
class Socket {
  constructor(url, { timeout = 5000 } = {}) {
    const u = new URL(url);
    const secure = u.protocol === 'wss:';
    this.buffer = Buffer.alloc(0);
    this.parts = [];
    this.closed = false;
    const options = { host: u.hostname, port: Number(u.port || (secure ? 443 : 80)) };
    // A TV usa certificado próprio. Só é aceito porque o endereço é da rede de casa.
    this.raw = secure ? tls.connect({ ...options, rejectUnauthorized: false }) : net.connect(options);
    this.raw.setNoDelay(true);
    this.raw.setKeepAlive(true, 20000);
    this.timer = setTimeout(() => this.finish(), timeout);
    this.raw.on(secure ? 'secureConnect' : 'connect', () => {
      this.raw.write(`GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\n` +
        `Connection: Upgrade\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\n` +
        'Sec-WebSocket-Version: 13\r\n\r\n');
    });
    this.raw.on('data', d => { this.buffer = Buffer.concat([this.buffer, d]); this.read(); });
    this.raw.on('error', () => this.finish());
    this.raw.on('close', () => this.finish());
  }
  read() {
    if (!this.open) {
      const end = this.buffer.indexOf('\r\n\r\n');
      if (end < 0) return;
      const ok = /^HTTP\/1\.1 101/.test(this.buffer.subarray(0, end).toString());
      this.buffer = this.buffer.subarray(end + 4);
      if (!ok) return this.finish();
      clearTimeout(this.timer);
      this.open = true;
      this.onopen?.();
    }
    while (!this.closed && this.buffer.length >= 2) {
      const b = this.buffer;
      const op = b[0] & 15;
      let size = b[1] & 127, at = 2;
      if (size === 126) { if (b.length < 4) return; size = b.readUInt16BE(2); at = 4; }
      else if (size === 127) { if (b.length < 10) return; size = Number(b.readBigUInt64BE(2)); at = 10; }
      if (size > 16e6) return this.finish();
      if (b.length < at + size) return;
      const data = b.subarray(at, at + size);
      this.buffer = b.subarray(at + size);
      if (op === 8) return this.finish();
      if (op === 9) { this.frame(10, data); continue; }
      if (op === 10) continue;
      this.parts.push(data);
      if (b[0] & 128) {
        const text = Buffer.concat(this.parts).toString();
        this.parts = [];
        this.onmessage?.(text);
      }
    }
  }
  frame(op, data) {
    if (this.closed) return;
    const n = data.length;
    let head;
    if (n < 126) head = Buffer.from([128 | op, 128 | n]);
    else if (n < 65536) { head = Buffer.alloc(4); head[0] = 128 | op; head[1] = 254; head.writeUInt16BE(n, 2); }
    else { head = Buffer.alloc(10); head[0] = 128 | op; head[1] = 255; head.writeBigUInt64BE(BigInt(n), 2); }
    const mask = crypto.randomBytes(4);
    const body = Buffer.from(data);
    for (let i = 0; i < n; i++) body[i] ^= mask[i & 3];
    this.raw.write(Buffer.concat([head, mask, body]));
  }
  send(text) { if (this.open) this.frame(1, Buffer.from(text)); }
  close() { this.onopen = this.onmessage = this.onclose = null; this.finish(); }
  finish() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.timer);
    this.raw.destroy();
    this.onclose?.();
  }
}

// ---------- Estado ----------
let saved = {};
try { saved = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch { /* primeira vez */ }
const save = () => fs.writeFileSync(CONFIG, JSON.stringify(saved, null, 2), { mode: 0o600 });

const state = {
  phase: 'idle', error: null, name: saved.name || null, ip: saved.ip || null,
  volume: null, muted: false, on: true, app: null, apps: [], inputs: [], found: [], searching: false,
};
const viewers = new Set();
let scheduled = false;
function change(patch) {
  Object.assign(state, patch);
  if (scheduled) return;
  scheduled = true;
  setImmediate(() => {
    scheduled = false;
    const line = `data: ${JSON.stringify(state)}\n\n`;
    for (const v of viewers) v.write(line);
  });
}

// ---------- TV ----------
let tv = null, pointer = null, pointerReady = false, queue = [], handlers = new Map(), count = 0;
let turn = 0, wakeUntil = 0;

const PERMISSIONS = ['LAUNCH', 'CLOSE', 'CONTROL_AUDIO', 'CONTROL_DISPLAY', 'CONTROL_INPUT_JOYSTICK',
  'CONTROL_INPUT_MEDIA_PLAYBACK', 'CONTROL_INPUT_TV', 'CONTROL_POWER', 'CONTROL_TV_SCREEN',
  'CONTROL_INPUT_TEXT', 'CONTROL_MOUSE_AND_KEYBOARD', 'READ_APP_STATUS', 'READ_CURRENT_CHANNEL',
  'READ_INPUT_DEVICE_LIST', 'READ_NETWORK_STATE', 'READ_RUNNING_APPS', 'READ_INSTALLED_APPS', 'READ_POWER_STATE'];

function drop() {
  turn++;
  tv?.close(); pointer?.close();
  tv = pointer = null;
  pointerReady = false;
  queue = [];
  handlers = new Map();
}

function connect(secure = true) {
  drop();
  if (!saved.ip) return change({ phase: 'idle' });
  const mine = turn;
  let opened = false, registered = false;
  change({ phase: Date.now() < wakeUntil ? 'waking' : 'connecting', error: null, volume: null, on: true });
  tv = new Socket(secure ? `wss://${saved.ip}:${WSS}/` : `ws://${saved.ip}:${WS}/`);
  const register = () => {
    if (registered || mine !== turn) return;
    registered = true;
    tv.send(JSON.stringify({
      id: 'register', type: 'register',
      payload: {
        forcePairing: false, pairingType: 'PROMPT', ...(saved.key && { 'client-key': saved.key }),
        manifest: { appVersion: '1.0', manifestVersion: 1, permissions: PERMISSIONS },
      },
    }));
  };
  tv.onopen = () => {
    opened = true;
    tv.send(JSON.stringify({ id: 'hello', type: 'hello', payload: {} }));
    setTimeout(register, 3000); // TVs que não respondem ao "hello"
  };
  tv.onmessage = text => {
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (m.type === 'hello') {
      return ask('system/getSystemInfo', {}, p => {
        if (p.modelName) { saved.name = `LG ${p.modelName}`; save(); change({ name: saved.name }); }
        register();
      });
    }
    if (m.id === 'register') return onRegister(m);
    handlers.get(m.id)?.(m.payload || {}, m);
  };
  tv.onclose = () => {
    if (mine !== turn) return;
    if (!opened && secure) return connect(false); // TVs antigas usam a porta sem criptografia
    lost();
  };
}

function lost() {
  const before = state.phase;
  drop();
  if (Date.now() < wakeUntil) {
    const mine = turn;
    wake();
    setTimeout(() => mine === turn && connect(), 1500);
    return;
  }
  const error = wakeUntil ? 'wake' : before === 'pairing' ? 'pairing' : before === 'connected' ? null : 'unreachable';
  wakeUntil = 0;
  change({ phase: error ? 'failed' : 'idle', error });
}

function onRegister(m) {
  if (m.type === 'registered') {
    if (m.payload?.['client-key']) { saved.key = m.payload['client-key']; save(); }
    wakeUntil = 0;
    change({ phase: 'connected', error: null });
    openPointer();
    load();
  } else if (m.type === 'error') {
    if (Date.now() < wakeUntil) return lost(); // ainda está ligando
    drop();
    change({ phase: 'failed', error: saved.key ? 'key' : 'pairing' });
  } else if (m.payload?.pairingType === 'PROMPT') change({ phase: 'pairing' });
}

function ask(uri, payload = {}, handler, subscribe = false) {
  const id = `r${++count}`;
  if (handler) handlers.set(id, (p, m) => { if (!subscribe) handlers.delete(id); handler(p, m); });
  tv?.send(JSON.stringify({ id, type: subscribe ? 'subscribe' : 'request', uri: `ssap://${uri}`, payload }));
}

function openPointer() {
  ask('com.webos.service.networkinput/getPointerInputSocket', {}, p => {
    if (!p.socketPath) return;
    const u = new URL(p.socketPath);
    u.hostname = saved.ip; // nunca sai da TV escolhida
    const p2 = pointer = new Socket(u.href);
    p2.onopen = () => { pointerReady = true; queue.forEach(c => p2.send(c)); queue = []; };
    p2.onclose = () => { pointer = null; pointerReady = false; };
  });
}

function point(command, keep = true) {
  if (state.phase !== 'connected') return resume();
  if (pointerReady) return pointer.send(command);
  if (keep && queue.length < 5) queue.push(command);
  if (!pointer) openPointer();
}

function resume() { if (['idle', 'failed'].includes(state.phase)) connect(); }

function load() {
  ask('audio/getVolume', {}, p => {
    const s = p.volumeStatus || p;
    const muted = s.muteStatus ?? s.muted ?? s.mute;
    change({ ...(Number.isFinite(s.volume) && { volume: s.volume }), ...(typeof muted === 'boolean' && { muted }) });
  }, true);
  ask('com.webos.service.tvpower/power/getPowerState', {}, p => {
    if (p.state) change({ on: !['Power Off', 'Suspend', 'Active Standby'].includes(p.state) });
  }, true);
  ask('com.webos.applicationManager/getForegroundAppInfo', {}, p => { if (p.appId) change({ app: p.appId }); }, true);
  ask('com.webos.applicationManager/listLaunchPoints', {}, p => {
    const seen = new Set();
    change({ apps: (p.launchPoints || []).filter(a => a.id && a.title && !seen.has(a.id) && seen.add(a.id))
      .map(a => ({ id: a.id, title: a.title })) });
  });
  ask('tv/getExternalInputList', {}, p =>
    change({ inputs: (p.devices || []).map(d => ({ id: d.id, title: d.label || d.id })) }));
  ask('com.webos.service.connectionmanager/getinfo', {}, p => {
    const macs = [p.wiredInfo, p.wifiInfo].map(i => i?.macAddress).filter(Boolean);
    if (macs.length) { saved.macs = macs; save(); }
  });
}

function wake() {
  for (const mac of saved.macs || []) {
    const bytes = Buffer.from(mac.replace(/[^0-9a-f]/gi, ''), 'hex');
    if (bytes.length !== 6) continue;
    const packet = Buffer.concat([Buffer.alloc(6, 255), ...Array(16).fill(bytes)]);
    const s = dgram.createSocket('udp4');
    s.on('error', () => s.close());
    s.bind(() => {
      s.setBroadcast(true);
      const subnet = saved.ip.replace(/\d+$/, '255');
      for (const to of ['255.255.255.255', subnet, saved.ip]) s.send(packet, 9, to, () => {});
      setTimeout(() => { try { s.close(); } catch { /* já fechou */ } }, 500);
    });
  }
}

async function power() {
  if (state.phase === 'connected' && state.on) {
    ask('system/turnOff');
    return change({ on: false });
  }
  if (!saved.ip) return;
  if (state.phase === 'connected') { ask('system/turnOn'); await wait(300); }
  if (!saved.macs) return connect();
  wake();
  wakeUntil = Date.now() + 25000;
  connect();
}

// ---------- Procurar a TV ----------
const lanAddresses = () => Object.values(os.networkInterfaces()).flat()
  .filter(i => i.family === 'IPv4' && !i.internal && isPrivate(i.address)).map(i => i.address);

function portOpen(ip, port) {
  return new Promise(done => {
    const s = net.connect({ host: ip, port });
    const end = ok => { s.destroy(); done(ok); };
    s.setTimeout(900, () => end(false));
    s.on('connect', () => end(true));
    s.on('error', () => end(false));
  });
}

function identify(ip, secure) {
  return new Promise(done => {
    const s = new Socket(secure ? `wss://${ip}:${WSS}/` : `ws://${ip}:${WS}/`, { timeout: 3000 });
    const end = name => { clearTimeout(limit); s.close(); done(name && { ip, name }); };
    let isTV = false;
    const limit = setTimeout(() => end(isTV && 'TV LG'), 4000);
    s.onopen = () => s.send(JSON.stringify({ id: 'hello', type: 'hello', payload: {} }));
    s.onclose = () => end(null);
    s.onmessage = text => {
      let m;
      try { m = JSON.parse(text); } catch { return; }
      if (m.type === 'hello') {
        isTV = true;
        s.send(JSON.stringify({ id: 'info', type: 'request', uri: 'ssap://system/getSystemInfo', payload: {} }));
      } else if (m.id === 'info') end(m.payload?.modelName ? `LG ${m.payload.modelName}` : 'TV LG');
    };
  });
}

async function find() {
  if (state.searching) return;
  change({ searching: true, found: [] });
  const own = lanAddresses();
  const hosts = process.env.TV_HOSTS ? process.env.TV_HOSTS.split(',')
    : [...new Set(own.map(a => a.replace(/\d+$/, '')))].flatMap(p => Array.from({ length: 254 }, (_, i) => p + (i + 1)))
      .filter(h => !own.includes(h));
  const worker = async () => {
    for (let ip; (ip = hosts.shift());) {
      const secure = await portOpen(ip, WSS);
      if (!secure && !(await portOpen(ip, WS))) continue;
      const hit = await identify(ip, secure);
      if (hit) change({ found: [...state.found, hit] });
    }
  };
  await Promise.all(Array.from({ length: 64 }, worker));
  change({ searching: false });
}

// ---------- Comandos da página ----------
const KEYS = new Set(['UP', 'DOWN', 'LEFT', 'RIGHT', 'ENTER', 'HOME', 'BACK', 'EXIT', 'MENU', 'GUIDE', 'LIST',
  'CHANNELUP', 'CHANNELDOWN', 'VOLUMEUP', 'VOLUMEDOWN', 'PLAY', 'PAUSE', 'RED', 'GREEN', 'YELLOW', 'BLUE',
  'SCREEN_REMOTE', 'LIVE_ZOOM', 'MAGNIFIER_ZOOM', 'NETFLIX', 'AMAZON', ...'0123456789']);
const int = v => Math.max(-500, Math.min(500, Math.round(Number(v) || 0)));

const commands = {
  key: c => KEYS.has(c.k) && point(`type:button\nname:${c.k}\n\n`),
  move: c => point(`type:move\ndx:${int(c.dx)}\ndy:${int(c.dy)}\ndown:0\n\n`, false),
  scroll: c => point(`type:scroll\ndx:0\ndy:${int(c.dy)}\n\n`, false),
  click: () => point('type:click\n\n'),
  mute: () => {
    if (state.phase !== 'connected') return resume();
    change({ muted: !state.muted });
    ask('audio/setMute', { mute: state.muted });
  },
  text: c => c.v && ask('com.webos.service.ime/insertText', { text: String(c.v).slice(0, 500), replace: 0 }),
  del: () => ask('com.webos.service.ime/deleteCharacters', { count: 1 }),
  enter: () => ask('com.webos.service.ime/sendEnterKey'),
  app: c => ask('system.launcher/launch', { id: String(c.id) }),
  input: c => ask('tv/switchInput', { inputId: String(c.id) }),
  power, find, connect: () => connect(),
  pair: () => { delete saved.key; save(); connect(); },
  use: c => {
    if (!isPrivate(c.ip)) return;
    if (c.ip !== saved.ip) saved = { ip: c.ip, name: String(c.name || 'TV LG').slice(0, 60) };
    save();
    change({ ip: saved.ip, name: saved.name, apps: [], inputs: [] });
    connect();
  },
};

// ---------- Servidor da página ----------
async function page() {
  const local = path.join(here, 'index.html');
  if (fs.existsSync(local)) return fs.readFileSync(local);
  const r = await fetch(PAGE_URL);
  if (!r.ok) throw new Error(`a página respondeu ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

// Recusa nomes de domínio: impede que outro site use o seu navegador para chegar aqui.
const goodHost = h => {
  const name = (h || '').replace(/:\d+$/, '');
  return name === 'localhost' || name.endsWith('.local') || isPrivate(name);
};

const server = http.createServer(async (req, res) => {
  const end = (code, body = '', type = 'text/plain; charset=utf-8') => {
    res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' });
    res.end(body);
  };
  if (!goodHost(req.headers.host)) return end(403);
  const route = `${req.method} ${req.url.split('?')[0]}`;
  if (route === 'GET /') {
    try { return end(200, await page(), 'text/html; charset=utf-8'); }
    catch (e) { return end(502, `Não consegui abrir a página: ${e.message}`); }
  }
  if (route === 'GET /api/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
    res.write(`data: ${JSON.stringify(state)}\n\n`);
    viewers.add(res);
    const beat = setInterval(() => res.write(':\n\n'), 20000);
    req.on('close', () => { clearInterval(beat); viewers.delete(res); });
    if (state.phase === 'idle' && saved.ip) connect();
    return;
  }
  if (route === 'POST /api/cmd') {
    // Exigir JSON obriga outros sites a pedir uma permissão que aqui nunca é dada.
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return end(415);
    let body = '';
    for await (const part of req) { body += part; if (body.length > 5000) return end(413); }
    let c;
    try { c = JSON.parse(body); } catch { return end(400); }
    if (!c || !Object.hasOwn(commands, c.t)) return end(400);
    end(204);
    try { await commands[c.t](c); } catch (e) { console.error('Erro:', e.message); }
    return;
  }
  end(404);
});

server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `A porta ${PORT} já está em uso. A ponte já deve estar aberta.` : e.message);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log('\nPonte do Controle TV ligada. No celular, no mesmo Wi-Fi, abra:\n');
  for (const a of lanAddresses()) console.log(`   http://${a}:${PORT}`);
  console.log('\nDeixe esta janela aberta. Para parar: Ctrl + C.\n');
});
