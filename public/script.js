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
  $('themeColor').content = theme === 'dark' ? '#070b14' : '#f6f5f2';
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
mark.src = 'img/mark-dark.svg';
let swallowed = 0, flare = 0;

const chip = (ctx, text, x, y, done, alpha, size) => {
  ctx.globalAlpha = alpha;
  ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
  const label = done ? `✓  ${text}` : text;
  const cw = ctx.measureText(label).width + size * 2, ch = size * 2.5;
  ctx.fillStyle = done ? '#5bb8e8' : 'rgba(13, 22, 40, .88)';
  ctx.strokeStyle = done ? '#5bb8e8' : 'rgba(190, 228, 252, .45)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x - cw / 2, y - ch / 2, cw, ch, ch / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = done ? '#04101f' : '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 0.5);
  ctx.globalAlpha = 1;
};

const pointer = { x: 0, y: 0 };
addEventListener('pointermove', e => {
  pointer.x = e.clientX / innerWidth - 0.5;
  pointer.y = e.clientY / innerHeight - 0.5;
}, { passive: true });

const drawHole = (dt, first) => {
  const p = still ? 0 : progress(home);
  const { ctx, w, h } = fit(hole);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = first ? '#03050b' : 'rgba(3, 5, 11, .42)';   // leftover light makes motion trails
  ctx.fillRect(0, 0, w, h);

  const k = ease(p);
  const wide = w > 960;
  const cx = lerp(wide ? w * 0.69 : w * 0.5, w * 0.5, k) + pointer.x * 18;
  const cy = lerp(wide ? h * 0.52 : h * 0.29, h * 0.5, k) + pointer.y * 12;
  const R = Math.min(w, h) * (wide ? 0.135 : 0.15) * (1 + k * k * 5);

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

  ctx.globalAlpha = 1;
  streaks(0, Math.PI, false);            // near side passes in front of the hole
  front.forEach(f => dot(...f));
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // The Hartwell mark sits in the middle as the AI
  flare = Math.max(flare - dt * 1.5, 0);
  if (mark.complete && mark.naturalWidth) {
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
    const x = cx + Math.cos(job.a) * job.r * R;
    const y = cy + depth * job.r * R * 0.4;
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
    const y = cy - R * (0.9 + rise * 1.7);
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

// ---------- Story: particles tell how the automation works ----------
const story = $('story'), swarm = $('swarm');
const beats = [...$('beats').children];
const COUNT = innerWidth < 720 ? 1000 : 2200;
const TAU = Math.PI * 2;

// Each shape gives particle i a home position, in units of the scene size
const eyeShape = i => {
  const kind = i % 20;
  if (kind < 9) {
    const t = rnd() * 2 - 1;
    return [t * 1.35, (i % 2 ? 1 : -1) * 0.66 * (1 - t * t) + (rnd() - 0.5) * 0.015, 0];
  }
  const a = rnd() * TAU;
  const r = kind < 17 ? 0.17 + rnd() * 0.25 : 0.09 + rnd() * 0.03;
  return [Math.cos(a) * r, Math.sin(a) * r, 1];   // 1 = iris, follows the pointer
};
const docShape = i => {
  if (i % 4 === 0) {
    const t = rnd() * 4, side = Math.floor(t), f = t - side;
    const edge = [[f * 1.2 - 0.6, -0.8], [0.6, f * 1.6 - 0.8], [0.6 - f * 1.2, 0.8], [-0.6, 0.8 - f * 1.6]][side];
    return [edge[0], edge[1], 0];
  }
  const line = Math.floor(rnd() * 8);
  const width = [0.5, 0.9, 0.8, 0.95, 0.6, 0.9, 0.75, 0.4][line];
  return [-0.46 + rnd() * width, -0.58 + line * 0.165 + (rnd() - 0.5) * 0.045, 0];
};
const dataShape = i => {
  const block = i % 12, col = block % 4, row = Math.floor(block / 4);
  const n = Math.floor(i / 12) % 36;
  return [-0.93 + col * 0.62 + ((n % 6) - 2.5) * 0.065, -0.5 + row * 0.5 + (Math.floor(n / 6) - 2.5) * 0.055, 0];
};
const NODES = [-1.15, -0.383, 0.383, 1.15];
const flowShape = i => {
  if (i % 5 < 3) {
    const a = rnd() * TAU, r = Math.floor(i / 4) % 2 ? 0.2 : 0.2 * Math.sqrt(rnd()) * 0.6;
    return [NODES[i % 4] + Math.cos(a) * r, Math.sin(a) * r, 0];
  }
  const seg = i % 3;
  return [NODES[seg] + 0.2 + rnd() * (NODES[1] - NODES[0] - 0.4), (rnd() - 0.5) * 0.02, 2];   // 2 = moving along a link
};
const motes = Array.from({ length: COUNT }, (_, i) => ({
  shapes: [eyeShape(i), docShape(i), dataShape(i), flowShape(i)],
  delay: rnd(), sx: rnd() - 0.5, sy: rnd() - 0.5, size: 1 + rnd() * 1.6,
}));
let storyClock = 0;

const drawStory = dt => {
  storyClock += dt;
  const { ctx, w, h } = fit(swarm);
  ctx.clearRect(0, 0, w, h);
  const cine = root.classList.contains('cine');
  const raw = clamp(cine ? progress(story) * 4 : 0, 0, 3.999);
  const idx = Math.floor(raw);
  const move = idx < 3 ? clamp((raw - idx - 0.62) / 0.38) : 0;
  const S = Math.min(w * 0.34, h * 0.34);
  const cx = w / 2, cy = h * 0.46;
  const scan = Math.sin(storyClock * 1.6) * 0.75;

  ctx.globalCompositeOperation = 'lighter';
  motes.forEach(m => {
    const t = ease(clamp(move * 1.5 - m.delay * 0.5));
    const from = m.shapes[idx], to = m.shapes[Math.min(idx + 1, 3)];
    const place = ([x, y, kind], stage) => {
      if (kind === 1) { x += pointer.x * 0.22; y += pointer.y * 0.16; }
      if (kind === 2) x += ((storyClock * 0.35 + m.delay) % 1 - 0.5) * 0.1;
      return [x, y, stage];
    };
    const a = place(from, idx), b = place(to, Math.min(idx + 1, 3));
    const burst = Math.sin(t * Math.PI) * 0.9;
    const x = lerp(a[0], b[0], t) + m.sx * burst;
    const y = lerp(a[1], b[1], t) + m.sy * burst;
    const stage = t < 0.5 ? a[2] : b[2];
    const read = stage === 1 && Math.abs(y - scan) < 0.09;   // the scan line passing over the page
    const size = (stage === 2 ? 3.4 : m.size) * (read ? 1.6 : 1);
    ctx.fillStyle = read ? '#ffffff' : m.delay > 0.72 ? '#d6efff' : '#5bb8e8';
    ctx.globalAlpha = read ? 1 : 0.75;
    ctx.fillRect(cx + x * S, cy + y * S, size, size);
  });
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // Names under the workflow once it has formed
  const formed = clamp((raw - 2.85) / 0.35);
  if (formed > 0) {
    ctx.globalAlpha = formed;
    ctx.fillStyle = '#fff';
    ctx.font = `600 ${w < 720 ? 11 : 15}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ['Email', 'AI reads', 'Record', 'Team told'].forEach((name, i) => ctx.fillText(name, cx + NODES[i] * S, cy + S * 0.38));
    ctx.globalAlpha = 1;
  }
  if (cine) beats.forEach((p, i) => { const off = i === 3 ? Math.max(3.38 - raw, 0) : Math.abs(raw - (i + 0.38));   // the last line stays
    p.style.opacity = clamp(1.7 - off * 3.4); });
};

// ---------- Services: a sphere of digits, cubes, then a globe ----------
const services = $('services'), orb = $('orb');
const items = [...$('list').children];
const digits = Array.from({ length: 320 }, (_, i) => {
  const y = 1 - (i / 319) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  return [Math.cos(a) * r, y, Math.sin(a) * r, '0123456789<>=/'[i % 14]];
});
const voxels = [];
for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) {
  const r = Math.hypot(x, y, z);
  if (r <= 4.35 && r > 3.3) voxels.push([x / 4.3, y / 4.3, z / 4.3]);
}
let shape = 0, spin = 0;

const drawOrb = dt => {
  spin += dt * 0.35;
  const active = root.classList.contains('cine') ? Math.round(progress(services) * (items.length - 1)) : 0;
  if (root.classList.contains('cine')) items.forEach((li, n) => li.classList.toggle('on', n === active));
  shape = dt ? lerp(shape, active, Math.min(dt * 5, 1)) : active;
  const { ctx, w, h } = fit(orb);
  ctx.clearRect(0, 0, w, h);
  const ink = root.dataset.theme === 'dark' ? '#e6f3ff' : '#14284b';
  const R = Math.min(w, h) * 0.4, cx = w / 2, cy = h / 2;
  const cos = Math.cos(spin), sin = Math.sin(spin), tc = Math.cos(0.38), ts = Math.sin(0.38);
  // Turn a point of the unit sphere and put it on screen; far points come out smaller
  const project = (x, y, z, spread) => {
    const X = x * cos - z * sin, Z = x * sin + z * cos;
    const Y = y * tc - Z * ts, D = y * ts + Z * tc;
    const k = R * spread * (1 + D * 0.16);
    return [cx + X * k, cy + Y * k, D];
  };
  const amount = i => clamp(1.25 - Math.abs(shape - i) * 1.5);
  const spread = i => 1 + (1 - amount(i)) * 0.7;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (amount(0) > 0) {   // AI automation: data being worked through
    ctx.fillStyle = ink;
    const tick = Math.floor(spin * 14);
    digits.forEach(([x, y, z, c], i) => {
      const [px, py, d] = project(x, y, z, spread(0));
      ctx.globalAlpha = amount(0) * clamp(0.55 + d * 0.5, 0.12, 1);
      ctx.font = `600 ${Math.round(R * 0.075 * (1 + d * 0.35))}px 'Space Grotesk', monospace`;
      ctx.fillText((i + tick) % 23 === 0 ? '✓' : c, px, py);
    });
  }
  if (amount(1) > 0) {   // Business tools: solid building blocks
    const side = R * 0.17;
    voxels.map(v => project(v[0], v[1], v[2], spread(1))).sort((a, b) => a[2] - b[2]).forEach(([px, py, d]) => {
      const s = side * (1 + d * 0.16), x = px - s / 2, y = py - s / 2, lift = s * 0.28;
      ctx.globalAlpha = amount(1);
      const light = Math.round(48 + d * 22);
      ctx.fillStyle = `hsl(203 72% ${light}%)`;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = `hsl(203 76% ${light + 18}%)`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + lift, y - lift); ctx.lineTo(x + s + lift, y - lift); ctx.lineTo(x + s, y); ctx.fill();
      ctx.fillStyle = `hsl(214 62% ${light - 18}%)`;
      ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x + s + lift, y - lift); ctx.lineTo(x + s + lift, y + s - lift); ctx.lineTo(x + s, y + s); ctx.fill();
    });
  }
  if (amount(2) > 0) {   // Hosting: the globe, with signals running round it
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    const ring = point => {
      ctx.beginPath();
      for (let n = 0; n <= 48; n++) {
        const [px, py] = project(...point(n / 48 * TAU), spread(2));
        n ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
    };
    ctx.globalAlpha = amount(2) * 0.4;
    for (let n = 1; n < 8; n++) {
      const lat = n / 8 * Math.PI - Math.PI / 2;
      ring(a => [Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat)]);
    }
    for (let n = 0; n < 8; n++) {
      const lon = n / 8 * Math.PI;
      ring(a => [Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon)]);
    }
    ctx.fillStyle = '#5bb8e8';
    for (let n = 0; n < 9; n++) {
      const lat = (n % 7 + 1) / 8 * Math.PI - Math.PI / 2, a = spin * 3 + n * 2.1;
      const [px, py, d] = project(Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat), spread(2));
      ctx.globalAlpha = amount(2) * clamp(0.7 + d, 0.3, 1);
      ctx.beginPath(); ctx.arc(px, py, 5, 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

// ---------- White hole: finished work bursts out, then the vortex ----------
const warp = $('warp'), white = $('white'), flash = $('flash');
const sparks = Array.from({ length: innerWidth < 720 ? 500 : 1100 }, () => ({ a: rnd() * TAU, t: rnd(), v: 0.15 + rnd() * 0.4, s: 1 + rnd() * 2 }));
const TONES = ['#5bb8e8', '#9bdcff', '#2f6fd6', '#6a5ae0', '#1f9fb4', '#ffffff'];
const strands = Array.from({ length: innerWidth < 720 ? 130 : 240 }, () => ({
  a: rnd() * TAU, from: rnd() * 0.8, len: 0.12 + rnd() * 0.4, width: 1.5 + rnd() * 7, tone: TONES[Math.floor(rnd() * TONES.length)],
}));
let whirl = 0;
const showBetween = (el, p, from, to) => { el.style.opacity = clamp(Math.min(p - from, to - p) / 0.05); };

const drawWhite = dt => {
  whirl += dt;
  const p = progress(warp);
  const { ctx, w, h } = fit(white);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#03050b';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, reach = Math.hypot(w, h) / 2;

  if (p < 0.46) {
    const grow = clamp(p / 0.44);
    const R = 14 + Math.pow(grow, 3) * reach * 1.5;
    ctx.fillStyle = '#d6efff';
    sparks.forEach(s => {
      s.t = (s.t + s.v * dt) % 1;
      const d = R * 0.7 + s.t * reach * 0.8;
      ctx.globalAlpha = 1 - s.t;
      ctx.fillRect(cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d * 0.72, s.s, s.s);
    });
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.4);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.36, '#f0f9ff');
    glow.addColorStop(0.5, 'rgba(91, 184, 232, .45)');
    glow.addColorStop(1, 'rgba(91, 184, 232, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    JOBS.forEach(([, done], i) => {
      const t = (whirl * 0.14 + i / JOBS.length) % 1;
      const d = R * 0.8 + t * Math.min(w, h) * 0.55, a = i / JOBS.length * TAU + 0.45;
      const x = clamp(cx + Math.cos(a) * d * 1.35, 80, w - 80);
      chip(ctx, done, x, cy + Math.sin(a) * d * 0.8, true, Math.min(t * 5, (1 - t) * 3, 1) * clamp(1 - grow * 1.5 + 0.5), w < 720 ? 11 : 14);
    });
  } else {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const into = clamp((p - 0.46) / 0.4);
    strands.forEach(s => {
      const r0 = (s.from + whirl * 0.06) % 1;
      ctx.strokeStyle = s.tone;
      ctx.globalAlpha = 0.2 + r0 * 0.4;
      ctx.lineWidth = s.width * (0.3 + r0);
      ctx.beginPath();
      for (let n = 0; n <= 10; n++) {
        const r = Math.pow(r0 + s.len * n / 10, 1.6) * reach * (1 + into * 0.5);
        const a = s.a + Math.log(r + 12) * 2.3 - whirl * 0.7;
        n ? ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.stroke();
    });
    const heart = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach * (0.12 + into * 0.2));
    heart.addColorStop(0, '#ffffff');
    heart.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = heart;
    ctx.fillRect(0, 0, w, h);
    // Fade in from the white of the hole
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = clamp(1 - (p - 0.46) / 0.08);
    ctx.fillStyle = '#f0f9ff';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  showBetween($('out1'), p, 0.04, 0.3);
  showBetween($('out2'), p, 0.57, 0.8);
  flash.style.opacity = clamp((p - 0.84) / 0.1);
};

// ---------- Header switches to white text over the dark scenes ----------
const header = $('top');
const darkAreas = [...document.querySelectorAll('[data-dark]')];
const drawHeader = () => {
  const over = darkAreas.some(el => {
    const r = el.getBoundingClientRect();
    return r.top <= 39 && r.bottom > 39;
  }) && !(warp.getBoundingClientRect().bottom > 39 && warp.getBoundingClientRect().top <= 39
    && (flash.style.opacity > 0.5 || (progress(warp) > 0.33 && progress(warp) < 0.52)));
  header.classList.toggle('on-dark', over);
};

// ---------- The thread: shows where you are in the story ----------
const stops = [...$('thread').querySelectorAll('a')];
const parts = stops.map(a => document.querySelector(a.getAttribute('href')));
const drawThread = () => {
  let at = 0;
  parts.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.55) at = i; });
  if (scrollY + innerHeight >= root.scrollHeight - 4) at = parts.length - 1;
  stops.forEach((a, i) => {
    a.classList.toggle('past', i <= at);
    a.classList.toggle('now', i === at);
  });
  $('threadFill').style.transform = `scaleY(${at / (parts.length - 1)})`;
};

// ---------- Finished work: scrolling moves through the projects in 3D ----------
const work = $('work');
const projects = [...work.querySelectorAll('.project')];
const tabs = $('tabs');
projects.forEach((card, i) => {
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.textContent = card.querySelector('h3').textContent;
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
  projects.forEach((card, i) => {
    const d = i - at;
    const far = Math.abs(d);
    card.style.transform = `translateX(${d * 62}%) translateZ(${-far * 360}px) rotateY(${-d * 38}deg)`;
    card.style.opacity = far < 1 ? 1 - far * 0.35 : Math.max(0.65 - (far - 1) * 0.65, 0);
    card.style.zIndex = 100 - Math.round(far * 20);
  });
  current = Math.round(at);
  [...tabs.children].forEach((tab, i) => tab.setAttribute('aria-pressed', i === current));
  $('counter').textContent = `0${current + 1} — 0${projects.length}`;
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

// ---------- Run: each scene only draws while it is on screen ----------
const frame = dt => {
  if (onScreen(home)) drawHole(dt);
  if (onScreen(story)) drawStory(dt);
  if (onScreen(services)) drawOrb(dt);
  if (root.classList.contains('cine')) {
    if (onScreen(about)) drawWords();
    if (onScreen(warp)) drawWhite(dt);
    drawWork();
  }
  drawHeader();
  drawThread();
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
  }
};
setMode();

if (still) {
  const once = () => { drawHole(0, true); drawStory(0); drawOrb(0); drawHeader(); drawThread(); };
  once();
  mark.addEventListener('load', once);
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
