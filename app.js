// Bioma suite landing page. One loop for everything that moves: it runs only
// while something has a value to show, and stops with it.
{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const css = n => { const p = document.createElement('i'); p.style.color = `var(${n})`; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };

// ---- the loop, and what it costs (the vitals cell reads this) ----
const jobs = new Set(); let raf = 0, last = 0;
const page = { frames: 0, busy: 0, fps: 0, load: 0 };
function tick(t) {
  const a = performance.now(), dt = Math.min(50, t - last || 16); last = t;
  for (const j of jobs) if (j(t, dt) === false) jobs.delete(j);
  page.frames++; page.busy += performance.now() - a;
  raf = jobs.size ? requestAnimationFrame(tick) : 0;
}
const run = j => { jobs.add(j); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
const seen = new Map();
const eyes = new IntersectionObserver(es => es.forEach(e => { seen.set(e.target, e.isIntersecting); e.target.classList.toggle('off', !e.isIntersecting); e.target.onseen?.(e.isIntersecting); }));

// ---- indicators ----
let uid = 0;
const ind = {
  beat: () => `<svg class="ind" viewBox="0 0 64 64" aria-hidden="true"><circle class="o" cx="32" cy="32" r="24"/><circle class="halo" cx="32" cy="32" r="24"/><circle class="s beat" cx="32" cy="32" r="8"/></svg>`,
  liquid: () => { const i = 'lq' + uid++; return `<svg class="ind" viewBox="0 0 64 64" aria-hidden="true"><circle class="o" cx="32" cy="32" r="24"/><circle class="halo" cx="32" cy="32" r="24"/><clipPath id="${i}"><circle cx="32" cy="32" r="22"/></clipPath><g clip-path="url(#${i})"><g class="liquid"><path class="s drift" d="M-60 10q11.5-5 23 0t23 0 23 0 23 0 23 0 23 0 23 0V80H-60Z"/></g></g></svg>`; },
  orbit: () => `<svg class="ind" viewBox="0 0 64 64" aria-hidden="true"><circle class="o" cx="32" cy="32" r="24"/><circle class="halo" cx="32" cy="32" r="24"/><g class="orbit"><circle class="s" cx="49" cy="15" r="6"/></g></svg>`,
};
const state = v => v < 30 ? 'calm' : v < 80 ? 'active' : 'alert';
function show(el, v, rate) {
  el.style.setProperty('--state', `var(--${state(v)})`); el.classList.toggle('crit', v >= 80);
  el.style.setProperty('--lv', `${46 - v * .44}px`);
  if (rate) { el.style.setProperty('--beat', 60 / (45 + rate * .95) + 's'); el.style.setProperty('--turn', 7 - rate * .06 + 's'); }
}

// ---- palettes ----
const palettes = [
  { n: 'Bioma', w: 'tissue', bg: '#12160f', text: '#eaf1e6', primary: '#b9de6b', secondary: '#3fbfa0' },
  { n: 'Abyss', w: 'abyss', bg: '#101418', text: '#e0e3e8', primary: '#98ccf9', secondary: '#e58abb' },
  { n: 'Forest', w: 'forest', bg: '#13140d', text: '#e4e3d6', primary: '#c2cd7c', secondary: '#a2d0c2' },
  { n: 'Paper', w: 'paper', bg: '#f4f1ea', text: '#1e1b16', primary: '#8a6a12', secondary: '#5e6b5c', light: true },
];
const wall = $('#wall'), low = $('.low'), painters = [];
function paint(i, first) {
  const p = palettes[i];
  for (const k of ['bg', 'text', 'primary', 'secondary']) root.style.setProperty('--' + k, p[k]);
  root.classList.toggle('light', !!p.light); root.style.setProperty('--veil', p.w === 'forest' ? .95 : .35);
  root.style.setProperty('--wall', `url("${new URL(`media/${p.w}.webp`, document.baseURI)}")`);
  const n = document.createElement('i'); n.style.backgroundImage = `url("media/${p.w}.webp")`; n.style.opacity = first ? 1 : 0; wall.append(n);
  if (!first) { n.offsetWidth; n.style.opacity = 1; setTimeout(() => { while (wall.firstChild !== n && wall.contains(n)) wall.firstChild.remove(); }, 700); }
  low.style.background = `url("media/${p.w}.webp") 72% 100%/cover`;
  $$('#pals button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  try { localStorage.setItem('bioma-palette', i); } catch {}
  setTimeout(() => painters.forEach(f => f()), first ? 0 : 300);
}
$('#pals').innerHTML = palettes.map(p => `<button style="background-image:url(media/${p.w}.webp)"><span>${p.n}${[p.bg, p.primary, p.secondary].map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`).join('');
$$('#pals button').forEach((b, i) => b.onclick = () => paint(i));
let kept = 0; try { kept = +localStorage.getItem('bioma-palette') || 0; } catch {}
paint(palettes[kept] ? kept : 0, true);

// ---- membrane ----
const cells = [['#c-clock', '#p-clock'], ['#c-vitals', '#p-vitals'], ['#c-theme', '#p-theme']].map(([c, p]) => [$(c), $(p)]);
const openCell = which => cells.forEach(([c, p]) => { const on = c === which && !p.classList.contains('on'); p.classList.toggle('on', on); c.setAttribute('aria-expanded', on); if (on && c.id === 'c-vitals') readPage(); });
cells.forEach(([c]) => c.onclick = () => openCell(c));
addEventListener('pointerdown', e => { if (!e.target.closest('.panel,.membrane button')) openCell(null); });
addEventListener('keydown', e => { if (e.key === 'Escape') { const o = cells.find(([, p]) => p.classList.contains('on')); if (o) { openCell(null); o[0].focus(); } } });

let shown = -1;
function clock() {
  const d = new Date(), hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('#now').textContent = hm; $('#pie').style.strokeDasharray = `${(d.getMinutes() * 60 + d.getSeconds()) / 36} 100`;
  if (shown !== d.getDate()) { shown = d.getDate(); calendar(0); }
  setTimeout(clock, 1000 - d.getMilliseconds());
}
let month = new Date();
function calendar(step) {
  month = step ? new Date(month.getFullYear(), month.getMonth() + step, 1) : new Date();
  const y = month.getFullYear(), m = month.getMonth(), t = new Date(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
  $('#month').textContent = month.toLocaleDateString('en', { month: 'long', year: 'numeric' });
  $('#cal').innerHTML = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<span>${d}</span>`).join('') + Array.from({ length: 42 }, (_, i) => {
    const d = new Date(y, m, 1 - lead + i); return `<b class="${d.getMonth() !== m ? 'off' : ''} ${d.toDateString() === t.toDateString() ? 'today' : ''}">${d.getDate()}</b>`; }).join('');
}
$('#m-prev').onclick = () => calendar(-1); $('#m-next').onclick = () => calendar(1); clock();

const titleCell = $('.title'), title = $('#title'); let now = 'Bioma', wait;
function rename(t) {
  if (t === now) return; now = t; clearTimeout(wait);
  wait = setTimeout(() => { const a = titleCell.offsetWidth; title.style.opacity = 0; titleCell.style.width = a + 'px';
    setTimeout(() => { title.textContent = now; titleCell.style.width = title.offsetWidth + 30 + 'px'; title.style.opacity = 1; }, 120); }, 180);
}
const spots = $$('[data-title]');
let moved = 0;
function onscroll() {
  moved = performance.now(); let best = spots[0];
  for (const s of spots) if (s.getBoundingClientRect().top < innerHeight * .45) best = s;
  rename(best.dataset.title);
}
addEventListener('scroll', onscroll, { passive: true });

// The page's own vitals: frames drawn, how far it is read, the pointer.
$('#c-vitals').innerHTML = ind.beat() + ind.liquid() + ind.orbit();
$('#pagevit').innerHTML = [['beat', 'Frames drawn'], ['liquid', 'Page read'], ['orbit', 'Pointer']].map(([k, l]) => `<div class="pv">${ind[k]()}<span>${l}</span><b></b></div>`).join('');
let travel = 0, px, py, read = performance.now();
addEventListener('pointermove', e => { if (px !== undefined) travel += Math.hypot(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; }, { passive: true });
function readPage() {
  const t = performance.now(), s = Math.max(.05, (t - read) / 1000); read = t;
  page.fps = page.frames / s; page.load = page.frames ? clamp(page.busy / page.frames / 16.7 * 100, 0, 100) : 0; page.frames = page.busy = 0;
  const speed = travel / s; travel = 0;
  const far = clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight) * 100, 0, 100);
  const vals = [[page.load, page.fps, Math.round(page.fps) + ' /s'], [far * .29, 0, Math.round(far) + '%'], [clamp(speed / 40, 0, 29), 0, Math.round(speed) + ' px/s']];
  const small = $$('#c-vitals svg'), big = $$('#pagevit .pv');
  vals.forEach(([v, r, say], i) => { for (const el of [small[i], big[i]]) {
    show(el, v, i === 0 ? clamp(r, 0, 100) : 0);
    if (i === 1) el.style.setProperty('--lv', `${46 - far * .44}px`);
    if (i === 2) { const o = $('.orbit', el); o.style.animationPlayState = speed > 5 ? 'running' : 'paused'; el.style.setProperty('--turn', '2.5s'); }
    if (i === 0) $('.beat', el).style.animationPlayState = r > .5 ? 'running' : 'paused';
  } $('b', big[i]).textContent = say; });
}
setInterval(() => { if (!document.hidden) readPage(); }, 1000); readPage();

// ---- mycelium: grows while the visitor is idle, withdraws at a move ----
{
  const c = $('#mycelium'), x = c.getContext('2d'), dot = $('#idledot'), says = $('#idletext'), WAIT = 2600;
  let tips = [], n = 0, idle = performance.now(), on = false, ink = '', dpr = 1, W = 0, H = 0, box, grown = false;
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; x.scale(dpr, dpr); x.lineCap = 'round'; ink = css('--primary'); box = $('.say').getBoundingClientRect(); box = { l: box.left - 24, r: box.right + 10, t: box.top + scrollY - 24, b: box.bottom + scrollY + 20 }; }
  function sow() {
    size(); tips = []; n = 0;
    for (let i = 0; i < 9; i++) { const s = Math.random(); tips.push(i % 3 ? { x: W * (.1 + .9 * s), y: H, a: -Math.PI / 2 + (Math.random() - .5), w: 1.7, m: 0 } : { x: W, y: H * (.15 + .8 * s), a: Math.PI + (Math.random() - .5), w: 1.7, m: 60 }); }
  }
  function grow(t) {
    const rest = t - idle, vis = seen.get(c) !== false;
    if (!vis) return on = false;
    dot.style.setProperty('--fill', clamp(rest / WAIT * 100, 0, 100) + '%');
    if (rest < WAIT) return;
    if (!on) { sow(); on = grown = true; c.style.opacity = 1; says.textContent = 'Idle. Move, and it withdraws.'; }
    // The longer the stillness, the faster it grows.
    const steps = clamp(1 + (rest - WAIT) / 6000, 1, 3) | 0;
    x.strokeStyle = ink;
    for (let s = 0; s < steps; s++) for (const p of [...tips]) {
      const q = 2.6, nx = p.x + Math.cos(p.a) * q, ny = p.y + Math.sin(p.a) * q;
      x.globalAlpha = .28 + p.w * .22; x.lineWidth = p.w; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(nx, ny); x.stroke();
      p.x = nx; p.y = ny; p.a += (Math.random() - .5) * .34; p.w = Math.max(.45, p.w * .9985); n++;
      if (Math.random() < .017 && tips.length < 130) { tips.push({ x: nx, y: ny, a: p.a + (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .6), w: p.w * .72, m: Math.random() * 220 }); x.globalAlpha = .7; x.fillStyle = ink; x.beginPath(); x.arc(nx, ny, p.w * 1.1, 0, 7); x.fill(); }
      if (nx < -5 || nx > W + 5 || ny < 60 || ny > H + 5 || (nx > box.l && nx < box.r - p.m && ny > box.t && ny < box.b - p.m * .4)) tips.splice(tips.indexOf(p), 1);
    }
    if (n > 26000 || !tips.length) return false;
  }
  function wake() {
    idle = performance.now();
    if (on) { on = false; c.style.opacity = 0; says.textContent = 'Keep still. Mycelium grows while the desktop is idle.'; setTimeout(() => { if (!on) x.clearRect(0, 0, W, H); }, 480); }
    dot.style.setProperty('--fill', '0%'); clearTimeout(wake.t);
    if (!still.matches) wake.t = setTimeout(() => { if (seen.get(c) !== false) run(grow); }, 700);
  }
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'scroll']) addEventListener(e, wake, { passive: true });
  addEventListener('resize', wake); painters.push(() => ink = css('--primary'));
  eyes.observe(c); if (still.matches) says.textContent = 'Reduced motion is on, so the wallpaper keeps still.'; wake();
}

// ---- the shell: load, cells, events ----
$('#pods').innerHTML = [['beat', 'CPU'], ['liquid', 'RAM'], ['orbit', 'GPU']].map(([k, l]) => `<div class="pod">${ind[k]()}<p>${l}<b></b><span class="sub m"></span></p></div>`).join('');
eyes.observe($('#pods'));
const load = $('#load');
function work() {
  const v = +load.value, vals = [v, 18 + v * .66, clamp(v * 1.12 - 8, 2, 99)]; load.style.setProperty('--v', v + '%');
  $$('.pod').forEach((p, i) => { show(p, vals[i], vals[i]); $('b', p).textContent = Math.round(vals[i]) + '%'; $('.sub', p).textContent = [`${(1.4 + v * .042).toFixed(1)} GHz`, `${(vals[1] * .32).toFixed(1)} GB`, `${(.5 + vals[2] * .024).toFixed(1)} GHz`][i]; });
  $('#loadsay').textContent = v < 30 ? 'Calm: a slow beat, and nothing asks for your eyes.' : v < 80 ? 'Active: the beat quickens, the colour warms.' : 'Alert: the ring sends out a wave until it passes.';
}
load.oninput = work; work();

const CELLS = [
  ['clock', 'Clock', 'The time, and a dial that fills with the hour.', 'Other places, the month with your appointments, a timer and an alarm.'],
  ['workspaces', 'Workspaces', 'The active workspace, by its name or number.', 'The workspaces on that screen.'],
  ['window', 'Window title', 'The title of the window in use.', 'Nothing more: it has said it all.'],
  ['vitals', 'Vitals', 'Processor, memory and graphics as rings that beat and fill.', 'The readings, beside the tasks using them. On a laptop, the time the battery has left.'],
  ['media', 'Media', 'While there is sound: a band that moves with it, and the track.', 'The cover, the progress, the controls.'],
  ['wifi', 'Connectivity', 'The network, with its strength drawn in the glyph.', 'Wi-Fi, wired, Bluetooth, VPN, proxies and printers.'],
  ['bell', 'Notifications', 'A notification, as it arrives.', 'The history.'],
  ['capture', 'Utility', 'The recording, while one runs.', 'Screenshots and recordings, text read from the screen, a colour picker, dictation.'],
  ['launcher', 'Launcher', 'Only its key.', 'Applications, files in your home, and a calculator that answers as you type.'],
  ['actions', 'Quick actions', 'Only its key.', 'A ring of up to eight macros of your own, at the pointer.'],
  ['clipboard', 'Clipboard', 'Only its key.', 'What was copied, text and images. Never what a password manager marks as secret.'],
  ['emoji', 'Emoji', 'Only its key.', 'A search by name. The one you pick lands in the window you came from.'],
  ['shield', 'Privacy', 'While the microphone, a camera or the screen is in use.', 'Who is taking it, one row for each.'],
  ['download', 'Downloads', 'A thread whose light runs as fast as the bytes arrive.', 'Each download with its rate; press one to see the file.'],
  ['performance', 'Performance', 'While performance mode is on.', 'What it has quietened, and which game is holding it on.'],
  ['theme', 'Theme', 'The palette in use.', 'Wallpaper, palette, icons, cursor, and the apps that follow them.'],
];
const bar = $('#cellbar'); bar.innerHTML = CELLS.map(([i, n], k) => `<button class="cell round" role="tab" id="cell-${k}" aria-label="${n}" title="${n}" aria-controls="celltell">${ic(i)}</button>`).join('');
let chosen = 3;
function tell(k) {
  chosen = k; const [, n, rest, open] = CELLS[k];
  $$('button', bar).forEach((b, i) => { b.setAttribute('aria-selected', i === k); b.tabIndex = i === k ? 0 : -1; });
  $('#celltell').innerHTML = `<h3>${n}</h3><div><p class="lab">At rest</p><p>${rest}</p></div><div><p class="lab">Opened</p><p>${open}</p></div>`;
  const b = $$('button', bar)[k].getBoundingClientRect(), o = $('.cells').getBoundingClientRect(); $('#celllink').style.marginLeft = b.left - o.left + b.width / 2 + 'px';
}
$$('button', bar).forEach((b, k) => b.onclick = () => tell(k));
bar.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); tell((chosen + d + CELLS.length) % CELLS.length); $$('button', bar)[chosen].focus(); } };
tell(3); addEventListener('resize', () => { tell(chosen); titleCell.style.width = ''; }); document.fonts?.ready.then(() => tell(chosen));

const EVENTS = [['drive', 'Plug in a stick', 'Unplug it', 'Holiday photos'], ['shield', 'Start a call', 'Hang up', 'Microphone in use'], ['download', 'Download a file', 'Finish it', 'field-guide.pdf']];
$('#evtbtn').innerHTML = EVENTS.map(e => `<button class="btn" aria-pressed="false">${e[1]}</button>`).join('');
$$('#evtbtn button').forEach((b, i) => b.onclick = () => {
  const [icon, yes, no, say] = EVENTS[i], on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? no : yes;
  if (on) $('#evt').insertAdjacentHTML('beforeend', `<span class="cell round ev" title="${say}" data-e="${i}">${ic(icon)}</span>`);
  else $$(`#evt [data-e="${i}"]`).forEach(c => { c.classList.add('bye'); setTimeout(() => c.remove(), 170); });
});
$('#evtbtn button').click();

// ---- segmented controls ----
function seg(el, names, pick) {
  el.style.setProperty('--n', names.length); el.innerHTML = '<i></i>' + names.map(n => `<button role="radio">${n}</button>`).join('');
  const bs = $$('button', el), set = k => { el.style.setProperty('--at', k); bs.forEach((b, i) => { b.setAttribute('aria-checked', i === k); b.tabIndex = i === k ? 0 : -1; }); pick(k); };
  bs.forEach((b, k) => { b.onclick = () => set(k); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const j = (k + d + bs.length) % bs.length; set(j); bs[j].focus(); } }; });
  set(0);
}

// ---- the figures: what each app does, drawn. Not its window: those are in the carousel ----
const NS = 'http://www.w3.org/2000/svg';
const node = (tag, at = {}, into) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); into?.append(e); return e; };
const spot = (s, e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [p.x, p.y]; };
const press = (e, f) => { e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.addEventListener('click', f); e.addEventListener('keydown', v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); f(v); } }); };

// ---- Floema: a vessel, and commands that travel down it as capsules ----
{
  const s = $('#f-floema'), D = 'M-30 170C110 60 230 270 350 170S540 70 670 180';
  const way = node('path', { d: D, class: 'vessel' }, s); node('path', { d: D, class: 'lumen' }, s); const flow = node('g', {}, s), len = way.getTotalLength(), GAP = 92;
  let caps = [];
  const cap = (at, state) => { const g = node('g', { class: 'capsule ' + state }, flow); node('rect', { x: -34, y: -15, width: 68, height: 30, rx: 15 }, g); const f = node('rect', { x: -28, y: -9, width: 0, height: 18, rx: 9, class: 'fill' }, g); return { g, f, at, to: at, state, part: state === 'run' ? 0 : 1 }; };
  const put = c => { const p = way.getPointAtLength(clamp(c.at, 0, len)), q = way.getPointAtLength(clamp(c.at + 2, 0, len)), o = c.at >= len - 2 || c.at <= 0 ? 0 : 1; c.g.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${o ? Math.atan2(q.y - p.y, q.x - p.x) * 57.3 : 0})`); c.f.setAttribute('width', 56 * c.part); c.g.style.opacity = o; };
  function move(t, dt) {
    let busy = false;
    for (const c of caps) { const d = c.to - c.at; if (Math.abs(d) > .4) { c.at += d * (1 - Math.exp(-dt / 190)); busy = true; } else c.at = c.to; if (c.state === 'run' && Math.abs(d) < 30) { c.part = Math.min(1, c.part + dt / c.ms); busy = true; if (c.part === 1) { c.state = c.end; c.g.setAttribute('class', 'capsule ' + c.end); lock(false); } } put(c); }
    caps = caps.filter(c => c.at < len - 2 || (c.g.remove(), false)); return busy;
  }
  const bs = $$('#floema .chip'), lock = v => bs.forEach(b => b.disabled = v);
  function send(end, ms) { lock(true); caps.forEach(c => c.to += GAP); const c = cap(1, 'run'); c.to = 190; c.end = end; c.ms = still.matches ? 1 : ms; caps.push(c); run(move); }
  caps = [cap(558, 'done'), cap(466, 'done'), cap(374, 'bad'), cap(282, 'done')]; caps.forEach(put);
  bs[0].onclick = () => send('done', 500 + Math.random() * 1500); bs[1].onclick = () => send('bad', 350);
  let met; s.onseen = v => { if (v && !met) { met = true; setTimeout(() => send('done', 1400), 400); } }; eyes.observe(s);
}

// ---- Rizoma: a rhizome; every folder is a node that sends up shoots ----
{
  const s = $('#f-rizoma'), Y = 300;
  node('path', { d: `M-10 ${Y + 8}C90 ${Y - 14} 160 ${Y + 18} 250 ${Y}S430 ${Y - 14} 500 ${Y + 4}S600 ${Y + 10} 650 ${Y - 6}`, class: 'root' }, s);
  const shoot = (into, x, y, a, l, kids) => {
    const X = x + Math.cos(a) * l, Z = y + Math.sin(a) * l, g = node('g', { class: 'shoot' }, into); node('path', { d: `M${x} ${y}Q${x + Math.cos(a) * l * .3} ${y - l * .62} ${X} ${Z}`, pathLength: 1, class: 'stem' }, g);
    if (kids) knot(g, X, Z, a, l, kids); else { const w = a * 57.3 + 90; node('path', { d: 'M0 4C-9 -5 -8 -17 0 -26C8 -17 9 -5 0 4Z', transform: `translate(${X} ${Z}) rotate(${w})`, class: 'bud' }, g); }
  };
  function knot(into, x, y, a, l, kids, open) {
    const g = node('g', { class: 'knot' }, into), up = node('g', { class: 'up' }, g), n = kids.length, wide = a === null ? 1.5 : 1.15, mid = a === null ? -Math.PI / 2 : a * .45 - Math.PI / 2 * .55;
    kids.forEach((k, i) => shoot(up, x, y, mid + (n > 1 ? (i / (n - 1) - .5) * wide : 0), a === null ? 118 + (i % 2) * 26 : l * .62, k));
    const c = node('circle', { cx: x, cy: y, r: a === null ? 15 : 10, class: 'seed', 'aria-label': 'A folder', 'aria-expanded': !!open }, g); g.classList.toggle('open', !!open);
    press(c, () => c.setAttribute('aria-expanded', g.classList.toggle('open')));
  }
  knot(s, 88, 296, null, 0, [0, 0, 0]); knot(s, 252, 300, null, 0, [0, [0, 0, 0], 0], true); knot(s, 412, 296, null, 0, [0, 0]); knot(s, 546, 304, null, 0, [[0, 0], 0], true); $$('.up .seed', s)[0].dispatchEvent(new Event('click'));
}

// ---- Fitocromo: light on a field of cells; where you look, they open ----
{
  const c = $('#f-fitocromo'), x = c.getContext('2d'), N = 46, M = 29, img = new Image(); let px, W, H, at = [.62, .52], to = [.62, .52];
  function draw() {
    const d = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    const s = W / N, R = W * .23;
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const cx = (i + .5) * s, cy = (j + .5) * s, q = Math.max(0, 1 - Math.hypot(cx - at[0] * W, cy - at[1] * H) / R), k = (j * N + i) * 4, l = px ? (px[k] + px[k + 1] + px[k + 2]) / 765 : .4;
      x.globalAlpha = .62 + .38 * Math.min(1, q * 2.4); const lum = v => 255 * (.1 + .9 * (v / 255) ** .62) | 0; x.fillStyle = px ? `rgb(${lum(px[k])},${lum(px[k + 1])},${lum(px[k + 2])})` : '#7fae5b'; x.beginPath(); x.arc(cx, cy, s * Math.min(.5, .12 + .26 * Math.sqrt(l) + .26 * Math.sqrt(q)), 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  const move = (t, dt) => { const k = still.matches ? 1 : 1 - Math.exp(-dt / 70); at = at.map((v, i) => v + (to[i] - v) * k); draw(); return Math.hypot(to[0] - at[0], to[1] - at[1]) > .001; };
  c.onpointermove = e => { const r = c.getBoundingClientRect(); to = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; run(move); };
  c.onpointerdown = c.onpointermove;
  img.onload = () => { try { const o = document.createElement('canvas'), y = o.getContext('2d'); o.width = N; o.height = M; y.drawImage(img, 0, 0, N, M); px = y.getImageData(0, 0, N, M).data; } catch {} draw(); };
  img.src = 'media/forest.webp'; new ResizeObserver(draw).observe(c);
}

// ---- Stigma: marks laid on a scatter of pollen, every one still movable ----
{
  const s = $('#f-stigma'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 210; i++) { const a = i * 2.39996, r = 13.6 * Math.sqrt(i); node('circle', { cx: 320 + Math.cos(a) * r * 1.5 + rnd() * 8, cy: 200 + Math.sin(a) * r * .92 + rnd() * 8, r: 1.8 + rnd() * 2.6, class: 'grain' }, s); }
  node('circle', { cx: 408, cy: 158, r: 11, class: 'pollen' }, s);
  const mark = (x, y, html, name) => {
    const g = node('g', { class: 'mark', tabindex: 0, role: 'img', 'aria-label': name + ': drag it, or use the arrow keys' }, s); g.innerHTML = html; let h; const put = () => g.setAttribute('transform', `translate(${x} ${y})`); put();
    g.onpointerdown = e => { const p = spot(s, e); h = [p[0] - x, p[1] - y]; g.setPointerCapture(e.pointerId); }; g.onpointermove = e => { if (h) { const p = spot(s, e); x = clamp(p[0] - h[0], 30, 610); y = clamp(p[1] - h[1], 30, 370); put(); } }; g.onpointerup = g.onpointercancel = () => h = null;
    g.onkeydown = e => { const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (d) { e.preventDefault(); x = clamp(x + d[0], 30, 610); y = clamp(y + d[1], 30, 370); put(); } };
  };
  mark(204, 262, '<rect x="-72" y="-22" width="144" height="44" rx="10" class="cover"/>', 'A cover');
  mark(408, 158, '<circle r="40" class="ink"/><circle r="40" class="grab"/>', 'A ring');
  mark(540, 290, '<path d="M0 0C-14 -48 -46 -78 -92 -94M-66 -98L-92 -94L-78 -71" class="ink"/><path d="M0 0C-14 -48 -46 -78 -92 -94" class="grab"/>', 'An arrow');
  mark(352, 104, '<circle r="17" class="step"/><text y="6" text-anchor="middle">1</text>', 'A numbered step');
}

// ---- Filloma: pages are leaves on a stem; the veins number them ----
{
  const s = $('#f-filloma'), b = $('#f-join'), say = $('#f-say'); node('path', { d: 'M10 266C150 250 300 284 440 264S600 258 632 262', class: 'root' }, s);
  let leaves = [], joined = false;
  const leaf = (n, other) => {
    const g = node('g', { class: 'leaf' + (other ? ' other' : '') }, s), t = node('g', { class: 'turn' }, g); node('path', { d: 'M0 0C-46 -34 -44 -104 0 -150C44 -104 46 -34 0 0Z', class: 'blade' }, t); node('path', { d: 'M0 0V-132', class: 'vein' }, t);
    for (let i = 0; i < n; i++) node('path', { d: `M0 ${-26 - i * 15}Q-14 ${-34 - i * 15} -23 ${-46 - i * 15}M0 ${-26 - i * 15}Q14 ${-34 - i * 15} 23 ${-46 - i * 15}`, class: 'vein' }, t);
    const o = { g, t, n, other, r: 0, x: 660 }; g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', `Page ${n} of the ${other ? 'second' : 'first'} document: press to turn it, arrow keys to move it`);
    let h; g.onpointerdown = e => { h = { x: spot(s, e)[0], on: false }; g.setPointerCapture(e.pointerId); };
    g.onpointermove = e => { if (!h) return; const X = spot(s, e)[0]; if (!h.on && Math.abs(X - h.x) > 7) { h.on = true; g.classList.add('held'); } if (h.on) { const w = slot(), k = clamp(Math.round((X - w / 2 - 20) / w), 0, leaves.length - 1), i = leaves.indexOf(o); if (k !== i) { leaves.splice(k, 0, leaves.splice(i, 1)[0]); lay(); } o.x = X; g.style.transform = `translate(${X}px,250px)`; } };
    g.onpointerup = g.onpointercancel = e => { const q = h; h = null; g.classList.remove('held'); if (q?.on) lay(); else if (q && e.type === 'pointerup') turn(o); };
    g.onkeydown = e => { const i = leaves.indexOf(o), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(o); } else if (d && leaves[i + d]) { e.preventDefault(); leaves.splice(i + d, 0, leaves.splice(i, 1)[0]); lay(); } };
    return o;
  };
  const slot = () => 600 / leaves.length, turn = o => { o.r += 90; lay(); };
  function lay() { const w = slot(), z = Math.min(1, w / 98); leaves.forEach((o, i) => { o.x = 20 + w * (i + .5); if (!o.g.classList.contains('held')) o.g.style.transform = `translate(${o.x}px,${264 + (i % 2 ? 4 : -2)}px)`; o.t.style.transform = `scale(${z}) translateY(-75px) rotate(${o.r}deg) translateY(75px)`; }); say.textContent = `${leaves.length} pages, ${joined ? 'two documents in one' : 'one document'}`; }
  leaves = [1, 2, 3, 4, 5].map(n => leaf(n)); lay();
  b.onclick = () => { joined = !joined; if (joined) { const more = [1, 2, 3].map(n => leaf(n, true)); more.forEach(o => o.g.style.transform = 'translate(700px,264px)'); s.getBoundingClientRect(); leaves.push(...more); } else leaves = leaves.filter(o => !o.other || (o.g.remove(), false)); $('.ic', b).style.display = joined ? 'none' : ''; $('span', b).textContent = joined ? 'Take it out again' : 'Join another document'; lay(); };
}

// ---- Meristema: a number is a tissue; the sums divide and multiply its cells ----
{
  const s = $('#f-meristema'), say = $('#f-sum'), bs = $$('#meristema .chip'), MAX = 96; let n = 0, cells = [];
  const OPS = [['×', 2, v => v * 2], ['+', 3, v => v + 3], ['−', 1, v => v - 1], ['÷', 2, v => v / 2]];
  const at = (i, k) => { const r = k === 1 ? 0 : Math.min(38, 172 / Math.sqrt(k)) * Math.sqrt(i + .5), a = i * 2.39996; return [320 + Math.cos(a) * r, 200 + Math.sin(a) * r]; };
  function grow(k, text) {
    const R = k === 1 ? 44 : Math.min(38, 172 / Math.sqrt(k)) * .84, was = n; while (cells.length < k) { const i = cells.length, g = node('g', { class: 'cyte' }, s), p = was ? at(i % was, was) : [320, 200]; node('circle', { r: R }, g); node('circle', { r: R * .3, class: 'core' }, g); g.style.transform = `translate(${p[0]}px,${p[1]}px)`; cells.push(g); }
    s.getBoundingClientRect(); cells.splice(k).forEach((g, i) => { const p = at(i % k, k); g.style.transform = `translate(${p[0]}px,${p[1]}px)`; g.style.opacity = 0; setTimeout(() => g.remove(), 260); });
    cells.forEach((g, i) => { const p = at(i, k); g.style.transform = `translate(${p[0]}px,${p[1]}px)`; g.children[0].style.r = R + 'px'; g.children[1].style.r = R * .3 + 'px'; });
    n = k; say.innerHTML = text; bs.forEach((b, i) => { const v = OPS[i][2](n); b.disabled = v < 1 || v > MAX || v % 1 !== 0; });
  }
  bs.forEach((b, i) => b.onclick = () => { const [o, k, f] = OPS[i], v = f(n); grow(v, `${n} ${o} ${k} = <b>${v}</b>`); }); grow(8, '4 × 2 = <b>8</b>');
}

// ---- the carousel: the real windows ----
{
  const strip = $('#strip'), figs = $$('figure', strip), tabs = $('#shot-tabs'), big = $('#big'); let k = -1;
  tabs.innerHTML = figs.map(f => { const n = f.dataset.n; return `<button class="cell round" aria-label="${n}" title="${n}"><img src="media/${n.toLowerCase()}.svg" alt="" width="28" height="28"></button>`; }).join('');
  const bs = $$('button', tabs), go = i => strip.scrollTo({ left: figs[i].offsetLeft - (strip.clientWidth - figs[i].offsetWidth) / 2, behavior: still.matches ? 'instant' : 'smooth' });
  const mark = () => { const m = strip.scrollLeft + strip.clientWidth / 2; let b = 0; figs.forEach((f, i) => { if (Math.abs(f.offsetLeft + f.offsetWidth / 2 - m) < Math.abs(figs[b].offsetLeft + figs[b].offsetWidth / 2 - m)) b = i; }); if (b !== k) { k = b; bs.forEach((e, i) => e.setAttribute('aria-current', i === k)); $('#shot-prev').disabled = !k; $('#shot-next').disabled = k === figs.length - 1; } };
  bs.forEach((b, i) => b.onclick = () => go(i)); $('#shot-prev').onclick = () => go(Math.max(0, k - 1)); $('#shot-next').onclick = () => go(Math.min(figs.length - 1, k + 1));
  strip.onscroll = mark; strip.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && figs[k + d]) { e.preventDefault(); go(k + d); } }; mark();
  $$('button', strip).forEach((b, i) => b.onclick = () => { if (i !== k) return go(i); const m = $('img', b); $('img', big).src = m.src; $('img', big).alt = m.alt; big.showModal(); }); big.onclick = () => big.close();
  $$('[data-shot]').forEach(a => a.onclick = e => { e.preventDefault(); $('#shots').scrollIntoView({ block: 'center' }); go(figs.findIndex(f => f.dataset.n === a.dataset.shot)); });
}

// ---- Sinestesia: the browser plays, an analyser listens, the canvas draws ----
{
  const c = $('#spec'), x = c.getContext('2d'), band = $('#band'), bx = band.getContext('2d'), btn = $('#play'), cell = $('#c-media');
  let ac, an, out, data, playing = false, timer, fx = 0, step = 0, W = 0, H = 0, level = new Float32Array(72), colours;
  const tones = () => colours = [css('--primary'), css('--secondary'), css('--line')];
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); };
  function draw() {
    x.clearRect(0, 0, W, H); const wide = innerWidth > 980, cx = wide ? W * .7 : W / 2, cy = wide ? H / 2 : 200, R = wide ? Math.min(H * .24, W * .2) : 92, n = level.length;
    x.lineCap = 'round'; const gr = x.createLinearGradient(0, cy - R * 2, 0, cy + R * 2); gr.addColorStop(0, colours[0]); gr.addColorStop(1, colours[1]); x.strokeStyle = x.fillStyle = gr;
    if (fx === 0) { x.lineWidth = Math.max(2, R * .045); for (let i = 0; i < n * 2; i++) { const v = level[i < n ? i : 2 * n - 1 - i], a = Math.PI / 2 + i / (n * 2) * Math.PI * 2, r = R + 3; x.beginPath(); x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.lineTo(cx + Math.cos(a) * (r + 2 + v * R * .78), cy + Math.sin(a) * (r + 2 + v * R * .78)); x.stroke(); } }
    if (fx === 1) { const w = wide ? W * .46 : W * .88, m = 48, s = w / m; for (let i = 0; i < m; i++) { const v = level[Math.abs(i - m / 2 + .5) * 2 | 0], h = 5 + v * R * 3; x.beginPath(); x.roundRect(cx - w / 2 + i * s, cy - h / 2, s * .56, h, s * .28); x.fill(); } }
    if (fx === 2) { const w = wide ? W * .48 : W; for (let k = 0; k < 3; k++) { x.globalAlpha = 1 - k * .32; x.lineWidth = 3 - k * .7; x.beginPath(); for (let i = 0; i <= 120; i++) { const u = i / 120, v = level[Math.abs(u - .5) * 2 * (n - 1) | 0], e = Math.sin(u * Math.PI), py = cy + Math.sin(i * .42 + k) * v * R * 1.5 * e; i ? x.lineTo(cx - w / 2 + u * w, py) : x.moveTo(cx - w / 2, py); } x.stroke(); } x.globalAlpha = 1; }
  }
  function frame() {
    let sum = 0;
    if (an) { an.getByteFrequencyData(data); for (let i = 0; i < level.length; i++) { const v = (data[2 + Math.floor(Math.pow(i / level.length, 1.7) * 260)] / 255) ** 1.5; level[i] += (v - level[i]) * (v > level[i] ? .5 : .13); sum += level[i]; } }
    if (seen.get(c) !== false) draw();
    if (!cell.hidden) { bx.clearRect(0, 0, 96, 36); bx.fillStyle = colours[0]; for (let i = 0; i < 9; i++) { const h = 4 + level[i * 5] * 30; bx.beginPath(); bx.roundRect(4 + i * 10, 18 - h / 2, 5, h, 2.5); bx.fill(); } }
    if (!playing && sum < .15) { level.fill(0); draw(); return false; }
  }
  const S = [0, 3, 5, 7, 10], R = [0, -4, 3, -2]; // A minor pentatonic over Am F C G
  const hz = n => 220 * 2 ** (n / 12);
  function note(f, t, d, g, type) { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .012); e.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(e).connect(out); o.start(t); o.stop(t + d + .05); }
  let next = 0;
  function compose() { while (next < ac.currentTime + .3) { const b = step % 16, r = R[(step >> 4) % 4]; if (b % 8 === 0) { note(hz(r - 24), next, 1.5, .34, 'sine'); note(hz(r - 12), next, 1.7, .1, 'triangle'); } if (b % 4 === 0) note(b % 8 ? 190 : 62, next, .13, .28, 'sine'); if (Math.random() < .62) note(hz(S[Math.random() * 5 | 0] + (Math.random() < .35 ? 24 : 12)), next, .7, .085, 'triangle'); if (b === 0) [0, 7, 12].forEach(k => note(hz(r + k), next, 2.6, .05, 'sawtooth')); next += .16; step++; } }
  function toggle() {
    playing = !playing; btn.innerHTML = ic(playing ? 'stop' : 'play') + `<span>${playing ? 'Stop' : 'Play something'}</span>`; cell.hidden = !playing;
    if (playing) {
      if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); an = ac.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .6; data = new Uint8Array(an.frequencyBinCount); out = ac.createGain(); const lp = ac.createBiquadFilter(), dl = ac.createDelay(1), fb = ac.createGain(); lp.frequency.value = 5200; dl.delayTime.value = .32; fb.gain.value = .34; out.connect(lp); lp.connect(an); lp.connect(dl); dl.connect(fb).connect(dl); fb.connect(an); an.connect(ac.destination); }
      ac.resume(); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(.75, ac.currentTime, .05); next = ac.currentTime + .06; compose(); timer = setInterval(compose, 100); run(frame);
    } else { clearInterval(timer); out.gain.setTargetAtTime(0, ac.currentTime, .12); }
  }
  btn.onclick = toggle; cell.onclick = toggle; tones(); size(); eyes.observe(c);
  seg($('#fx'), ['Radial', 'Bars', 'Line'], k => { fx = k; draw(); });
  new ResizeObserver(() => { size(); draw(); }).observe(c); painters.push(() => { tones(); draw(); });
}

// ---- Stroma ----
{
  const s = $('#screen'), apps = ['floema', 'rizoma', 'fitocromo', 'sinestesia', 'filloma', 'stigma', 'meristema'], says = ['Scrolling: columns on an endless strip. A new window never shrinks the others.', 'Dwindle: each window halves the space that is left.', 'Monocle: one at a time, the others behind it.'];
  let ws = [0, 1, 2], f = 1, mode = 0, n = 3;
  const el = new Map();
  function draw() {
    const W = s.clientWidth, H = s.clientHeight, g = 12, h = H - 2 * g, L = ws.length;
    for (const [k, e] of el) if (!ws.includes(k)) { e.style.opacity = 0; e.disabled = true; setTimeout(() => e.remove(), 160); el.delete(k); }
    const cw = Math.min(W * (W < 600 ? .62 : .42), 480), all = L * (cw + g) + g, off = all <= W ? (W - all) / 2 : clamp(W / 2 - (g + f * (cw + g) + cw / 2), W - all, 0);
    let r = [g, g, W - 2 * g, h];
    ws.forEach((k, i) => {
      let b; if (mode === 0) b = [off + g + i * (cw + g), g, cw, h];
      else if (mode === 2) b = [g, g, W - 2 * g, h];
      else if (i === L - 1) b = r; else if (i % 2) { b = [r[0], r[1], r[2], (r[3] - g) / 2]; r = [r[0], r[1] + b[3] + g, r[2], b[3]]; } else { b = [r[0], r[1], (r[2] - g) / 2, r[3]]; r = [r[0] + b[2] + g, r[1], b[2], r[3]]; }
      let e = el.get(k); if (!e) { const a = apps[k % 7]; e = document.createElement('button'); e.className = 'w'; e.innerHTML = `<img src="media/${a}.svg" alt="">`; e.setAttribute('aria-label', a); e.onclick = () => { f = ws.indexOf(k); draw(); };
        Object.assign(e.style, { left: b[0] + b[2] / 2 + 'px', top: b[1] + b[3] / 2 + 'px', width: 0, height: 0 }); s.append(e); el.set(k, e); e.offsetWidth; }
      Object.assign(e.style, { left: b[0] + 'px', top: b[1] + 'px', width: b[2] + 'px', height: b[3] + 'px', zIndex: i === f ? 2 : 1, opacity: mode === 2 && i !== f ? 0 : 1 }); e.classList.toggle('f', i === f);
    });
    $('#w-add').disabled = L > 5; $('#w-del').disabled = !L; $('#laysay').textContent = L ? says[mode] : 'An empty room.';
  }
  $('#w-add').onclick = () => { ws.splice(f + 1, 0, n++); f = ws.length > 1 ? f + 1 : 0; draw(); };
  $('#w-del').onclick = () => { ws.splice(f, 1); f = clamp(f, 0, Math.max(0, ws.length - 1)); draw(); };
  seg($('#lay'), ['Scrolling', 'Dwindle', 'Monocle'], k => { mode = k; draw(); }); new ResizeObserver(draw).observe(s);
}

// ---- Genoma ----
{
  const b = $('#gbox'), [w, h, r, f] = ['#gw', '#gh', '#gr', '#gf'].map(q => $(q));
  const draw = () => Object.assign(b.style, { width: clamp(+w.value || 0, 20, 420) + 'px', height: clamp(+h.value || 0, 20, 220) + 'px', borderRadius: clamp(+r.value || 0, 0, 110) + 'px', background: f.value === 'cell' ? 'var(--glass)' : `var(--${f.value})` });
  [w, h, r, f].forEach(e => e.oninput = draw); draw();
}

// ---- install ----
const CMD = [['The whole suite', 'paru -S bioma-shell stroma floema rizoma fitocromo sinestesia meristema stigma filloma xdg-terminal-exec'], ['Shell and Stroma', 'paru -S bioma-shell stroma floema xdg-terminal-exec'], ['Shell on niri', 'paru -S bioma-shell niri'], ['One app', 'paru -S floema']];
$('#installs').innerHTML = CMD.map(([n, c]) => `<div class="cmd"><b>${n}</b><code>${c}</code><button class="btn">Copy</button></div>`).join('');
$$('.cmd .btn').forEach((b, i) => b.onclick = async () => { try { await navigator.clipboard.writeText(CMD[i][1]); b.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('code', b.parentNode)); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selected'; } setTimeout(() => b.textContent = 'Copy', 1600); });
$('#links').innerHTML = ['Bioma', 'Stroma', 'Genoma', 'Floema', 'Rizoma', 'Fitocromo', 'Stigma', 'Sinestesia', 'Filloma', 'Meristema'].map(n => `<a href="https://github.com/AkusenArcade/${n}"><img src="media/${n.toLowerCase()}.svg" alt="">${n}</a>`).join('') + `<a href="https://matrix.to/#/#bioma---a-living-shell-for-the-linux-desktop:matrix.org">${ic('bell')}Community on Matrix</a>`;
onscroll();
}
