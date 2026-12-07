const CONTACT_EMAIL = 'howellsayson@gmail.com';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const ease = t => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

$('year').textContent = new Date().getFullYear();

// ---------- Light / dark mode ----------
const themeBtn = $('theme');
const setTheme = theme => {
  root.dataset.theme = theme;
  $('favicon').href = `img/favicon-${theme}.svg`;
  $('themeColor').content = theme === 'dark' ? '#03050b' : '#ffffff';
  themeBtn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
};
setTheme(root.dataset.theme);
themeBtn.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('theme', next); } catch (e) {}
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  let saved;
  try { saved = localStorage.getItem('theme'); } catch (err) {}
  if (!saved) setTheme(e.matches ? 'dark' : 'light');
});

// ---------- Menu, copy email, contact form ----------
const burger = $('burger');
const nav = $('nav');
const setMenu = open => {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
};
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

$('copy').addEventListener('click', async e => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Copied'; }
  catch (err) { btn.textContent = 'Select the address to copy'; }
  setTimeout(() => { btn.textContent = 'Copy email'; }, 2200);
});

$('form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const subject = `Project enquiry from ${f.get('name')}`;
  const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
  location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

// ---------- Reveals and scrambled kicker ----------
if (!still && 'IntersectionObserver' in window) {
  root.classList.add('js');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  document.querySelectorAll('[data-scramble]').forEach(el => {
    const text = el.textContent;
    const glyphs = '01<>/{}[]#*+=';
    let n = 0;
    const timer = setInterval(() => {
      n += 1;
      el.textContent = [...text].map((c, i) => (i < n || c === ' ' ? c : glyphs[(i * 7 + n) % glyphs.length])).join('');
      if (n >= text.length) clearInterval(timer);
    }, 35);
  });
}

// ---------- Finished work: rotating screenshots ----------
if (!still) {
  document.querySelectorAll('.shot').forEach((box, k) => {
    const imgs = box.querySelectorAll('img');
    let i = 0;
    setTimeout(() => setInterval(() => {
      if (box.matches(':hover')) return;
      imgs[i].classList.remove('on');
      i = (i + 1) % imgs.length;
      imgs[i].classList.add('on');
    }, 3200), k * 500);
  });
}

// ---------- Scroll helpers ----------
// How far through a tall section we are, 0 to 1
const progress = section => {
  const r = section.getBoundingClientRect();
  return clamp(-r.top / Math.max(r.height - innerHeight, 1));
};
const onScreen = el => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight;
};

// ---------- Canvas helpers ----------
const fit = canvas => {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
};
// Fixed pseudo-random numbers so the scenes look the same on every visit
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- Hero: a black hole that swallows busywork ----------
const home = $('home'), hole = $('hole'), heroCopy = $('heroCopy');
const small = innerWidth < 720;
const disk = Array.from({ length: small ? 2200 : 5200 }, () => {
  const r = 1.35 + Math.pow(rnd(), 1.8) * 2.6;
  return { r, a: rnd() * Math.PI * 2, s: 0.9 / Math.pow(r, 1.5), size: rnd() * 1.8 + 0.6, wob: (rnd() - 0.5) * 0.09 };
});
const stars = Array.from({ length: small ? 90 : 220 }, () => ({ x: rnd(), y: rnd(), z: rnd() }));
// Tasks spiral in; each one comes back out finished
const JOBS = [
  ['Supplier invoice', 'Invoice filed'], ['New email', 'Reply drafted'], ['Stock request', 'Purchase drafted'],
  ['Payroll week', 'Payslips ready'], ['Access request', 'Sent for approval'], ['Weekly figures', 'Report written'],
];
const jobs = JOBS.map(([from, to], i) => ({ from, to, r: 1.25 + i * 0.4, a: i * 2.4 }));
const results = [{ text: JOBS[5][1], age: 1.1, side: 1 }];
const mark = new Image();
mark.src = 'img/mark-dark.svg';        // white, for dark backgrounds
const markDay = new Image();
markDay.src = 'img/mark-light.svg';    // navy, for the light page
const day = () => root.dataset.theme === 'light';
let swallowed = 0, flare = 0;

const chip = (ctx, text, x, y, done, alpha, size) => {
  ctx.globalAlpha = alpha;
  ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
  const label = done ? `✓  ${text}` : text;
  const dotted = day() && !done;
  const cw = ctx.measureText(label).width + size * (dotted ? 3.1 : 2), ch = size * 2.5;
  ctx.fillStyle = done ? '#5bb8e8' : day() ? '#ffffff' : 'rgba(13, 22, 40, .88)';
  ctx.strokeStyle = done ? '#5bb8e8' : day() ? 'rgba(20, 40, 75, .25)' : 'rgba(190, 228, 252, .45)';
  ctx.lineWidth = 1;
  if (day()) { ctx.shadowColor = 'rgba(20, 40, 75, .16)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7; }
  ctx.beginPath(); ctx.roundRect(x - cw / 2, y - ch / 2, cw, ch, ch / 2); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.stroke();
  ctx.fillStyle = done ? '#04101f' : day() ? '#14284b' : '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + (dotted ? size * 0.55 : 0), y + 0.5);
  if (dotted) {
    ctx.fillStyle = '#5bb8e8';
    ctx.beginPath(); ctx.arc(x - cw / 2 + size * 1.15, y, size * 0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const pointer = { x: 0, y: 0 };
addEventListener('pointermove', e => {
  pointer.x = e.clientX / innerWidth - 0.5;
  pointer.y = e.clientY / innerHeight - 0.5;
}, { passive: true });

// Night: the particle disk of a black hole
const drawDisk = (ctx, w, h, cx, cy, R, k, dt) => {
  ctx.fillStyle = '#fff';
  stars.forEach(s => {
    const dx = (s.x * w - cx) * (1 + k * s.z), dy = (s.y * h - cy) * (1 + k * s.z);
    ctx.globalAlpha = 0.2 + s.z * 0.6;
    ctx.fillRect(cx + dx, cy + dy, 1.2, 1.2);
  });
  ctx.globalAlpha = 1;

  const glow = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 3);
  glow.addColorStop(0, 'rgba(91, 184, 232, .10)');
  glow.addColorStop(1, 'rgba(91, 184, 232, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const tilt = -0.09, cos = Math.cos(tilt), sin = Math.sin(tilt);
  const dot = (x, y, size, color, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(cx + x * cos - y * sin, cy + x * sin + y * cos, size, size);
  };
  // Soft streaks of light under the particles so the disk reads as one glowing band
  const streaks = (from, to, lensed) => {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = Math.max(R * 0.07, 2);
    for (let n = 0; n < 12; n++) {
      const r = R * (1.4 + n * 0.17);
      ctx.strokeStyle = `rgba(${n < 4 ? '205, 235, 255' : '91, 184, 232'}, ${0.11 - n * 0.0075})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.17, tilt, from, to); ctx.stroke();
    }
    if (!lensed) return;
    for (let n = 0; n < 6; n++) {
      ctx.strokeStyle = `rgba(190, 228, 252, ${0.16 - n * 0.024})`;
      ctx.beginPath(); ctx.arc(cx, cy, R * (1.08 + n * 0.075), Math.PI + tilt, Math.PI * 2 + tilt); ctx.stroke();
    }
  };
  streaks(Math.PI, Math.PI * 2, true);   // far side and the bent light above
  const front = [];
  ctx.globalCompositeOperation = 'lighter';
  disk.forEach(d => {
    d.a += d.s * dt;
    const x = Math.cos(d.a) * d.r * R, z = Math.sin(d.a) * d.r;
    const y = (z * 0.17 + d.wob) * R;
    const color = d.r < 1.9 ? '#ffffff' : d.r < 2.7 ? '#bfe6fb' : '#5bb8e8';
    const alpha = clamp(1.15 - (d.r - 1.35) / 2.9, 0.15, 0.9);
    if (z >= 0) { front.push([x, y, d.size, color, alpha]); return; }
    dot(x, y, d.size, color, alpha * 0.55);
    // Light from the far side bends over and under the hole
    const bend = R * (1.07 + (d.r - 1.35) * 0.2);
    if (Math.abs(x) < bend) {
      const arc = Math.sqrt(bend * bend - x * x);
      dot(x, -arc, d.size, color, alpha * 0.8);
      if (d.r < 2) dot(x * 0.96, arc * 0.96, d.size * 0.8, color, alpha * 0.3);
    }
  });

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(220, 242, 255, .85)';
  ctx.lineWidth = Math.max(R * 0.016, 1);
  ctx.shadowColor = '#5bb8e8'; ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.01, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;

  streaks(0, Math.PI, false);            // near side passes in front of the hole
  front.forEach(f => dot(...f));
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
};

// Day: a solid 3D AI at work. Documents circle in, finished work stacks up in four places
const OUTPUTS = [['Records', -2.5], ['Approvals', -0.65], ['Replies', 0.65], ['Reports', 2.5]];   // angle round the core
let turned = 0;
const drawCore = (ctx, cx, cy, R, dt, fade) => {
  turned += dt;
  const s = makeScene(ctx, {
    yaw: -0.45 + Math.sin(turned * 0.22) * 0.3 + pointer.x * 0.55,
    pitch: 0.5 + pointer.y * 0.22,
    scale: R * 1.02, cx, cy, at: [0, 0.1, 0],
  });

  // Floor: a tiled plane that fades with distance, then soft shadows
  for (let n = -5; n <= 5; n++) {
    for (let m = -5; m < 5; m++) {
      const fall = 1 - Math.hypot(n, m + 0.5) / 5.6;
      if (fall <= 0) continue;
      const color = `rgba(31, 111, 208, ${(fall * 0.3).toFixed(3)})`;
      s.line([n * 0.8, -1.46, m * 0.8], [n * 0.8, -1.46, (m + 1) * 0.8], color, 0.02, -4);
      s.line([m * 0.8, -1.46, n * 0.8], [(m + 1) * 0.8, -1.46, n * 0.8], color, 0.02, -4);
    }
  }
  s.draw();
  const shade = (x, z, r) => {
    const [px, py, , k] = s.project(x, -1.45, z);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * k);
    g.addColorStop(0, 'rgba(20, 40, 75, .20)'); g.addColorStop(1, 'rgba(20, 40, 75, 0)');
    ctx.save(); ctx.translate(px, py); ctx.scale(1, 0.5); ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.fill(); ctx.restore();
  };
  shade(0, 0, 2.8);
  OUTPUTS.forEach(([, a]) => shade(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 1.1));

  // Measured circles and a track out to each destination
  [[2.1, 'rgba(31, 111, 208, .45)'], [3.5, 'rgba(31, 111, 208, .22)']].forEach(([r, color]) => {
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU, b = (i + 0.7) / 60 * TAU;
      s.line([Math.cos(a) * r, -1.45, Math.sin(a) * r], [Math.cos(b) * r, -1.45, Math.sin(b) * r], color, 0.025, -3);
    }
  });
  OUTPUTS.forEach(([, a], n) => {
    const x = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1;
    const ox = -Math.sin(a) * 0.17, oz = Math.cos(a) * 0.17;
    [1, -1].forEach(side => s.line([ox * side, -1.42, oz * side], [x + ox * side, -1.42, z + oz * side], '#7fb0e6', 0.045, -2));
    const t = (turned * 0.4 + n * 0.27) % 1;
    [t, (t + 0.5) % 1].forEach(at => s.box(x * at, -1.45, z * at, 0.24, 0.16, 0.24, SKY, -1, 0, -a));
  });
  s.draw();

  // The processor the AI stands on
  s.box(0, -1.45, 0, 2.7, 0.25, 2.7, SLATE, 0);
  [-0.8, -0.27, 0.27, 0.8].forEach(o => [-1.5, 1.5].forEach(side => {
    s.box(o, -1.45, side, 0.22, 0.12, 0.34, NAVY, 0);
    s.box(side, -1.45, o, 0.34, 0.12, 0.22, NAVY, 0);
  }));
  s.box(0, -1.2, 0, 2.1, 0.32, 2.1, NAVY, 1);
  s.box(0, -0.88, 0, 1.5, 0.16, 1.5, SKY, 2);
  s.draw();

  // Destinations: stacks of finished work that keep growing
  const towers = near => OUTPUTS.forEach(([, a], n) => {
    const x = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1;
    if ((z >= 0) !== near) return;
    s.box(x, -1.45, z, 0.95, 0.18, 0.95, NAVY);
    const high = 2 + (Math.floor(turned * 0.8) + n) % 3;
    for (let i = 0; i < high; i++) s.box(x, -1.24 + i * 0.2, z, 0.7, 0.15, 0.7, SKY);
  });
  // Documents on their way in
  const papers = near => jobs.forEach((job, n) => {
    const x = Math.cos(job.a) * job.r * 0.95, z = Math.sin(job.a) * job.r * 0.95;
    if ((z >= 0) !== near || job.r > 3.1) return;
    const y = 0.15 + Math.sin(turned * 1.6 + n * 2) * 0.12;
    const size = clamp((job.r - 0.6) / 1.2);
    s.box(x, y, z, 0.62 * size, 0.07, 0.8 * size, PAPER, 1, 0, job.a);
    s.box(x, y + 0.07, z, 0.4 * size, 0.02, 0.1 * size, SKY, 2, 1, job.a);
  });

  towers(false); papers(false); s.draw();

  // The AI itself: a turning cube with the Hartwell mark
  const lift = Math.sin(turned * 1.3) * 0.08;
  const scan = -0.35 + lift + (Math.sin(turned * 1.7) + 1) * 0.68;
  const ring = near => {
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU, b = (i + 1) / 48 * TAU;
      if ((Math.sin((a + b) / 2) >= 0) !== near) continue;
      s.line([Math.cos(a) * 1.3, scan, Math.sin(a) * 1.3], [Math.cos(b) * 1.3, scan, Math.sin(b) * 1.3], '#2f8fe0', 0.05, near ? 2 : 0);
    }
  };
  const bits = near => {
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4 + turned * (0.12 + (i % 3) * 0.05), r = 1.7 + (i % 5) * 0.45;
      const z = Math.sin(a) * r;
      if ((z >= 0) !== near) continue;
      const size = 0.08 + (i % 4) * 0.035;
      s.box(Math.cos(a) * r, -0.4 + ((i * 0.37 + turned * 0.12) % 2.6), z, size, size, size, i % 3 ? SKY : NAVY, 1, 0, turned + i);
    }
  };
  ring(false); bits(false); s.draw();
  s.box(0, -0.4 + lift, 0, 1.35, 1.35, 1.35, NAVY, 1, 0, turned * 0.5);
  s.draw();
  if (mark.complete && mark.naturalWidth) {
    const [px, py, , k] = s.project(0, 0.27 + lift, 0);
    const mh = k * 0.95 * (1 + flare * 0.12), mw = mh * 164 / 186;
    ctx.shadowColor = '#5bb8e8'; ctx.shadowBlur = 10 + flare * 30;
    ctx.drawImage(mark, px - mw / 2, py - mh / 2, mw, mh);
    ctx.shadowBlur = 0;
  }
  ring(true); towers(true); papers(true); bits(true);
  // Finished pieces rising out of the top
  results.forEach(out => {
    const rise = 1 - Math.pow(1 - clamp(out.age / 3.2), 3);
    s.box(out.side * rise * 0.9, 1 + rise * 1.15, 0, 0.34, 0.34, 0.34, SKY, 3, 0, out.age * 2);
  });
  s.draw();

  ctx.globalAlpha = R < 80 ? 0 : fade;   // phones are too small for name tags
  const text = 13;
  ctx.font = `600 ${text}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  OUTPUTS.forEach(([name, a]) => {
    const [px, py] = s.project(Math.cos(a) * 3.1, -0.08, Math.sin(a) * 3.1);
    const tw = ctx.measureText(name).width + text * 1.6, th = text * 2;
    ctx.fillStyle = '#14284b';
    ctx.beginPath(); ctx.roundRect(px - tw / 2, py - th / 2, tw, th, 6); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(name, px, py + 0.5);
  });
  ctx.globalAlpha = 1;
  return s;
};

const drawHole = (dt, first) => {
  const p = still ? 0 : progress(home);
  const { ctx, w, h } = fit(hole);
  const light = day();
  if (light) ctx.clearRect(0, 0, w, h);
  else {
    ctx.fillStyle = first ? '#03050b' : 'rgba(3, 5, 11, .42)';   // leftover light makes motion trails
    ctx.fillRect(0, 0, w, h);
  }

  const k = ease(p);
  const wide = w > 960;
  const cx = lerp(wide ? w * (light ? 0.72 : 0.69) : w * 0.5, w * 0.5, k) + pointer.x * 18;
  const cy = lerp(wide ? h * 0.52 : h * 0.29, h * (light ? 0.43 : 0.5), k) + pointer.y * 12;
  const R = Math.min(w, h) * (wide ? 0.135 : 0.15) * (1 + k * k * (light ? 1.5 : 5));

  flare = Math.max(flare - dt * 1.5, 0);
  let scene = null;
  if (light) scene = drawCore(ctx, cx, cy, R, dt, clamp(1 - p * 3));
  else drawDisk(ctx, w, h, cx, cy, R, k, dt);

  // The Hartwell mark sits in the middle as the AI
  if (!light && mark.complete && mark.naturalWidth) {
    const mh = R * 0.92 * (1 + flare * 0.1), mw = mh * 164 / 186;
    ctx.shadowColor = '#5bb8e8';
    ctx.shadowBlur = 14 + flare * 36;
    ctx.drawImage(mark, cx - mw / 2, cy - mh / 2, mw, mh);
    ctx.shadowBlur = 0;
  }

  const size = wide ? 13 : 11;
  const fade = clamp(1 - p * 3);
  const keep = (v, pad) => clamp(v, pad, w - pad);
  jobs.forEach(job => {
    job.r -= dt * 0.2;
    job.a += dt * 0.75 / Math.pow(Math.max(job.r, 1), 1.3);
    if (job.r <= 0.75) {
      job.r += 2.4;
      flare = 1;
      swallowed += 1;
      results.push({ text: job.to, age: 0, side: swallowed % 2 ? -1 : 1 });
    }
    const depth = Math.sin(job.a);
    const [x, y] = light
      ? scene.project(Math.cos(job.a) * job.r * 0.95, 0.65, Math.sin(job.a) * job.r * 0.95)
      : [cx + Math.cos(job.a) * job.r * R, cy + depth * job.r * R * 0.4];
    // Shrink and fade as it is pulled in; hide while it passes behind the hole
    const near = clamp((job.r - 0.75) / 0.6);
    const behind = depth < 0 && Math.hypot(x - cx, y - cy) < R * 1.2;
    const born = clamp((3.15 - job.r) / 0.35);
    if (!behind) chip(ctx, job.from, keep(x, 70), y, false, near * born * fade, size * (0.75 + near * 0.25));
  });
  for (let i = results.length - 1; i >= 0; i--) {
    const out = results[i];
    out.age += dt;
    const t = out.age / 3.2;
    if (t >= 1) { results.splice(i, 1); continue; }
    const rise = 1 - Math.pow(1 - t, 3);
    const x = cx + out.side * rise * R * 0.9;
    const y = cy - R * (light ? 1.5 + rise * 1.2 : 0.9 + rise * 1.7);
    chip(ctx, out.text, keep(x, 80), y, true, Math.min(t * 6, 1 - (t - 0.7) / 0.3, 1) * fade, size);
  }

  heroCopy.style.opacity = clamp(1 - p * 2.4);
  heroCopy.style.visibility = p > 0.45 ? 'hidden' : 'visible';
  $('deep1').style.opacity = clamp(Math.min(p - 0.4, 0.66 - p) / 0.07);
  $('deep2').style.opacity = clamp(Math.min(p - 0.68, 0.97 - p) / 0.07);
};

// ---------- Approach: words light up ----------
const about = $('about'), manifesto = $('manifesto');
manifesto.innerHTML = manifesto.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
const words = [...manifesto.children];
const drawWords = () => {
  const lit = clamp(progress(about) * 1.8 + 0.15) * words.length;
  words.forEach((w, i) => { w.style.opacity = clamp(lit - i, 0.26, 1); });
};

// ---------- A small 3D engine: shaded boxes, lines and labels ----------
// x runs right, y up, z towards the viewer
const TAU = Math.PI * 2;
const SKY = [91, 184, 232], NAVY = [38, 68, 122], SLATE = [30, 42, 68], PAPER = [238, 242, 248], DEEP = [20, 29, 50];
const LIGHT = [0.38, 0.84, 0.39];
const DAY_TONES = new Map([[NAVY, [36, 70, 132]], [SLATE, [214, 224, 240]], [DEEP, [228, 235, 246]], [PAPER, [252, 253, 255]]]);
const FACES = [
  [[0, 1, 0], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  [[0, 0, -1], [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]],
  [[1, 0, 0], [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]]],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
];

const makeScene = (ctx, { yaw, pitch, scale, cx, cy, at = [0, 0, 0] }) => {
  const cyaw = Math.cos(yaw), syaw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const turn = (x, y, z) => {
    const X = x * cyaw - z * syaw, Z = x * syaw + z * cyaw;
    return [X, y * cp - Z * sp, y * sp + Z * cp];
  };
  const project = (x, y, z) => {
    const [X, Y, D] = turn(x - at[0], y - at[1], z - at[2]);
    const k = scale * 38 / (38 - D);
    return [cx + X * k, cy - Y * k, D, k];
  };
  const list = [];
  // x and z are the centre of the box, y is its bottom
  const box = (x, y, z, w, h, d, base, layer = 1, glow = 0, rot = 0) => {
    const rc = Math.cos(rot), rs = Math.sin(rot);
    const swing = (dx, dz) => [dx * rc - dz * rs, dx * rs + dz * rc];
    const bright = day();
    const color = (bright && DAY_TONES.get(base)) || base;
    FACES.forEach(([face, corners]) => {
      const [nx, nz] = swing(face[0], face[2]), n = [nx, face[1], nz];
      if (turn(...n)[2] <= 0.001) return;
      const pts = corners.map(([i, j, k]) => {
        const [dx, dz] = swing((i - 0.5) * w, (k - 0.5) * d);
        return project(x + dx, y + j * h, z + dz);
      });
      const lit = glow || (bright ? 0.68 : 0.5) + (bright ? 0.4 : 0.55) * Math.max(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2], 0);
      list.push({ layer, pts, depth: pts.reduce((s, p) => s + p[2], 0) / 4, fill: `rgb(${color.map(c => Math.min(Math.round(c * lit), 255)).join()})` });
    });
  };
  const line = (a, b, color, width, layer = 1) => {
    const pts = [project(...a), project(...b)];
    list.push({ layer, pts, depth: (pts[0][2] + pts[1][2]) / 2, stroke: color, width: width * pts[0][3] });
  };
  const draw = () => {
    list.sort((a, b) => a.layer - b.layer || a.depth - b.depth);
    list.forEach(f => {
      ctx.beginPath();
      f.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      if (f.stroke) {
        ctx.strokeStyle = f.stroke; ctx.lineWidth = f.width; ctx.lineCap = 'round'; ctx.stroke();
        return;
      }
      ctx.closePath();
      ctx.fillStyle = f.fill; ctx.fill();
      ctx.strokeStyle = day() ? 'rgba(20, 40, 75, .24)' : 'rgba(190, 226, 252, .22)'; ctx.lineWidth = 1; ctx.stroke();
    });
    list.length = 0;
  };
  const logo = (x, y, z, size) => {
    const img = day() ? markDay : mark;
    if (!img.complete || !img.naturalWidth) return;
    const [px, py, , k] = project(x, y, z);
    const mh = size * k, mw = mh * 164 / 186;
    ctx.shadowColor = '#5bb8e8'; ctx.shadowBlur = 18;
    ctx.drawImage(img, px - mw / 2, py - mh / 2, mw, mh);
    ctx.shadowBlur = 0;
  };
  const label = (x, y, z, text, color, size) => {
    const [px, py] = project(x, y, z);
    ctx.fillStyle = color;
    ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, py);
  };
  return { box, line, draw, logo, label, project };
};

// ---------- Story: an automation line for office work ----------
const story = $('story'), floor = $('floor');
const beats = [...$('beats').children];
// Where the camera looks for each line of the story: [x, z, zoom, turn]
const SHOTS = [[-7, 0, 1.75, -0.62], [-2.2, 0, 1.8, -0.38], [4.2, 0, 1.4, -0.66], [0.4, 0, 1, -0.42]];
const LANES = [['Records', -3], ['Approvals', 0], ['Replies', 3]];
let belt = 0;

const drawStory = dt => {
  belt += dt;
  const { ctx, w, h } = fit(floor);
  ctx.clearRect(0, 0, w, h);
  const cine = root.classList.contains('cine');
  const raw = clamp(cine ? progress(story) * 4 : 3.9, 0, 3.999);
  const idx = Math.floor(raw);
  const move = idx < 3 ? ease(clamp((raw - idx - 0.55) / 0.45)) : 0;
  const A = SHOTS[idx], B = SHOTS[Math.min(idx + 1, 3)];
  const [x, z, zoom, yaw] = A.map((v, i) => lerp(v, B[i], move));
  const tall = w < h;   // phones look along the line instead of across it
  const s = makeScene(ctx, {
    yaw: (tall ? yaw - 0.75 : yaw) + pointer.x * 0.12,
    pitch: (tall ? 0.78 : 0.56) + pointer.y * 0.06,
    scale: tall ? Math.min(w / 11, h / 19) * (1 + (zoom - 1) * 0.7) : Math.min(w / 23, h / 10.5) * zoom,
    cx: w / 2, cy: h * 0.48, at: [x, 0.4, z],
  });

  const light = day();
  const road = light ? [214, 224, 240] : SLATE;
  if (light) {
    const grid = 'rgba(31, 111, 208, .13)';
    for (let x = -11.5; x <= 12; x += 1.5) s.line([x, -1.1, -5.5], [x, -1.1, 5.5], grid, 0.025, -2);
    for (let z = -5.5; z <= 5.5; z += 1.375) s.line([-11.5, -1.1, z], [12, -1.1, z], grid, 0.025, -2);
    [-8.6, -6.2, -3.8, -0.4, 2.2].forEach(x => [-0.8, 0.8].forEach(z => s.box(x, -1.1, z, 0.22, 0.7, 0.22, [150, 168, 200], -1)));
    LANES.forEach(([, z]) => [5.2, 8].forEach(x => s.box(x, -1.1, z, 0.22, 0.7, 0.22, [150, 168, 200], -1)));
    [-1.12, 1.12].forEach(z => s.line([-9.5, 0.02, z], [3, 0.02, z], '#1f6fd0', 0.07, 0.5));
    LANES.forEach(([, lz]) => [-0.87, 0.87].forEach(o => s.line([3.85, 0.02, lz + o], [9.6, 0.02, lz + o], '#5bb8e8', 0.06, 0.5)));
    [0, 1, 2].forEach(n => s.box(-2.45 + n * 0.25, 2.85, 1.4, 0.15, 0.12, 0.15, Math.sin(belt * 4 + n * 2) > 0 ? SKY : PAPER, 3, 1));
  }
  // Belts
  s.box(-3.25, -0.4, 0, 12.5, 0.4, 2.2, road, 0);
  s.box(3.4, -0.4, 0, 0.9, 0.4, 8.2, road, 0);
  LANES.forEach(([, lz]) => s.box(6.7, -0.4, lz, 5.8, 0.4, 1.7, road, 0));
  for (let n = 0; n < 12; n++) s.box(-9.2 + ((n * 1.05 + belt * 1.4) % 12.4), 0, 0, 0.1, 0.02, 2, light ? [150, 166, 198] : NAVY, 0);

  // Inbox: the pile of work waiting
  for (let n = 0; n < 7; n++) s.box(-9.9 + (n % 2) * 0.12, -0.4 + n * 0.28, (n % 3) * 0.1 - 0.1, 1.5, 0.18, 1.7, PAPER);

  // Items: paper before the AI, sorted data after it
  for (let n = 0; n < 9; n++) {
    const d = (n * 2.05 + belt * 1.4) % 18.45;
    const lane = LANES[(n + Math.floor((n * 2.05 + belt * 1.4) / 18.45)) % 3][1];
    const px = -9 + d;
    const read = px > -2.2;
    const pz = px < 3 ? 0 : lane * ease(clamp((px - 3) / 0.9));
    const ix = Math.min(px, 9.1);
    s.box(ix, 0.04, pz, 1.05, 0.16, 1.3, read ? SKY : PAPER);
    if (read) {
      s.line([ix - 0.28, 0.23, pz + 0.05], [ix - 0.05, 0.23, pz + 0.3], '#06101f', 0.09, 2);
      s.line([ix - 0.05, 0.23, pz + 0.3], [ix + 0.32, 0.23, pz - 0.28], '#06101f', 0.09, 2);
    } else {
      [-0.3, 0, 0.3].forEach(o => s.line([ix - 0.3, 0.23, pz + o], [ix + 0.3, 0.23, pz + o], '#8292b0', 0.06, 2));
    }
  }

  // The AI gate that reads everything
  const sweep = Math.sin(belt * 3) * 0.5;
  [-1.45, 1.45].forEach(pz => s.box(-2.2, -0.4, pz, 0.7, 2.7, 0.5, NAVY));
  s.box(-2.2, 2.3, 0, 0.9, 0.55, 3.5, NAVY);
  s.line([-2.2 + sweep, 2.25, -1.15], [-2.2 + sweep, 0.25, -1.15], 'rgba(91, 184, 232, .55)', 0.1, 3);
  s.line([-2.2 + sweep, 0.25, -1.15], [-2.2 + sweep, 0.25, 1.15], 'rgba(150, 215, 255, .95)', 0.12, 3);
  s.line([-2.2 + sweep, 0.25, 1.15], [-2.2 + sweep, 2.25, 1.15], 'rgba(91, 184, 232, .55)', 0.1, 3);

  // Trays of finished work
  LANES.forEach(([, lz]) => {
    s.box(10.3, -0.4, lz, 1.5, 0.25, 1.8, NAVY);
    for (let n = 0; n < 4; n++) s.box(10.3, -0.15 + n * 0.24, lz, 1.05, 0.17, 1.3, SKY);
  });
  s.draw();

  s.logo(-2.2, 4, 0, 1.5);
  const size = w < 720 ? 11 : 15;
  const ink = light ? '#14284b' : '#fff';
  s.label(-9.9, 2.4, 0, 'Inbox', ink, size);
  s.label(-2.2, 5.15, 0, 'Hartwell AI', light ? '#1c5fa8' : '#9bdcff', size);
  LANES.forEach(([name, lz]) => s.label(10.3, 1.5, lz, name, ink, size));

  if (cine) beats.forEach((p, i) => {
    const off = i === 3 ? Math.max(3.38 - raw, 0) : Math.abs(raw - (i + 0.36));   // the last line stays
    p.style.opacity = clamp(1.8 - off * 3.6);
  });
};

// ---------- Services: a 3D model of each thing we build ----------
const services = $('services'), orb = $('orb');
const items = [...$('list').children];
let shape = 0, spin = 0;

const MODELS = [
  // AI automation: a processor with work running in and out
  (s, ink, size, drop) => {
    s.box(0, drop - 0.3, 0, 7, 0.3, 7, day() ? [206, 217, 238] : DEEP, 0);
    [-1.2, 0, 1.2].forEach((o, n) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz], side) => {
      const a = [dx * 1.6 + dz * o, drop + 0.02, dz * 1.6 + dx * o], b = [dx * 3.3 + dz * o, drop + 0.02, dz * 3.3 + dx * o];
      s.line(a, b, 'rgba(91, 184, 232, .45)', 0.09, 0);
      const t = (spin * 0.9 + n * 0.33 + side * 0.21) % 1;
      const f = side % 2 ? t : 1 - t;   // half the signals go in, half come out
      s.box(lerp(a[0], b[0], f), drop, lerp(a[2], b[2], f), 0.28, 0.18, 0.28, day() ? NAVY : PAPER, 1, 1);
      s.box(b[0], drop, b[2], 0.5, 0.25, 0.5, NAVY);
    }));
    s.box(0, drop, 0, 3.2, 0.5, 3.2, NAVY, 2);
    s.box(0, drop + 0.5, 0, 2.3, 0.3, 2.3, SKY, 3);
    s.draw();
    s.logo(0, drop + 2, 0, 1.7);
  },
  // Business tools: the screens a team works in
  (s, ink, size, drop) => {
    const panel = (x, z, name, bars, n) => {
      s.box(x, drop - 0.3, z, 3, 0.25, 1, NAVY, 0);
      s.box(x, drop, z, 2.9, 3.4, 0.18, PAPER);
      s.box(x, drop + 2.8, z + 0.12, 2.5, 0.35, 0.04, NAVY, 2);
      bars.forEach((v, i) => {
        const tall = v * (0.85 + 0.15 * Math.sin(spin * 2 + i + n));
        s.box(x - 0.9 + i * 0.6, drop + 0.35, z + 0.2, 0.38, tall * 2.1, 0.2, i % 2 ? NAVY : SKY, 2);
      });
      s.draw();
      s.label(x, drop + 4, z, name, ink, size);
    };
    panel(-3.2, -1.4, 'Inventory', [0.5, 0.8, 0.6, 0.9], 0);
    panel(0, 0, 'Procurement', [0.9, 0.55, 0.75, 0.45], 1);
    panel(3.2, 1.4, 'Payroll', [0.4, 0.65, 0.85, 0.7], 2);
  },
  // Hosting: servers that stay on
  (s, ink, size, drop) => {
    s.box(0, drop - 0.5, 0, 7, 0.3, 4, day() ? [206, 217, 238] : DEEP, 0);
    [-1.6, 1.6].forEach((x, r) => {
      for (let n = 0; n < 6; n++) {
        const y = drop - 0.15 + n * 0.72;
        s.box(x, y, 0, 2.4, 0.58, 2.2, NAVY);
        s.box(x - 0.35, y + 0.22, 1.13, 1.1, 0.12, 0.04, SLATE, 2);
        const on = Math.sin(spin * 6 + n * 1.7 + r * 3) > -0.4;
        s.box(x + 0.75, y + 0.18, 1.13, 0.22, 0.22, 0.04, on ? [150, 225, 255] : SLATE, 3, 1);
      }
    });
    s.draw();
    s.logo(0, drop + 5.3, 0, 1.3);
  },
];

const drawOrb = dt => {
  spin += dt * 0.55;
  const active = root.classList.contains('cine') ? Math.round(progress(services) * (items.length - 1)) : 0;
  if (root.classList.contains('cine')) items.forEach((li, n) => li.classList.toggle('on', n === active));
  shape = dt ? lerp(shape, active, Math.min(dt * 5, 1)) : active;
  const { ctx, w, h } = fit(orb);
  ctx.clearRect(0, 0, w, h);
  const ink = root.dataset.theme === 'dark' ? '#e6f3ff' : '#14284b';
  MODELS.forEach((model, i) => {
    const amount = clamp(1.25 - Math.abs(shape - i) * 1.5);
    if (!amount) return;
    const s = makeScene(ctx, {
      yaw: -0.55 + Math.sin(spin * 0.6) * 0.28 + pointer.x * 0.25,
      pitch: [0.66, 0.3, 0.38][i] + pointer.y * 0.1,
      scale: Math.min(w / 10.5, h / [7.5, 7.5, 8][i]),
      cx: w / 2, cy: h / 2, at: [0, [0.6, 1.8, 2.4][i], 0],
    });
    ctx.globalAlpha = amount;
    model(s, ink, w < 500 ? 11 : 14, (1 - amount) * -2.5);
    ctx.globalAlpha = 1;
  });
};

// ---------- Hub: one AI connected to the routine jobs ----------
const warp = $('warp'), hub = $('hub'), flash = $('flash');
const STATIONS = ['Invoices', 'Replies', 'Purchasing', 'Payroll', 'Approvals', 'Reports'];
let hum = 0;
const showBetween = (el, p, from, to) => { el.style.opacity = clamp(Math.min(p - from, to - p) / 0.05); };

const drawHub = dt => {
  hum += dt;
  const p = progress(warp);
  const { ctx, w, h } = fit(hub);
  ctx.clearRect(0, 0, w, h);
  const small = w < 720;
  const live = clamp((p - 0.1) / 0.56) * STATIONS.length;
  const s = makeScene(ctx, {
    yaw: -0.3 + p * 1.5 + pointer.x * 0.2, pitch: small ? 0.8 : 0.58,
    scale: small ? w / 15.5 : Math.min(w / 19, h / 12.5),
    cx: w / 2, cy: h * 0.49,
  });
  for (let n = -8; n <= 8; n += 2) {
    s.line([n, -0.5, -8], [n, -0.5, 8], day() ? 'rgba(47, 111, 214, .18)' : 'rgba(91, 184, 232, .09)', 0.04, -1);
    s.line([-8, -0.5, n], [8, -0.5, n], day() ? 'rgba(47, 111, 214, .18)' : 'rgba(91, 184, 232, .09)', 0.04, -1);
  }
  if (day()) [[3, 'rgba(31, 111, 208, .45)'], [7.6, 'rgba(31, 111, 208, .28)']].forEach(([r, color]) => {
    for (let i = 0; i < 72; i += 1) {
      if (i % 2) continue;
      const a = i / 72 * TAU + hum * 0.1, b = (i + 1.4) / 72 * TAU + hum * 0.1;
      s.line([Math.cos(a) * r, -0.48, Math.sin(a) * r], [Math.cos(b) * r, -0.48, Math.sin(b) * r], color, 0.06, -0.5);
    }
  });
  const spots = STATIONS.map((name, i) => {
    const a = i / STATIONS.length * TAU;
    return { name, x: Math.cos(a) * 5.8, z: Math.sin(a) * 5.8, on: clamp(live - i) };
  });
  spots.forEach((st, i) => {
    s.line([0, -0.3, 0], [st.x, -0.3, st.z], st.on ? 'rgba(91, 184, 232, .75)' : 'rgba(130, 150, 190, .25)', 0.12, 0);
    if (st.on) {
      const t = (hum * 0.5 + i * 0.17) % 1;
      s.box(st.x * t, -0.4, st.z * t, 0.35, 0.22, 0.35, day() ? NAVY : PAPER, 0, 1);
    }
    s.box(st.x, -0.5, st.z, 1.9, 0.4, 1.9, day() ? [214, 224, 240] : SLATE);
    const rise = 0.4 + ease(st.on) * 1.1;
    s.box(st.x, -0.1, st.z, 1.2, rise, 1.2, st.on > 0.9 ? SKY : NAVY, 2);
  });
  s.box(0, -0.5, 0, 3.4, 0.7, 3.4, NAVY);
  s.box(0, 0.2, 0, 2.4, 0.5, 2.4, SKY, 2);
  s.draw();
  s.logo(0, 2.5 + Math.sin(hum * 1.8) * 0.15, 0, 2.4);
  spots.forEach(st => {
    const y = 0.9 + ease(st.on);   // just above its own block
    if (st.on > 0.9) {
      const [px, py] = s.project(st.x, y, st.z);
      chip(ctx, st.name, clamp(px, 62, w - 62), py, true, 1, small ? 11 : 13);
    } else {
      s.label(st.x, y, st.z, st.name, day() ? '#52637f' : 'rgba(255, 255, 255, .6)', small ? 11 : 13);
    }
  });

  const running = Math.min(Math.floor(live + 0.1), STATIONS.length);
  $('out2').textContent = `${running} of ${STATIONS.length} routine jobs running on their own`;
  showBetween($('out1'), p, -0.1, 0.16);
  showBetween($('out2'), p, 0.19, 0.78);
  flash.style.opacity = clamp((p - 0.82) / 0.1);
};

// ---------- Header switches to white text over the dark scenes ----------
const header = $('top');
const darkAreas = [...document.querySelectorAll('[data-dark]')];
const drawHeader = () => {
  const over = !day() && darkAreas.some(el => {
    const r = el.getBoundingClientRect();
    return r.top <= 39 && r.bottom > 39;
  }) && !(warp.getBoundingClientRect().bottom > 39 && warp.getBoundingClientRect().top <= 39 && flash.style.opacity > 0.5);
  header.classList.toggle('on-dark', over);
};

// ---------- Finished work: scrolling moves through the projects in 3D ----------
const work = $('work');
const projects = [...work.querySelectorAll('.project')];
const tabs = $('tabs');
projects.forEach((card, i) => {
  const tab = document.createElement('button');
  tab.type = 'button';
  const name = card.querySelector('h3').textContent;
  tab.innerHTML = `<i>0${i + 1}</i><b>${name}</b><span>${card.querySelector('figcaption p').textContent}</span>`;
  card.dataset.name = name;
  tab.addEventListener('click', () => goTo(i));
  tabs.appendChild(tab);
});
const goTo = i => {
  const room = work.offsetHeight - (innerHeight - 78);
  const top = work.getBoundingClientRect().top + scrollY - 78 + (i / (projects.length - 1)) * room;
  scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
};
let current = 0;

const drawWork = () => {
  if (!work.classList.contains('scroll3d')) return;
  const room = work.offsetHeight - (innerHeight - 78);
  const passed = clamp(78 - work.getBoundingClientRect().top, 0, room);
  // Ease between cards so each one rests in the middle for a moment
  const raw = (passed / room) * (projects.length - 1);
  const at = Math.floor(raw) + ease(clamp((raw % 1 - 0.2) / 0.6));
  // A deck in depth: the next screens wait behind, the finished one slides off to the front
  projects.forEach((card, i) => {
    const d = i - at;
    if (d >= 0) {
      card.style.transform = `translate3d(${d * 44}px, ${-d * 44}px, ${-d * 120}px)`;
      card.style.opacity = clamp(1 - d * 0.28);
      card.style.filter = `brightness(${1 - Math.min(d, 2) * 0.28})`;
    } else {
      card.style.transform = `translate3d(${d * 18}%, ${-d * 70}%, ${-d * 90}px) rotateX(${d * 28}deg)`;
      card.style.opacity = clamp(1 + d * 2.1);
      card.style.filter = '';
    }
    card.style.zIndex = d > -0.5 ? 100 - Math.round(Math.abs(d) * 10) : 101;
    card.style.pointerEvents = Math.abs(d) < 0.5 ? '' : 'none';
  });
  current = Math.round(at);
  [...tabs.children].forEach((tab, i) => tab.setAttribute('aria-pressed', i === current));
};

// ---------- Finished work: larger view of the screenshots ----------
const viewer = $('viewer');
let shots = [], shotAt = 0, title = '';
const show = i => {
  shotAt = (i + shots.length) % shots.length;
  $('viewImg').src = shots[shotAt];
  $('viewImg').alt = `${title}, screen ${shotAt + 1}`;
  $('viewCap').textContent = `${title} · ${shotAt + 1} of ${shots.length}`;
};
projects.forEach((card, i) => {
  card.querySelector('.shot').addEventListener('click', () => {
    // A card at the side moves to the middle first
    if (work.classList.contains('scroll3d') && i !== current) { goTo(i); return; }
    const imgs = [...card.querySelectorAll('.shot img')];
    shots = imgs.map(img => img.getAttribute('src'));
    title = card.querySelector('h3').textContent;
    show(Math.max(imgs.findIndex(img => img.classList.contains('on')), 0));
    viewer.showModal();
  });
});
$('prev').addEventListener('click', () => show(shotAt - 1));
$('next').addEventListener('click', () => show(shotAt + 1));
$('close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') show(shotAt - 1);
  if (e.key === 'ArrowRight') show(shotAt + 1);
});

// ---------- Contact: pick a task to start the message ----------
const chips = [...$('chips').children];
const message = $('f-msg');
let filled = '';
chips.forEach(chip => chip.addEventListener('click', () => {
  chips.forEach(c => c.setAttribute('aria-pressed', c === chip));
  // Never overwrite something the visitor typed
  if (message.value && message.value !== filled) return;
  filled = `We would like to automate: ${chip.textContent.toLowerCase()}.`;
  message.value = filled;
}));

// ---------- Scenes fade in and out, so a 3D picture is never sliced by the next section ----------
const SCENES = [[home, $('hole')], [story, floor], [warp, hub]];
const fadeEdges = () => SCENES.forEach(([section, canvas]) => {
  const r = section.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= innerHeight) return;
  const enter = clamp(1 - r.top / (innerHeight * 0.6));
  let leave = clamp((r.bottom / innerHeight - 0.4) / 0.6);
  if (section === home) leave *= clamp((1 - progress(home)) / 0.16);   // the hole has gone dark before the page moves on
  canvas.style.opacity = ease(Math.min(enter, leave));
});

// ---------- Run: each scene only draws while it is on screen ----------
const frame = dt => {
  if (onScreen(home)) drawHole(dt);
  if (onScreen(story)) drawStory(dt);
  if (onScreen(services)) drawOrb(dt);
  if (root.classList.contains('cine')) {
    if (onScreen(about)) drawWords();
    if (onScreen(warp)) drawHub(dt);
    drawWork();
  }
  if (root.classList.contains('cine')) fadeEdges();
  drawHeader();
};

// Visitors who turned motion off, and very short screens, get normal stacked sections
const setMode = () => {
  const on = !still && innerHeight >= 600;
  root.classList.toggle('cine', on);
  work.classList.toggle('scroll3d', on);
  if (!on) {
    projects.forEach(card => card.removeAttribute('style'));
    items.forEach(li => li.classList.add('on'));
    beats.forEach(p => { p.style.opacity = ''; });
    flash.style.opacity = '';
    SCENES.forEach(([, canvas]) => { canvas.style.opacity = ''; });
  }
};
setMode();

if (still) {
  const once = () => { drawHole(0, true); drawStory(0); drawOrb(0); drawHeader(); };
  once();
  mark.addEventListener('load', once);
  markDay.addEventListener('load', once);
  themeBtn.addEventListener('click', once);
  addEventListener('resize', once);
  addEventListener('scroll', once, { passive: true });
} else {
  addEventListener('resize', setMode);
  let last = performance.now();
  const loop = now => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    frame(dt);
    requestAnimationFrame(loop);
  };
  drawHole(0, true);
  requestAnimationFrame(loop);
}
