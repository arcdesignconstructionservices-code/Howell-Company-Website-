const CONTACT_EMAIL = 'howellsayson@gmail.com';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const ease = t => t * t * (3 - 2 * t);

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

// ---------- Hero: one example message handled step by step ----------
const EXAMPLES = [
  { from: 'Supplier', subject: 'Invoice for the last delivery',
    body: 'Hi, attached is invoice [INV-0142] for 40 bags of cement. The total is [PHP 11,200], due on [15 January].',
    fields: [['Type', 'Supplier invoice'], ['Number', 'INV-0142'], ['Amount', 'PHP 11,200'], ['Due', '15 January']],
    acts: ['Record saved', 'Payment reminder set', 'Accounts team notified'] },
  { from: 'Site team', subject: 'We are running low',
    body: 'Only [6 buckets] of [white paint] left at the site. Can we get more before [Friday]?',
    fields: [['Type', 'Stock request'], ['Left', '6 buckets'], ['Item', 'White paint'], ['Needed by', 'Friday']],
    acts: ['Stock record updated', 'Purchase request drafted', 'Sent to a manager to approve'] },
  { from: 'Client', subject: 'A question about our schedule',
    body: 'Hello, when does the [kitchen fit-out] start for [unit 4B]? We need to plan around it [next week].',
    fields: [['Type', 'Client question'], ['Topic', 'Kitchen fit-out'], ['Unit', '4B'], ['Timing', 'Next week']],
    acts: ['Schedule looked up', 'Reply drafted', 'Waiting for your review'] },
];
const agent = $('agent'), stateLine = $('state');
const picks = [...$('picks').children];
let timers = [];
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
const say = (text, busy) => {
  stateLine.lastElementChild.textContent = text;
  stateLine.classList.toggle('busy', busy);
};

const play = k => {
  timers.forEach(clearTimeout);
  timers = [];
  const x = EXAMPLES[k];
  picks.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  $('from').textContent = x.from;
  $('subject').textContent = x.subject;
  $('body').innerHTML = x.body.replace(/\[(.+?)\]/g, '<mark>$1</mark>');
  // The first field is the type of message; the rest match the highlighted words
  $('fields').innerHTML = x.fields.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('acts').innerHTML = x.acts.map(a => `<li><i></i>${a}</li>`).join('');
  const marks = $('body').querySelectorAll('mark');
  const fields = [...$('fields').children], acts = [...$('acts').children];

  if (still) {
    [...marks, ...fields, ...acts].forEach(el => el.classList.add('on'));
    say('Handled', false);
    return;
  }
  say('New message', false);
  later(700, () => { say('AI is reading it', true); fields[0].classList.add('on'); });
  marks.forEach((m, i) => later(1300 + i * 600, () => { m.classList.add('on'); fields[i + 1].classList.add('on'); }));
  const start = 1300 + marks.length * 600 + 200;
  later(start, () => say('Doing the routine steps', true));
  acts.forEach((a, i) => later(start + 500 + i * 650, () => a.classList.add('on')));
  const end = start + 500 + acts.length * 650;
  later(end, () => say('Handled', false));
  const next = () => {
    if (onScreen(agent) && !agent.matches(':hover') && !agent.contains(document.activeElement)) play((k + 1) % EXAMPLES.length);
    else later(1000, next);
  };
  later(end + 3500, next);
};
picks.forEach((b, i) => b.addEventListener('click', () => play(i)));
play(0);

// ---------- Approach: words light up ----------
const about = $('about'), manifesto = $('manifesto');
manifesto.innerHTML = manifesto.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
const words = [...manifesto.children];
const drawWords = () => {
  const lit = clamp(progress(about) * 1.25) * words.length;
  words.forEach((w, i) => { w.style.opacity = clamp(lit - i, 0.14, 1); });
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
const frame = () => {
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
  const once = () => { drawHeader(); drawThread(); };
  once();
  addEventListener('resize', once);
  addEventListener('scroll', once, { passive: true });
} else {
  addEventListener('resize', setMode);
  const loop = () => {
    frame();
    requestAnimationFrame(loop);
  };
  loop();
}
