const CONTACT_EMAIL = 'howellsayson@gmail.com';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.getElementById('year').textContent = new Date().getFullYear();

// Light / dark mode: swaps colors (CSS), logos (CSS), tab icon and browser bar color
const root = document.documentElement;
const themeBtn = document.getElementById('theme');
const setTheme = theme => {
  root.dataset.theme = theme;
  document.getElementById('favicon').href = `img/favicon-${theme}.svg`;
  document.getElementById('themeColor').content = theme === 'dark' ? '#0e1726' : '#f6f5f2';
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

// Mobile menu
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
const setMenu = open => {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
};
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

// Hero workflow: light up one step at a time
const steps = [...document.querySelectorAll('#flow li')];
if (still) {
  steps.forEach(li => li.classList.add('done'));
} else {
  let n = 0;
  setInterval(() => {
    n = (n + 1) % (steps.length + 2); // short pause when full
    steps.forEach((li, i) => li.classList.toggle('done', i < n));
  }, 900);
}

// Reveal on scroll
if (!still && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

// Rotate project screenshots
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

// Contact form opens the visitor's email app
document.getElementById('form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const subject = `Project enquiry from ${f.get('name')}`;
  const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
  location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

// ---------- 3D logo: stacked layers give the "h" thickness; scrolling turns it ----------
const spin = document.getElementById('spin');
const DEPTH = 14;
for (let i = DEPTH; i >= 0; i--) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-82 -104 164 186');
  if (i === 0) svg.classList.add('face');
  svg.style.transform = `translateZ(${(DEPTH / 2 - i) * 2}px)`;
  svg.innerHTML = '<use href="#h-mark" x="-82" y="-104" width="164" height="186"/>';
  spin.appendChild(svg);
}

// ---------- Pinned showcase: scrolling moves through the projects in 3D ----------
const work = document.getElementById('work');
const projects = [...work.querySelectorAll('.project')];
const dots = document.getElementById('dots');
projects.forEach(() => dots.appendChild(document.createElement('i')));

let ticking = false;
const draw = () => {
  ticking = false;

  // Logo turns as you scroll: one full turn every 600px
  spin.style.transform = `rotateX(${Math.sin(scrollY / 200) * 12}deg) rotateY(${-25 + scrollY * 0.6}deg)`;

  if (!work.classList.contains('scroll3d')) return;
  const room = work.offsetHeight - (innerHeight - 78);
  const passed = Math.min(Math.max(78 - work.getBoundingClientRect().top, 0), room);
  // Ease between cards so each one rests in the middle for a moment
  const raw = (passed / room) * (projects.length - 1);
  const t = Math.min(Math.max((raw % 1 - 0.2) / 0.6, 0), 1);
  const at = Math.floor(raw) + t * t * (3 - 2 * t);
  projects.forEach((card, i) => {
    const d = i - at;
    const far = Math.abs(d);
    card.style.transform = `translateX(${d * 62}%) translateZ(${-far * 360}px) rotateY(${-d * 38}deg)`;
    card.style.opacity = far < 1 ? 1 - far * 0.35 : Math.max(0.65 - (far - 1) * 0.65, 0);
    card.style.zIndex = 100 - Math.round(far * 20);
  });
  [...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === Math.round(at)));
};
const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };

// Visitors who turned motion off, and very short screens, keep the normal grid
const setMode = () => {
  const on = !still && innerHeight >= 600;
  work.classList.toggle('scroll3d', on);
  if (!on) projects.forEach(card => card.removeAttribute('style'));
  queue();
};
if (!still) {
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', setMode);
  setMode();
}
