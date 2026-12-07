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
