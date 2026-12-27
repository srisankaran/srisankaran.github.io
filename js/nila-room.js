/* The room at night, on the Nila page. One camera move, from the moon outside the window down to Nila on the desk, and it follows the scroll.
   The frames come in four rounds, each filling in between the last, so there is something to show almost at once. */
const D = document, R = D.documentElement, sec = D.querySelector('#name'), run = sec && sec.querySelector('.rm-run'), pin = sec && sec.querySelector('.rm-pin'), cv = sec && sec.querySelector('.rm-cv');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (run && pin && cv && !RM) {
  const V = '1', tall = matchMedia('(max-aspect-ratio: 9/10)').matches, set = tall ? 'p' : 'd', deck = R.classList.contains('deck');
  const g = cv.getContext('2d', { alpha: false }), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) };
  let N = 0, MOVE = [], src = [], bmp = new Map(), busy = new Set(), u = -1, want = 0, last = 0, raf = 0, shown = '', seen = false, W = 0, H = 0;

  const size = () => { const r = pin.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), cap = tall ? 1000 : 2200, w = Math.min(cap, Math.round(r.width * k)); if (!r.width) return; const h = Math.round(w * r.height / r.width); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; shown = ''; ask() } };
  /* only the frames near the present one are kept unpacked */
  const open = i => {
    if (!src[i] || bmp.has(i) || busy.has(i) || busy.size > 5) return; busy.add(i);
    const s = atob(src[i]), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k);
    createImageBitmap(new Blob([a], { type: 'image/webp' })).then(b => { busy.delete(i); bmp.set(i, b); ask() }, () => busy.delete(i))
  };
  const near = c => {
    const dir = want >= u ? 1 : -1, o = []; for (let k = 0; k <= 10; k++) { o.push(c + k * dir); if (k && k < 5) o.push(c - k * dir) }
    let n = 0; for (const i of o) { if (i < 0 || i >= N) continue; if (src[i] && !bmp.has(i)) { open(i); if (++n > 4) break } }
    if (bmp.size > 26) for (const [i, b] of bmp) if (Math.abs(i - c) > 14 && bmp.size > 18) { b.close(); bmp.delete(i) }
  };
  /* between two frames the nearer one is carried along the camera's own path, so slow scrolling is smooth too */
  const draw = () => {
    if (!N || !W) return; const x = clamp(u) * (N - 1), c = Math.round(x); near(c);
    let b = null, i = c; for (let k = 0; k < N; k++) { if (bmp.has(c - k)) { i = c - k; b = bmp.get(i); break } if (bmp.has(c + k)) { i = c + k; b = bmp.get(i); break } }
    if (!b) return; const f = clamp(x - i, -1.5, 1.5), m = MOVE[f < 0 ? Math.max(0, i - 1) : i] || [1, 0, 0], id = i + '|' + f.toFixed(2); if (id === shown) return; shown = id;
    const s = Math.pow(m[0], f), k0 = Math.max(W / b.width, H / b.height) * 1.012, k = k0 * s, w = b.width * k, h = b.height * k, lx = (w - W) / 2, ly = (h - H) / 2;
    g.imageSmoothingQuality = 'high'; g.drawImage(b, clamp(-lx + m[1] * f * b.width * k0, W - w, 0), clamp(-ly + m[2] * f * b.width * k0, H - h, 0), w, h); if (!pin.classList.contains('on')) pin.classList.add('on')
  };
  const words = () => {
    const a = 1 - sm(u, .10, .27), b = sm(u, .84, .97), st = pin.style;
    st.setProperty('--a', a.toFixed(3)); st.setProperty('--ay', (-(1 - a) * 7).toFixed(2) + 'vh'); st.setProperty('--b', b.toFixed(3)); st.setProperty('--by', ((1 - b) * 26).toFixed(1) + 'px'); pin.classList.toggle('past', a < .02)
  };
  const tick = t => {
    raf = 0; const dt = Math.min(60, t - last || 16); last = t;
    if (u < 0) u = want; const e = want - u, tau = deck ? 420 : 105; let d = e * (1 - Math.exp(-dt / tau)); if (deck) d = clamp(d, -dt * .00072, dt * .00072); u = Math.abs(e) < .0004 ? want : u + d;
    draw(); words(); if (u !== want && seen) ask()
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick) };
  /* the first and last bit of the run are held still, so each end has a moment to itself */
  const read = () => { const r = run.getBoundingClientRect(), p = pin.getBoundingClientRect(), q = clamp(-r.top / Math.max(1, r.height - p.height)); want = deck ? (q < .25 ? 0 : q < .75 ? .77 : 1) : clamp((q - .03) / .85); ask() };
  (deck ? D.body : window).addEventListener('scroll', () => { if (seen) read() }, { passive: true });
  new ResizeObserver(size).observe(pin); size();
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { last = 0; size(); read() } }, { rootMargin: '30% 0px' }).observe(run);

  let begun = false; const load = async () => {
    if (begun) return; begun = true; const lite = navigator.connection && navigator.connection.saveData;
    for (let k = 0; k < (lite ? 2 : 4); k++) { try { const m = (await import(`./nila-room-${set}${k}.js?v=${V}`)).default; N = m.n; MOVE = m.move || MOVE; for (const [i, s] of m.f) src[i] = s; shown = ''; read() } catch (e) { return } }
  };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); load() } }, { rootMargin: '160% 0px' }).observe(run);
}
