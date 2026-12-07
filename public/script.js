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
// How far through a tall section we are, 0 to 1
const progress = section => {
  const r = section.getBoundingClientRect();
  return clamp(-r.top / Math.max(r.height - innerHeight, 1));
};
const onScreen = el => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight;
};
// Fixed pseudo-random numbers so the scenes look the same on every visit
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- Scene 1: black hole ----------
const home = $('home'), hole = $('hole'), heroCopy = $('heroCopy');
const small = innerWidth < 720;
const disk = Array.from({ length: small ? 2200 : 5200 }, () => {
  const r = 1.35 + Math.pow(rnd(), 1.8) * 2.6;
  return { r, a: rnd() * Math.PI * 2, s: 0.9 / Math.pow(r, 1.5), size: rnd() * 1.8 + 0.6, wob: (rnd() - 0.5) * 0.09 };
});
const stars = Array.from({ length: small ? 90 : 220 }, () => ({ x: rnd(), y: rnd(), z: rnd() }));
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
  const cx = lerp(w > 800 ? w * 0.67 : w * 0.5, w * 0.5, k) + pointer.x * 18;
  const cy = lerp(w > 800 ? h * 0.42 : h * 0.3, h * 0.5, k) + pointer.y * 12;
  const R = Math.min(w, h) * (w > 800 ? 0.15 : 0.17) * (1 + k * k * 5);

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

  heroCopy.style.opacity = clamp(1 - p * 2.4);
  heroCopy.style.transform = `translateY(${-p * 80}px)`;
  heroCopy.style.visibility = p > 0.45 ? 'hidden' : 'visible';
};

// ---------- Approach: words light up ----------
const about = $('about'), manifesto = $('manifesto');
manifesto.innerHTML = manifesto.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
const words = [...manifesto.children];
const drawWords = () => {
  const lit = clamp(progress(about) * 1.25) * words.length;
  words.forEach((w, i) => { w.style.opacity = clamp(lit - i, 0.14, 1); });
};

// ---------- Scene 2: cubes that reshape for each service ----------
const services = $('services'), cubeCanvas = $('cubes');
const items = [...$('list').children];
const N = 216;
const shapes = [
  // AI automation: a sphere
  Array.from({ length: N }, (_, i) => {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    return [Math.cos(a) * r * 4.3, y * 4.3, Math.sin(a) * r * 4.3];
  }),
  // Business tools: a solid block
  Array.from({ length: N }, (_, i) => [(i % 6 - 2.5) * 1.12, (Math.floor(i / 6) % 6 - 2.5) * 1.12, (Math.floor(i / 36) - 2.5) * 1.12]),
  // Websites: a flat screen with a stand
  Array.from({ length: N }, (_, i) => (i < 192
    ? [(i % 16 - 7.5) * 0.66, (Math.floor(i / 16) - 7) * 0.66, 0]
    : [(i % 8 - 3.5) * 0.66, (5 + Math.floor((i - 192) / 8)) * 0.66 + 0.2, 0])),
  // Hosting: an orbit ring
  Array.from({ length: N }, (_, i) => {
    const a = (Math.floor(i / 6) / 36) * Math.PI * 2, b = ((i % 6) / 6) * Math.PI * 2;
    const r = 3.9 + Math.cos(b) * 1.1;
    return [Math.cos(a) * r, Math.sin(b) * 1.1, Math.sin(a) * r];
  }),
];
let spinTime = 0;
const drawCubes = dt => {
  spinTime += dt;
  const cine = root.classList.contains('cine');
  const raw = cine ? progress(services) * (shapes.length - 1) : 0;
  const i = Math.min(Math.floor(raw), shapes.length - 2);
  const t = ease(clamp((raw - i - 0.2) / 0.6));
  if (cine) {
    const active = Math.round(i + t);
    items.forEach((li, n) => li.classList.toggle('on', n === active));
  }

  const { ctx, w, h } = fit(cubeCanvas);
  ctx.clearRect(0, 0, w, h);
  const dark = root.dataset.theme === 'dark';
  const faces = dark
    ? ['#e9f6fd', '#5bb8e8', '#24558a']
    : ['#8fd0f2', '#2f5f95', '#14284b'];
  // The flat screen faces forward; the other shapes keep turning
  const flat = i === 1 ? t : i === 2 ? 1 - t : 0;
  const ry = lerp(spinTime * 0.35 + raw * 0.7, Math.sin(spinTime * 0.5) * 0.45, flat);
  const rx = lerp(0.5, 0.14, flat);
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
  const turn = ([x, y, z]) => {
    const X = x * cy + z * sy, Z = z * cy - x * sy;
    return [X, y * cx - Z * sx, y * sx + Z * cx];
  };
  const half = 0.31;
  const axes = [[half, 0, 0], [0, half, 0], [0, 0, half]].map(turn);
  // Which side of each axis faces the viewer (negative z is toward us)
  const visible = axes.map(a => (a[2] < 0 ? 1 : -1));
  const unit = Math.min(w, h) / 12.5;

  const cubes = shapes[i].map((from, n) => {
    const to = shapes[i + 1][n];
    return turn([lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)]);
  }).sort((a, b) => b[2] - a[2]);

  cubes.forEach(c => {
    const persp = 18 / (18 + c[2]);
    for (let f = 0; f < 3; f++) {
      const n = axes[f].map(v => v * visible[f]);
      const u = axes[(f + 1) % 3], v = axes[(f + 2) % 3];
      ctx.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => {
        const X = w / 2 + (c[0] + n[0] + u[0] * a + v[0] * b) * unit * persp;
        const Y = h / 2 + (c[1] + n[1] + u[1] * a + v[1] * b) * unit * persp;
        k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
      });
      ctx.closePath();
      ctx.fillStyle = faces[f === 1 ? 0 : f === 2 ? 1 : 2];
      ctx.fill();
    }
  });
};

// ---------- Scene 3: vortex, then white ----------
const warp = $('warp'), vortex = $('vortex'), flash = $('flash'), cap1 = $('cap1'), cap2 = $('cap2');
const swirl = Array.from({ length: small ? 700 : 1600 }, () => ({
  r: Math.pow(rnd(), 0.7), a: rnd() * Math.PI * 2, arm: Math.floor(rnd() * 4), size: rnd() * 2 + 0.6, c: rnd(),
}));
let swirlTime = 0;
const band = (p, from, to) => clamp(Math.min((p - from) / 0.07, (to - p) / 0.07));
const drawVortex = (dt, first) => {
  const p = progress(warp);
  swirlTime += dt * (1 + p * 5);
  const { ctx, w, h } = fit(vortex);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = first ? '#03050b' : 'rgba(3, 5, 11, .2)';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  const reach = Math.hypot(w, h) * 0.5 * (0.5 + p * p * 1.9);
  swirl.forEach(s => {
    const r = (s.r - swirlTime * 0.03) % 1;
    const rr = r < 0 ? r + 1 : r;                      // particles drift inward and reappear outside
    const a = s.arm * (Math.PI / 2) + rr * 7 + (s.a - Math.PI) * 0.12 + swirlTime * 0.5;
    ctx.fillStyle = s.c < 0.5 ? '#5bb8e8' : s.c < 0.8 ? '#2f5f95' : '#ffffff';
    ctx.globalAlpha = clamp(rr * 3, 0, 0.9);
    const size = s.size * (0.6 + rr * 1.6 + p);
    ctx.fillRect(w / 2 + Math.cos(a) * rr * reach, h / 2 + Math.sin(a) * rr * reach, size, size);
  });
  ctx.globalAlpha = 1;
  const core = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 60 + p * p * w * 0.5);
  core.addColorStop(0, `rgba(235, 248, 255, ${0.25 + p * 0.75})`);
  core.addColorStop(1, 'rgba(91, 184, 232, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  cap1.style.opacity = band(p, 0.04, 0.36);
  cap2.style.opacity = band(p, 0.34, 0.66);
  flash.style.opacity = clamp((p - 0.66) / 0.16);
};

// ---------- Header switches to white text over the dark scenes ----------
const header = $('top');
const darkAreas = [...document.querySelectorAll('[data-dark]')];
const drawHeader = () => {
  const over = darkAreas.some(el => {
    const r = el.getBoundingClientRect();
    return r.top <= 39 && r.bottom > 39;
  }) && !(flash.style.opacity > 0.5 && onScreen(warp));
  header.classList.toggle('on-dark', over);
};

// ---------- Finished work: scrolling moves through the projects in 3D ----------
const work = $('work');
const projects = [...work.querySelectorAll('.project')];
const dots = $('dots');
projects.forEach(() => dots.appendChild(document.createElement('i')));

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
  [...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === Math.round(at)));
};

// ---------- Run: each scene only draws while it is on screen ----------
const frame = (dt, first) => {
  if (onScreen(home)) drawHole(dt, first);
  if (onScreen(services)) drawCubes(dt);
  if (root.classList.contains('cine')) {
    if (onScreen(about)) drawWords();
    if (onScreen(warp)) drawVortex(dt, first);
    drawWork();
  }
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
  }
};
setMode();

if (still) {
  const once = () => { for (let i = 0; i < 12; i++) drawHole(0.05, i === 0); drawCubes(0); drawHeader(); };
  once();
  addEventListener('resize', once);
  addEventListener('scroll', drawHeader, { passive: true });
  themeBtn.addEventListener('click', () => drawCubes(0));
} else {
  addEventListener('resize', setMode);
  let last = performance.now(), first = true;
  const loop = now => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    frame(dt, first);
    first = false;
    requestAnimationFrame(loop);
  };
  frame(0.016, true);
  requestAnimationFrame(loop);
}
