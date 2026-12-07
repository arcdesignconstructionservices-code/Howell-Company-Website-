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
};

// ---------- Approach: words light up ----------
const about = $('about'), manifesto = $('manifesto');
manifesto.innerHTML = manifesto.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
const words = [...manifesto.children];
const drawWords = () => {
  const lit = clamp(progress(about) * 1.8 + 0.15) * words.length;
  words.forEach((w, i) => { w.style.opacity = clamp(lit - i, 0.26, 1); });
};

// ---------- Services: show the screen that matches the active service ----------
const services = $('services');
const items = [...$('list').children];
const screens = [...$('demo').children];
const drawServices = () => {
  if (!root.classList.contains('cine')) return;
  const active = Math.round(progress(services) * (items.length - 1));
  items.forEach((li, n) => li.classList.toggle('on', n === active));
  screens.forEach((s, n) => s.classList.toggle('on', n === active));
};

// ---------- Watch it work: scrolling clears the task list ----------
const warp = $('warp'), flash = $('flash'), done = $('done');
const tasks = [...$('tasks').children];
const setTasks = k => {
  tasks.forEach((li, i) => {
    li.classList.toggle('done', k >= i + 1);
    li.classList.toggle('busy', k > i && k < i + 1);
  });
  done.textContent = Math.min(Math.floor(k), tasks.length);
};
const drawRun = () => {
  const p = progress(warp);
  setTasks(clamp((p - 0.04) / 0.68) * tasks.length);
  flash.style.opacity = clamp((p - 0.8) / 0.12);
};

// ---------- Header switches to white text over the dark scenes ----------
const header = $('top');
const darkAreas = [...document.querySelectorAll('[data-dark]')];
const drawHeader = () => {
  const over = darkAreas.some(el => {
    const r = el.getBoundingClientRect();
    return r.top <= 39 && r.bottom > 39;
  }) && !(flash.style.opacity > 0.5 && warp.getBoundingClientRect().bottom > 39);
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
  if (root.classList.contains('cine')) {
    if (onScreen(about)) drawWords();
    if (onScreen(services)) drawServices();
    if (onScreen(warp)) drawRun();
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
    setTasks(tasks.length);
    flash.style.opacity = '';
  }
};
setMode();

if (still) {
  const once = () => { drawHole(0, true); drawHeader(); drawThread(); };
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
