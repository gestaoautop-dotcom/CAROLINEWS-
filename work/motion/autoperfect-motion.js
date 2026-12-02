/* Timeline (8 s loop): rest → hand lifts the dirt shell → shell leaves → gleam on the clean paint → shell returns. */
(function () {
  const root = document.querySelector('[data-ap-motion]');
  if (!root) return;
  const scene = root.querySelector('.ap-scene');
  const shell = root.querySelector('.ap-shell');
  const gleam = root.querySelector('.ap-gleam');
  const canvas = root.querySelector('.ap-dust');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const LOOP = 8000;
  // Start pose: shell sits exactly over the clean car (measured from the source image).
  const START = { x: 1.06, y: 78.35, sx: 0.982, sy: 1.035 };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
  let parts = [], last = 0, raf = 0, visible = false, t0 = performance.now(), tiltX = 0, tiltY = 0;

  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = r.width * d; canvas.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function emit(n, w, h, yRel, spread) {
    for (let i = 0; i < n; i++) {
      parts.push({
        x: w * (0.52 + Math.random() * 0.45), y: h * (yRel + Math.random() * spread),
        vx: (Math.random() - .5) * 0.25, vy: 0.2 + Math.random() * 0.9,
        r: 0.4 + Math.random() * 1.6, life: 1, decay: 0.004 + Math.random() * 0.01,
        c: Math.random() < .7 ? '140,110,85' : '200,180,160'
      });
    }
  }
  function pose(p) {
    // returns shell transform for loop progress p (0..1)
    let x, y, sx, sy, rx = 0, rz = 0, op = 1, s = 1;
    const lift = ease(seg(p, .14, .44)), out = ease(seg(p, .44, .62)), back = ease(seg(p, .90, 1));
    x = lerp(START.x, 0, lift); y = lerp(START.y, 0, lift);
    sx = lerp(START.sx, 1, lift); sy = lerp(START.sy, 1, lift);
    rx = lerp(0, 7, lift) + lerp(0, 16, out); rz = lerp(0, -1.5, lift) + lerp(0, -4, out);
    y += lerp(0, -125, out); x += lerp(0, -3, out); s = lerp(1, .9, out);
    op = 1 - seg(p, .54, .62);
    if (p >= .9) { x = START.x; y = START.y - 6 * (1 - back); sx = START.sx; sy = START.sy; rx = rz = 0; s = 1; op = back; }
    // subtle tug before lifting
    if (p > .08 && p < .14) { const k = Math.sin(seg(p, .08, .14) * Math.PI); y -= k * 1.2; rx += k * 1.5; }
    return { x, y, sx, sy, rx, rz, op, s, lift, out };
  }
  function draw(now) {
    raf = 0;
    const p = ((now - t0) % LOOP) / LOOP;
    const q = pose(p);
    shell.style.transform = `perspective(1100px) translate(${q.x}%,${q.y}%) rotateX(${q.rx}deg) rotateZ(${q.rz}deg) scale(${q.sx * q.s},${q.sy * q.s})`;
    shell.style.opacity = q.op;
    // gleam sweeps the clean paint right after the shell leaves
    const g = seg(p, .58, .78);
    gleam.style.opacity = g > 0 && g < 1 ? Math.sin(g * Math.PI) : 0;
    gleam.style.backgroundPosition = `${lerp(120, -20, g)}% 0`;
    // slow camera push-in + pointer parallax
    const cam = 1 + 0.03 * Math.sin(p * Math.PI);
    scene.style.transform = `perspective(1400px) scale(${cam}) rotateY(${tiltX}deg) rotateX(${tiltY}deg)`;
    // dust: falls from the shell's lower edge while it lifts
    const w = canvas.clientWidth, h = canvas.clientHeight, dt = Math.min(48, now - last || 16) / 16; last = now;
    if (p > .14 && p < .6) emit(q.out > 0 ? 3 : 5, w, h, 0.34 + (q.y / 100) * 0.48, 0.12);
    ctx.clearRect(0, 0, w, h);
    parts = parts.filter(o => o.life > 0 && o.y < h);
    for (const o of parts) {
      o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 0.01 * dt; o.life -= o.decay * dt;
      ctx.fillStyle = `rgba(${o.c},${o.life * 0.8})`;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.283); ctx.fill();
    }
    if (visible) raf = requestAnimationFrame(draw);
  }
  function still() { // reduced motion: show the clean result
    shell.style.opacity = 0; gleam.style.opacity = 0; ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  function start() { if (reduce.matches) return still(); if (!raf) raf = requestAnimationFrame(draw); }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { size(); start(); } }, { threshold: .15 }).observe(root);
  addEventListener('resize', size, { passive: true });
  reduce.addEventListener && reduce.addEventListener('change', () => reduce.matches ? still() : start());
  root.addEventListener('pointermove', e => {
    const r = root.getBoundingClientRect();
    tiltX = ((e.clientX - r.left) / r.width - .5) * 4; tiltY = -((e.clientY - r.top) / r.height - .5) * 3;
  });
  root.addEventListener('pointerleave', () => { tiltX = tiltY = 0; });
})();
