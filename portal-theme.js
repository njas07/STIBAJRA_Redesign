const get = selector => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const $ = selector => document.querySelector(selector);
const theme = $('#theme');
function switchTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  get('#slot img').src = dark ? 'assets/login-white.png' : 'assets/login-color.png'
  theme.setAttribute('aria-pressed', String(dark));
  theme.title = dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
}
switchTheme(document.documentElement.dataset.theme === 'dark');
function saveTheme(dark) {
  switchTheme(dark);
  try { localStorage.setItem('stibajra-theme', document.documentElement.dataset.theme); } catch {}
}

let themeDrag, ignoreThemeClick = false;
theme.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  ignoreThemeClick = false;
  const range = theme.clientWidth - theme.querySelector('.knob').offsetWidth;
  const origin = theme.getAttribute('aria-pressed') === 'true' ? range : 0;
  themeDrag = {id:e.pointerId, start:e.clientX, last:e, range, origin, moved:false};
  theme.setPointerCapture(e.pointerId);
  theme.classList.add('dragging');
});
theme.addEventListener('pointermove', e => {
  const d = themeDrag;
  if (!d || d.id !== e.pointerId) return;
  const dx = e.clientX - d.start;
  d.moved ||= Math.abs(dx) > 5;
  if (!d.moved) return;
  const speed = Math.abs(e.clientX-d.last.clientX)/Math.max(8,e.timeStamp-d.last.timeStamp);
  d.last = e;
  theme.style.setProperty('--drag-x',Math.max(0,Math.min(d.range,d.origin+dx))+'px');
  if (!reduced.matches) theme.style.setProperty('--stretch',1+Math.min(.16,speed*.13));
});
function releaseTheme(e) {
  const d = themeDrag;
  if (!d || d.id !== e.pointerId) return;
  themeDrag = null;
  ignoreThemeClick = d.moved || e.type !== 'pointerup';
  theme.classList.remove('dragging');
  theme.style.removeProperty('--drag-x');
  theme.style.removeProperty('--stretch');
  if (d.moved && e.type === 'pointerup') saveTheme(d.origin+e.clientX-d.start >= d.range/2);
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) theme.addEventListener(event,releaseTheme);
theme.onclick = e => {
  if (!ignoreThemeClick || !e.detail) saveTheme(document.documentElement.dataset.theme !== 'dark');
  ignoreThemeClick = false;
};
