/* Is the box on? It says "on" every two seconds to two public MQTT servers; this page listens there and nowhere else,
   so it never knows, or contacts, the box itself. No word for five seconds means it is off. */
const TOPIC = 'sricloud-5a4aef61bf3c6a38/beat', LIMIT = 4500;
const HOSTS = window.__beatHosts || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const pack = (type, body) => { const n = []; let l = body.length; do { let d = l % 128; l = l >> 7; n.push(l ? d | 128 : d); } while (l); return new Uint8Array([type, ...n, ...body]); };

export function listen(onState) {
  let last = 0, since = 0, known = false, state = '', timer = 0, open = 0, links = [];
  const set = s => { if (s !== state) { state = s; onState(s); } };
  const judge = () => {
    clearTimeout(timer); if (document.hidden) return;
    const now = performance.now(), from = Math.max(last, since);
    if (last && now - last < LIMIT) set('on');
    else if (since && now - from >= LIMIT) set(known && navigator.onLine !== false ? 'off' : 'unknown');
    timer = setTimeout(judge, 200);
  };
  const connect = (url, tries = 0) => {
    const L = { ws: null, ping: 0, again: 0, dead: false }; let buf = new Uint8Array(0), ok = false;
    const retry = () => { clearInterval(L.ping); if (ok) { ok = false; open--; } if (!L.dead) L.again = setTimeout(() => { links = links.filter(x => x !== L); connect(url, tries + 1); }, Math.min(15000, 800 * 2 ** tries)); };
    links.push(L);
    try { L.ws = new WebSocket(url, 'mqtt'); } catch (e) { return retry(); }
    L.ws.binaryType = 'arraybuffer';
    L.ws.onopen = () => L.ws.send(pack(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('r' + Math.random().toString(36).slice(2, 14))]));
    L.ws.onclose = retry;
    L.ws.onmessage = e => {
      const a = new Uint8Array(e.data), j = new Uint8Array(buf.length + a.length); j.set(buf); j.set(a, buf.length); buf = j;
      for (;;) {
        let i = 1, mul = 1, len = 0, d; do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * mul; mul *= 128; } while (d & 128);
        if (buf.length < i + len) return;
        const h = buf[0], b = buf.slice(i, i + len); buf = buf.slice(i + len);
        if (h >> 4 === 2) { if (b[1]) { L.ws.close(); return; } tries = 0; L.ws.send(pack(0x82, [0, 1, ...str(TOPIC), 0])); L.ping = setInterval(() => L.ws.readyState === 1 && L.ws.send(new Uint8Array([0xC0, 0])), 20000); }
        else if (h >> 4 === 9) { ok = true; if (!open++) since = performance.now(); }
        else if (h >> 4 === 3) { const t = (b[0] << 8) | b[1]; if (dec.decode(b.slice(2, 2 + t)) === TOPIC && dec.decode(b.slice(2 + t + ((h & 6) ? 2 : 0))) === 'on') { known = true; if (!(h & 1)) { last = performance.now(); judge(); } } }   // the stored copy only proves that the box has reported before
      }
    };
  };
  const stop = () => { clearTimeout(timer); links.forEach(L => { L.dead = true; clearTimeout(L.again); clearInterval(L.ping); if (L.ws) { L.ws.onclose = L.ws.onmessage = null; try { L.ws.close(); } catch (e) { /* closed */ } } }); links = []; open = 0; };
  const start = () => { stop(); last = 0; since = 0; const t = performance.now(); HOSTS.forEach(u => connect(u)); setTimeout(() => { if (!since && !last && !document.hidden && performance.now() - t >= LIMIT) set('unknown'); }, LIMIT + 50); judge(); };
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  addEventListener('online', start); addEventListener('offline', () => set('unknown'));
  start();
}
