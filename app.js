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
  if (on) $('#evt').insertAdjacentHTML('beforeend', `<span class="cell ev" data-e="${i}">${ic(icon)}<span>${say}</span></span>`);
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

// ---- Floema ----
{
  const log = $('#log'), CMDS = {
    'cargo build': [['   Compiling stem v0.3.1', '   Compiling leaf v1.2.0', '   Compiling garden v0.1.0', '    Finished `release` profile in 1.84s'], '1.8 s'],
    'git status': [['On branch main', 'Changes not staged for commit:', '  modified:   beds/tomatoes.md', '  modified:   README.md'], '12 ms'],
    'ls beds': [['basil.md   mint.md   tomatoes.md   thyme.md'], '3 ms'],
    'water roses': [['water: command not found'], 'failed', true],
  };
  let busy = false;
  const cap = c => { const e = document.createElement('div'); e.className = 'cap'; e.innerHTML = `<header><span></span><time></time></header><div></div>`; $('span', e).textContent = c; log.append(e); return e; };
  const done = (e, [out, t, bad]) => { $('div', e).textContent = out.join('\n'); $('time', e).textContent = t; e.classList.toggle('bad', !!bad); };
  done(cap('ls beds'), CMDS['ls beds']); done(cap('git status'), CMDS['git status']);
  const wait = ms => new Promise(r => setTimeout(r, still.matches ? 0 : ms));
  async function go(c) {
    if (busy) return; busy = true; $$('#cmds button').forEach(b => b.disabled = true);
    const e = cap(''), s = $('span', e), [out, t, bad] = CMDS[c]; if (log.children.length > 9) log.firstChild.remove();
    for (let i = 1; i <= c.length; i++) { s.textContent = c.slice(0, i); s.insertAdjacentHTML('beforeend', '<i class="cur go"></i>'); log.scrollTop = 1e6; await wait(38); }
    s.textContent = c; e.classList.add('run'); $('time', e).textContent = 'running';
    for (let i = 1; i <= out.length; i++) { await wait(out.length > 2 ? 340 : 160); $('div', e).textContent = out.slice(0, i).join('\n'); e.style.setProperty('--p', i / out.length * 100 + '%'); log.scrollTop = 1e6; }
    e.classList.remove('run'); done(e, [out, t, bad]); log.scrollTop = 1e6; busy = false; $$('#cmds button').forEach(b => b.disabled = false);
  }
  const el = $('.term'); let greeted; el.onseen = v => { if (v && !greeted) { greeted = true; setTimeout(() => go('cargo build'), 500); } }; eyes.observe(el);
  $('#cmds').innerHTML = Object.keys(CMDS).map(c => `<button class="chip">${c}</button>`).join('');
  $$('#cmds button').forEach((b, i) => b.onclick = () => go(Object.keys(CMDS)[i]));
}

// ---- Rizoma ----
{
  const D = { Documents: [['folder', 'Garden plans', '14 items'], ['folder', 'Letters', '6 items'], ['file', 'planting-calendar.md', '4 KB', '# March\nSow basil indoors.\nPrune the roses.\n\n# April\nTomatoes, under glass.\nMint, in a pot, always.'], ['file', 'seed-order.txt', '1 KB', 'basil      3\nthyme      1\ntomato     6\nsunflower  2'], ['image', 'tissue.webp', '85 KB', 'tissue']],
    Pictures: [['image', 'forest.webp', '272 KB', 'forest'], ['image', 'abyss.webp', '89 KB', 'abyss'], ['image', 'tissue.webp', '85 KB', 'tissue'], ['image', 'paper.webp', '109 KB', 'paper']],
    Music: [['folder', 'Field recordings', '9 items'], ['folder', 'Vinyl', '31 items']], Trash: [] };
  let at = 'Documents', sel = 4;
  const list = $('#files'), f = $('#filter');
  $('#places').innerHTML = Object.keys(D).map(n => `<button>${ic(n === 'Trash' ? 'trash' : n === 'Pictures' ? 'image' : n === 'Music' ? 'media' : 'folder')}${n}</button>`).join('');
  function draw() {
    const rows = D[at].map((r, i) => [r, i]).filter(([r]) => r[1].toLowerCase().includes(f.value.trim().toLowerCase()));
    $$('#places button').forEach(b => b.classList.toggle('on', b.textContent === at));
    list.innerHTML = rows.map(([r, i]) => `<button class="f-row" role="option" data-i="${i}" aria-selected="${i === sel}">${ic(r[0])}<span>${r[1]}</span><span class="m">${r[2]}</span></button>`).join('') || `<p class="human" style="padding:12px">${at === 'Trash' ? 'The trash is empty.' : 'Nothing here has that name.'}</p>`;
    const r = D[at][sel]; $('#prev').innerHTML = !r ? '' : `<div class="pic" ${r[0] === 'image' ? `style="background-image:url(media/${r[3]}.webp)"` : ''}>${r[0] === 'folder' ? ic('folder') : r[0] === 'file' ? esc(r[3]) : ''}</div><b>${r[1]}</b><span class="m">${r[2]}</span>`;
  }
  list.onclick = e => { const b = e.target.closest('.f-row'); if (b) { sel = +b.dataset.i; draw(); $(`[data-i="${sel}"]`, list)?.focus(); } };
  list.onkeydown = e => { const d = { ArrowDown: 'next', ArrowUp: 'previous' }[e.key], n = d && document.activeElement[d + 'ElementSibling']; if (d) { e.preventDefault(); n?.click(); } };
  $$('#places button').forEach(b => b.onclick = () => { at = b.textContent; sel = 0; f.value = ''; draw(); }); f.oninput = draw; draw();
}

// ---- Fitocromo ----
{
  const w = $('#photo'), p = $('#pic'); let z = 1, x = 0, y = 0, h, t;
  const put = () => { const mx = w.clientWidth * (z - 1) / 2, my = w.clientHeight * (z - 1) / 2; x = clamp(x, -mx, mx); y = clamp(y, -my, my); p.style.transform = `translate(${x}px,${y}px) scale(${z})`; w.style.touchAction = z > 1 ? 'none' : 'pan-y'; };
  function zoom(k, cx, cy) { const r = w.getBoundingClientRect(), nz = clamp(z * k, 1, 8), ox = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, oy = (cy ?? r.top + r.height / 2) - r.top - r.height / 2; x = ox - (ox - x) * nz / z; y = oy - (oy - y) * nz / z; z = nz; put(); }
  $('#z-in').onclick = () => zoom(1.6); $('#z-out').onclick = () => zoom(1 / 1.6); $('#z-fit').onclick = () => { z = 1; put(); };
  w.ondblclick = e => { if (!e.target.closest('.float')) z > 1 ? (z = 1, put()) : zoom(2.6, e.clientX, e.clientY); };
  w.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoom(Math.exp(-e.deltaY * .01), e.clientX, e.clientY); } }, { passive: false });
  w.onpointerdown = e => { if (e.target.closest('.float') || z === 1) return; h = [e.clientX - x, e.clientY - y]; w.setPointerCapture(e.pointerId); w.classList.add('held'); };
  w.onpointermove = e => { w.classList.add('near'); clearTimeout(t); t = setTimeout(() => w.classList.remove('near'), 1800); if (h) { x = e.clientX - h[0]; y = e.clientY - h[1]; put(); } };
  w.onpointerup = w.onpointercancel = () => { h = null; w.classList.remove('held'); }; w.onpointerleave = () => w.classList.remove('near');
  w.onkeydown = e => { const k = { '+': 1.6, '=': 1.6, '-': 1 / 1.6 }[e.key]; if (k) zoom(k); if (e.key === '0') { z = 1; put(); } };
}

// ---- Stigma ----
{
  const s = $('#shot'), g = $('#marks'), NS = 'http://www.w3.org/2000/svg', red = '#ff6b5d';
  $('#fake').innerHTML = `<rect x="120" y="70" width="330" height="200" rx="16" fill="#1d2418" stroke="#6a8755"/><text x="146" y="112" font-family="Orbitron" font-weight="600" font-size="17" fill="#eaf1e6">New account</text>${[['Name', 'Rosa Canina'], ['Password', 'thorn-1753'], ['Garden', 'North wall']].map(([a, b], i) => `<text x="146" y="${152 + i * 38}" font-family="IBM Plex Serif" font-size="15" fill="#eaf1e6b0">${a}</text><text x="250" y="${152 + i * 38}" font-family="IBM Plex Serif" font-size="15" fill="#eaf1e6">${b}</text>`).join('')}`;
  let tool = 'arrow', a, cur, marks = [['arrow', 540, 330, 384, 236], ['rect', 236, 208, 370, 240], ['redact', 244, 174, 344, 196], ['step', 118, 70, 118, 70]];
  const mk = ([k, x1, y1, x2, y2], i) => {
    const l = Math.min(x1, x2), t = Math.min(y1, y2), w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
    if (k === 'arrow') { const an = Math.atan2(y2 - y1, x2 - x1), p = d => `${x2 - 20 * Math.cos(an + d)} ${y2 - 20 * Math.sin(an + d)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(.5)}L${x2} ${y2}L${p(-.5)}" fill="none" stroke="${red}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`; }
    if (k === 'rect') return `<rect x="${l}" y="${t}" width="${w}" height="${h}" rx="8" fill="none" stroke="${red}" stroke-width="4"/>`;
    if (k === 'redact') return `<rect x="${l}" y="${t}" width="${w}" height="${h}" rx="4" fill="#0b0d09"/>`;
    const n = marks.slice(0, i + 1).filter(m => m[0] === 'step').length; return `<circle cx="${x2}" cy="${y2}" r="16" fill="${red}"/><text x="${x2}" y="${y2 + 6}" text-anchor="middle" font-family="Orbitron" font-weight="700" font-size="16" fill="#1b0d0b">${n}</text>`;
  };
  const draw = () => g.innerHTML = marks.map(mk).join('');
  const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [Math.round(p.x), Math.round(p.y)]; };
  s.onpointerdown = e => { s.setPointerCapture(e.pointerId); a = at(e); cur = [tool, ...a, ...a]; marks.push(cur); draw(); };
  s.onpointermove = e => { if (cur) { [cur[3], cur[4]] = at(e); draw(); } };
  s.onpointerup = () => { if (cur && cur[0] !== 'step' && Math.hypot(cur[3] - cur[1], cur[4] - cur[2]) < 6) marks.pop(); cur = null; draw(); }; s.onpointercancel = () => { if (cur) marks.pop(); cur = null; draw(); };
  const T = [['arrow', 'Arrow'], ['rect', 'Rectangle'], ['step', 'Numbered step'], ['redact', 'Cover']];
  $('#tools').innerHTML = T.map(([k, n]) => `<button class="cell round" aria-label="${n}" title="${n}" data-k="${k}">${ic(k)}</button>`).join('') + `<button class="cell round" aria-label="Undo" title="Undo" data-k="undo">${ic('undo')}</button>`;
  const pick = () => $$('#tools [data-k]').forEach(b => b.dataset.k !== 'undo' && b.setAttribute('aria-pressed', b.dataset.k === tool));
  $('#tools').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k === 'undo') { marks.pop(); draw(); } else if (k) { tool = k; pick(); } }; pick(); draw();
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

// ---- Filloma ----
{
  const box = $('#pages'), say = $('#pg-say'); let id = 0;
  const leaf = (k, n) => { const L = (y, w) => `<rect x="14" y="${y}" width="${w}" height="3" rx="1.5" fill="#b9b5a8"/>`, col = k ? '#1f6fd0' : '#5f7a2c';
    const art = [`<path d="M50 86C28 72 24 48 50 28C76 48 72 72 50 86Z" fill="${col}"/><path d="M50 92V44" stroke="#fbfaf6" stroke-width="3"/>`, [62, 72, 66, 50].map((w, i) => L(34 + i * 9, w)).join('') + `<rect x="14" y="74" width="72" height="34" rx="3" fill="${col}" opacity=".25"/>`, [20, 34, 28, 46].map((h, i) => `<rect x="${18 + i * 17}" y="${84 - h}" width="11" height="${h}" rx="2" fill="${col}"/>`).join('') + L(94, 70) + L(103, 48), [72, 70, 64, 72, 58, 70, 40].map((w, i) => L(34 + i * 10, w)).join('')][n % 4];
    return `<svg viewBox="0 0 100 130"><rect x="14" y="14" width="${40 + n * 7 % 30}" height="6" rx="2" fill="#33362c"/>${art}<text x="50" y="123" text-anchor="middle" font-size="8" fill="#77746a" font-family="IBM Plex Serif">${n + 1}</text></svg>`; };
  const doc = (k, n) => Array.from({ length: n }, (_, i) => ({ id: ++id, k, n: i, r: 0 }));
  let pages = doc(0, 6), sel = new Set([2]), past = [], joined = 0;
  const keep = () => { past.push(JSON.stringify(pages)); if (past.length > 40) past.shift(); };
  function draw() {
    const old = new Map($$('.page', box).map(e => [+e.dataset.id, e.getBoundingClientRect()]));
    box.innerHTML = pages.map(p => `<button class="page" data-id="${p.id}" aria-pressed="${sel.has(p.id)}" aria-label="Page ${p.n + 1} of ${p.k ? 'the joined document' : 'the first document'}">${leaf(p.k, p.n)}</button>`).join('');
    $$('.page', box).forEach((e, i) => { const r = pages[i].r; $('svg', e).style.transform = `rotate(${r}deg)${r % 180 ? ' scale(.76)' : ''}`; const o = old.get(+e.dataset.id), b = e.getBoundingClientRect();
      if (o && !still.matches && (o.left !== b.left || o.top !== b.top)) e.animate([{ transform: `translate(${o.left - b.left}px,${o.top - b.top}px)` }, { transform: 'none' }], { duration: 250, easing: 'cubic-bezier(.2,.9,.3,1)' }); });
    const docs = new Set(pages.map(p => p.k)).size; say.textContent = pages.length ? `${pages.length} pages, ${docs} document${docs > 1 ? 's' : ''}` : 'No pages left';
    $('#pg-turn').disabled = $('#pg-del').disabled = !sel.size; $('#pg-undo').disabled = !past.length; $('#pg-add').disabled = joined > 0;
  }
  const act = f => { keep(); f(); draw(); };
  $('#pg-turn').onclick = () => { keep(); pages.forEach(p => { if (sel.has(p.id)) { p.r += 90; const s = $(`[data-id="${p.id}"] svg`, box); s.style.transform = `rotate(${p.r}deg)${p.r % 180 ? ' scale(.76)' : ''}`; } }); $('#pg-undo').disabled = false; };
  $('#pg-del').onclick = () => act(() => { pages = pages.filter(p => !sel.has(p.id)); sel.clear(); });
  $('#pg-add').onclick = () => act(() => { const n = doc(1, 3); pages.push(...n); joined++; sel = new Set(n.map(p => p.id)); });
  $('#pg-undo').onclick = () => { if (past.length) { pages = JSON.parse(past.pop()); joined = pages.some(p => p.k) ? 1 : 0; sel = new Set([...sel].filter(i => pages.some(p => p.id === i))); draw(); } };
  let d;
  box.onpointerdown = e => { const p = e.target.closest('.page'); if (p) d = { p, x: e.clientX, y: e.clientY, on: false, id: +p.dataset.id }; };
  addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on && Math.hypot(dx, dy) > 6) { d.on = true; d.p.classList.add('lift'); } if (d.on) d.p.style.transform = `translate(${dx}px,${dy}px)`; });
  const drop = e => { if (!d) return; const q = d; d = null; if (!q.on) return; q.p.classList.remove('lift');
    const over = e.type === 'pointerup' && $$('.page', box).find(o => { const r = o.getBoundingClientRect(); return o !== q.p && e.clientX > r.left - 9 && e.clientX < r.right + 9 && e.clientY > r.top - 9 && e.clientY < r.bottom + 9; });
    if (over) { keep(); const from = pages.findIndex(p => p.id === q.id), to = pages.findIndex(p => p.id === +over.dataset.id); pages.splice(to, 0, pages.splice(from, 1)[0]); }
    sel = new Set([q.id]); draw(); box.dataset.just = '1'; setTimeout(() => delete box.dataset.just, 0); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  box.onclick = e => { const p = e.target.closest('.page'); if (!p || box.dataset.just) return; const i = +p.dataset.id; if (e.ctrlKey || e.metaKey) sel.has(i) ? sel.delete(i) : sel.add(i); else sel = new Set([i]); $$('.page', box).forEach(o => o.setAttribute('aria-pressed', sel.has(+o.dataset.id))); $('#pg-turn').disabled = $('#pg-del').disabled = !sel.size; };
  box.onkeydown = e => { const i = pages.findIndex(p => p.id === +document.activeElement?.dataset?.id), s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s && i >= 0) { e.preventDefault(); const me = pages[i].id; if (e.altKey && pages[i + s]) { act(() => pages.splice(i + s, 0, pages.splice(i, 1)[0])); $(`[data-id="${me}"]`, box).focus(); } else $$('.page', box)[i + s]?.focus(); } };
  draw();
}

// ---- Meristema: + - * / ^ % and brackets, and three pairs of units ----
{
  const U = { km: ['L', 1000], m: ['L', 1], cm: ['L', .01], mi: ['L', 1609.344], ft: ['L', .3048], kg: ['M', 1], g: ['M', .001], lb: ['M', .45359237] };
  function calc(src) {
    const c = src.match(/^\s*(.+?)\s*(km|cm|mi|ft|kg|lb|m|g|c|f)\s+(?:in|to)\s+(km|cm|mi|ft|kg|lb|m|g|c|f)\s*$/i);
    if (c) { const v = calc(c[1]).v, a = c[2].toLowerCase(), b = c[3].toLowerCase(); if (/^[cf]$/.test(a + '') && /^[cf]$/.test(b)) return { v: a === b ? v : a === 'c' ? v * 9 / 5 + 32 : (v - 32) * 5 / 9, u: '°' + b.toUpperCase() }; if (!U[a] || !U[b] || U[a][0] !== U[b][0]) throw 0; return { v: v * U[a][1] / U[b][1], u: b }; }
    const t = src.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.').match(/\d*\.?\d+|[-+*/^%()]/g) || []; if (t.join('') !== src.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.')) throw 0; let i = 0;
    const atom = () => { const k = t[i++]; if (k === '(') { const v = add(); if (t[i++] !== ')') throw 0; return v; } if (k === undefined || isNaN(k)) throw 0; return +k; };
    const pow = () => { const b = atom(); return t[i] === '^' ? (i++, Math.pow(b, un())) : b; };
    const un = () => t[i] === '-' ? (i++, -un()) : t[i] === '+' ? (i++, un()) : pow();
    const mul = () => { let v = un(); while (/^[*/%]$/.test(t[i] || '')) { const o = t[i++], r = un(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; };
    const add = () => { let v = mul(); while (/^[-+]$/.test(t[i] || '')) v = t[i++] === '+' ? v + mul() : v - mul(); return v; };
    const v = add(); if (i < t.length || !isFinite(v)) throw 0; return { v, u: '' };
  }
  const say = s => { try { const { v, u } = calc(s); return +v.toPrecision(10) + (u ? ' ' + u : ''); } catch { return ''; } };
  const inp = $('#sum'), ans = $('#ans'), tape = $('#tape'); let sums = ['1024 / 16', '2 ^ 10 - 24', '42 km in mi'];
  const roll = () => { tape.innerHTML = sums.slice(-6).map(s => `<button aria-label="Use ${esc(s)} again"><span>${esc(s)}</span><b>${esc(say(s))}</b></button>`).join(''); $$('button', tape).forEach((b, i) => b.onclick = () => { inp.value = sums.slice(-6)[i]; live(); inp.focus(); }); };
  const live = () => ans.textContent = say(inp.value);
  inp.oninput = live; inp.onkeydown = e => { if (e.key === 'Enter' && say(inp.value)) { sums.push(inp.value.trim()); inp.value = ''; roll(); live(); } };
  $$('.as').forEach(b => b.onclick = () => { inp.value = b.dataset.s; live(); inp.focus({ preventScroll: true }); }); roll(); live();
}

// ---- Stroma ----
{
  const s = $('#screen'), apps = ['floema', 'rizoma', 'fitocromo', 'sinestesia', 'filloma', 'stigma', 'meristema'], says = ['Scrolling: columns on an endless strip. A new window never shrinks the others.', 'Dwindle: each window halves the space that is left.', 'Monocle: one at a time, the others behind it.'];
  const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), bit = (x, y, w, h, o = 1, r = h / 2, c = 'currentColor') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${o}"/>`;
  const ART = { // each app's window, as seen from afar
    floema: rows(3, i => bit(0, i * 40, 200, 34, .25, 7) + bit(10, i * 40 + 9, 50 + i * 22, 5, 1, 2.5, 'var(--primary)') + bit(10, i * 40 + 20, 130 - i * 24, 4, .8)),
    rizoma: bit(0, 0, 48, 150, .22, 7) + rows(4, i => bit(8, 10 + i * 16, 30, 5, i ? .7 : 1)) + rows(7, i => bit(60, 6 + i * 19, 9, 9, 1, 2.5, 'var(--primary)') + bit(76, 8 + i * 19, 60 + i * 37 % 50, 5, .8)),
    fitocromo: '<image href="media/forest.webp" x="0" y="0" width="200" height="113"/>',
    sinestesia: rows(17, i => { const h = 14 + 80 * Math.abs(Math.sin(i * 1.9)) * (1 - Math.abs(i - 8) / 11); return bit(4 + i * 11.6, 60 - h / 2, 6, h, 1, 3, 'var(--primary)'); }),
    filloma: rows(6, i => bit(8 + i % 3 * 64, (i / 3 | 0) * 74, 52, 66, 1, 3, '#f4f2ea') + rows(4, j => bit(16 + i % 3 * 64, (i / 3 | 0) * 74 + 12 + j * 11, 34 - j * 5, 4, 1, 2, '#aaa798'))),
    stigma: '<image href="media/tissue.webp" x="0" y="0" width="200" height="113"/><path d="M150 90L96 52M112 53L96 52L103 67" fill="none" stroke="#ff6b5d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    meristema: rows(4, i => bit(4, 6 + i * 22, 60 + i * 17 % 40, 5, .8) + bit(160 - i * 6, 4 + i * 22, 36 + i * 6, 8, 1, 4)) + bit(0, 100, 200, 34, .25, 17) + bit(130, 112, 56, 10, 1, 5, 'var(--primary)') };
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
      let e = el.get(k); if (!e) { const a = apps[k % 7]; e = document.createElement('button'); e.className = 'w'; e.innerHTML = `<header><img src="media/${a}.svg" alt=""><span>${a[0].toUpperCase() + a.slice(1)}</span></header><svg class="art" viewBox="0 0 200 150" preserveAspectRatio="xMidYMin meet" aria-hidden="true">${ART[a]}</svg>`; e.setAttribute('aria-label', a); e.onclick = () => { f = ws.indexOf(k); draw(); };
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
