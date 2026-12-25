(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const seen = (el, fn, o = {}) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), o).observe(el);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rad = d => d * Math.PI / 180;

/* menu */
const mb = $('.menu-btn'), menu = $('#menu');
const setMenu = o => { menu.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Close' : 'Menu'; };
mb.onclick = () => setMenu(!menu.classList.contains('open'));
menu.onclick = e => e.target.closest('a') && setMenu(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); mb.focus(); } });
$$('a', menu).forEach(a => seen($(a.hash), on => a.classList.toggle('on', on), { rootMargin: '-45% 0px -50% 0px' }));

/* a lattice boom from (x1,y1) to (x2,y2), tapered at both ends */
function boom(x1, y1, x2, y2, w, step) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux, t = Math.min(w * 2.4, L * .16);
  const at = (d, s) => { const h = (d < t ? .2 + .8 * d / t : d > L - t ? .2 + .8 * (L - d) / t : 1) * w / 2 * s; return `${(x1 + ux * d + nx * h).toFixed(1)} ${(y1 + uy * d + ny * h).toFixed(1)}`; };
  const side = s => `M${at(0, s)}L${at(t, s)}L${at(L - t, s)}L${at(L, s)}`;
  const n = Math.max(4, Math.round((L - 2 * t) / step)); let z = '';
  for (let i = 0; i <= n; i++) z += (i ? 'L' : 'M') + at(t + (L - 2 * t) * i / n, i % 2 ? 1 : -1);
  return `<path class="st" d="${side(1)}${side(-1)}"/><path class="st thin" d="${z}"/>`;
}
/* crawler body; x,y is the boom foot, facing left (f=1) or right (f=-1) */
const body = (x, y, k, f) => `<g transform="translate(${x} ${y}) scale(${k * f} ${k})"><rect class="dark" x="-62" y="34" width="172" height="46" rx="23"/>${[-40, -8, 24, 56, 88].map(c => `<circle class="whl" cx="${c}" cy="57" r="11"/>`).join('')}<rect class="body" x="-22" y="-14" width="112" height="44" rx="5"/><rect class="dark" x="82" y="-30" width="40" height="62" rx="4"/><path class="body" d="M-58 30v-40l14-22h26v62z"/><path class="glass" d="M-50 6v-14l10-16h12V6z"/></g>`;

/* hero: the load hangs like a pendulum */
const HX = 640, HY = 650, TX = 250, TY = 50;
$('#hc').innerHTML = `<path class="pend" d="M${HX + 70} ${HY - 90}L${TX} ${TY}M${HX + 70} ${HY - 90}L${HX + 86} ${HY - 10}"/><path class="st" d="M${HX + 14} ${HY - 8}L${HX + 70} ${HY - 90}"/>` + boom(HX, HY, TX, TY, 34, 30) + body(HX, HY, 1, 1);
const load = $('#load'), hang = $('#hang'), hr = $('#hr'), rig = $('.rig');
let th = calm ? 0 : .1, om = 0, lift = calm ? 0 : 1, on = true, t0 = 0, raf = 0;
function heroPose() {
  const dy = lift * 118; hang.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`); hr.setAttribute('d', `M${TX} ${TY}V${(146 + dy).toFixed(1)}`);
  load.setAttribute('transform', `rotate(${(th * 57.3).toFixed(2)} ${TX} ${TY})`);
}
function heroTick(t) {
  const dt = Math.min(.033, (t - t0) / 1000 || .016); t0 = t;
  lift += (0 - lift) * dt * 1.5;
  const wind = Math.sin(t / 1900) * .035;
  om += (-6.2 * th - .55 * om + wind) * dt; th = clamp(th + om * dt, -.3, .3); heroPose();
  raf = on ? requestAnimationFrame(heroTick) : 0;
}
heroPose();
if (!calm) {
  seen(rig, v => { on = v; if (v && !raf) { t0 = performance.now(); raf = requestAnimationFrame(heroTick); } });
  load.addEventListener('click', e => { const r = load.getBoundingClientRect(); om += e.clientX < r.left + r.width / 2 ? -.62 : .62; });
  let px = null; load.addEventListener('pointerdown', e => { px = e.clientX; try { load.setPointerCapture(e.pointerId); } catch {} });
  load.addEventListener('pointermove', e => { if (px === null) return; om -= (e.clientX - px) * .009; om = clamp(om, -1.1, 1.1); px = e.clientX; });
  ['pointerup', 'pointercancel'].forEach(n => load.addEventListener(n, () => px = null));
} else $('.nudge').hidden = true;

/* side hoist */
const hoist = $('.hoist'); let tk = false;
const onScroll = () => { tk = false; hoist.style.setProperty('--p', clamp(scrollY / (document.documentElement.scrollHeight - innerHeight), 0, 1).toFixed(4)); };
addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(onScroll); } }, { passive: true }); onScroll();

/* lift planner: invented crane, simple maths */
const S = 9.2, PX = 118, G = 546, PY = G - 26, yard = $('.yard');
$('.grid').innerHTML = [10, 20, 30, 40, 50].map(m => `<path d="M0 ${G - m * S}H640"/><text x="606" y="${G - m * S - 5}">${m} m</text>`).join('');
$('#pc').innerHTML = body(PX, PY, .33, -1);
const cap = (r, l) => Math.min(90, 900 / (r - 1.5)) * (1 - (l - 20) * .007);
const sl = { P: $('#s-load'), R: $('#s-rad'), L: $('#s-boom') };
const goal = { P: +sl.P.value, R: +sl.R.value, L: +sl.L.value }, cur = { ...goal, T: 0 }; goal.T = 0; let vis = false, pr = 0, sw = 0, sv = 0, lastX = null;
const fill = el => el.style.setProperty('--v', (el.value - el.min) / (el.max - el.min) * 100 + '%');
function read() {
  const { P, R, L } = goal, c = cap(R, L), u = P / c * 100, a = Math.acos(R / L) * 57.3;
  const gbp = (120 + P) * 9.81 / 21 * (1 + P * R / 1500);
  for (const k in sl) { sl[k].value = Math.round(goal[k]); fill(sl[k]); }
  $('#o-load').textContent = Math.round(P) + ' t'; $('#o-rad').textContent = Math.round(R) + ' m'; $('#o-boom').textContent = Math.round(L) + ' m';
  $('#g-t').textContent = Math.round(u) + '%'; $('#g-b').style.transform = `scaleX(${Math.min(1, u / 150)})`;
  $('#r-cap').textContent = Math.floor(c) + ' t'; $('#r-ang').textContent = Math.round(a) + '°'; $('#r-gbp').textContent = Math.round(gbp) + ' kPa';
  const st = u <= 75 ? 0 : u <= 100 ? 1 : 2;
  $('.panel').style.setProperty('--c', ['var(--ok)', 'var(--warn)', 'var(--bad)'][st]); goal.T = st === 2 ? 3.4 : 0;
  const msg = ['Good to lift. There is room to spare.', 'Too close to the limit. Bring the load nearer or shorten the boom.', 'No lift. This load is more than the crane can carry out there.'][st];
  const v = $('.verdict'); if (v.textContent !== msg) v.textContent = msg;
  kick();
}
function pose() {
  const { P, R, L } = cur, a = Math.acos(clamp(R / L, 0, .99)), fx = PX + R * S, fy = PY - L * S * Math.sin(a), q = rad(cur.T), ox = 158;
  const tx = ox + (fx - ox) * Math.cos(q) - (fy - G) * Math.sin(q), ty = G + (fx - ox) * Math.sin(q) + (fy - G) * Math.cos(q);
  $('#tip').setAttribute('transform', `rotate(${cur.T.toFixed(2)} ${ox} ${G})`);
  $('#pb').innerHTML = `<path class="pend" d="M${PX - 24} ${PY - 26}L${fx.toFixed(1)} ${fy.toFixed(1)}"/>` + boom(PX, PY, fx, fy, 13, 13);
  const w = 44 + P * 1.15, h = 24 + P * .34, top = G - 26 - h, by = Math.max(ty + 10, top - 34), x = tx + sw;
  $('#pr').setAttribute('d', `M${tx} ${ty}L${x} ${by}`); $('#pk').setAttribute('x', x - 10); $('#pk').setAttribute('y', by - 6);
  $('#ps').setAttribute('d', `M${x} ${by + 10}L${x - w * .38} ${top}M${x} ${by + 10}L${x + w * .38} ${top}`);
  const v = $('#pv'); v.setAttribute('x', x - w / 2); v.setAttribute('y', top); v.setAttribute('width', w); v.setAttribute('height', h);
  $('#pd').setAttribute('d', `M${x - w * .3} ${top + h}h12v7h-12zM${x + w * .3 - 12} ${top + h}h12v7h-12z`);
  const pt = $('#pt'); pt.setAttribute('x', x); pt.setAttribute('y', top + h / 2 + 8); pt.textContent = Math.round(P) + ' t';
  $('#dr').setAttribute('d', `M${PX} ${G + 16}H${tx}M${PX} ${G + 8}v16M${tx} ${G + 8}v16`);
  $('#drt').setAttribute('x', (PX + tx) / 2); $('#drt').setAttribute('y', G + 42); $('#drt').textContent = `Radius ${Math.round(R)} m`;
  const lx = Math.min(tx + 14, 520); $('#dht').setAttribute('x', lx); $('#dht').setAttribute('y', Math.max(24, ty + 4)); $('#dht').textContent = `Boom tip ${Math.round((G - ty) / S)} m`;
  return tx;
}
function plTick() {
  let far = 0; for (const k in cur) { const d = goal[k] - cur[k]; cur[k] += d * .13; far += Math.abs(d); }
  const tx = PX + cur.R * S; if (lastX !== null) sv -= (tx - lastX) * .28; lastX = tx; sv += -sw * .035; sv *= .955; sw = clamp(sw + sv, -26, 26);
  pose(); pr = vis && (far > .02 || Math.abs(sw) > .15 || Math.abs(sv) > .05) ? requestAnimationFrame(plTick) : 0;
}
function kick() { if (calm) { Object.assign(cur, goal); pose(); } else if (!pr) pr = requestAnimationFrame(plTick); }
for (const k in sl) sl[k].oninput = () => {
  goal[k] = +sl[k].value;
  if (k === 'R') goal.L = Math.max(goal.L, Math.ceil(goal.R / .8)); if (k === 'L') goal.R = Math.min(goal.R, Math.floor(goal.L * .8)); read();
};
$('#fix').onclick = () => { let r = goal.R; const need = q => Math.max(20, Math.ceil(q / .8)); while (r > 8 && goal.P / cap(r, need(r)) > .7) r--; goal.R = r; goal.L = need(r); read(); };
seen(yard, v => { vis = v; if (v) kick(); }); pose(); read();

/* sling angle: tension per leg = load / (2 sin angle) */
const ang = $('#s-ang'), HK = 104;
function sling() {
  const d = +ang.value, a = rad(d), y = HK + 140 * Math.tan(a), T = 10 / (2 * Math.sin(a)), hot = clamp((T - 5.5) / 6, 0, 1);
  fill(ang); $('#o-ang').textContent = d + '°';
  const col = `rgb(255,${Math.round(255 - 150 * hot)},${Math.round(255 - 195 * hot)})`;
  [['l', 160], ['r', 440]].forEach(([k, x]) => { const p = $('#sl-' + k); p.setAttribute('d', `M300 ${HK}L${x} ${y}`); p.style.stroke = col; p.style.strokeWidth = 5 + hot * 9; });
  $('#sl-w').setAttribute('transform', `translate(0 ${y})`);
  $('#sl-a').setAttribute('d', `M205 ${y}A45 45 0 0 0 ${160 + 45 * Math.cos(a)} ${y - 45 * Math.sin(a)}`);
  const at = $('#sl-at'); at.setAttribute('x', 214); at.setAttribute('y', y - 10); at.textContent = d + '°';
  [['tl', 78], ['tr', 522]].forEach(([k, x]) => { const e = $('#sl-' + k); e.setAttribute('x', x); e.setAttribute('y', y - 26); e.textContent = T.toFixed(1) + ' t'; e.style.fill = col; });
  const m = d >= 55 ? 'Each leg pulls a little more than half the load. A comfortable angle.' : d > 32 ? 'The pull in each leg is climbing. Longer slings would bring the angle back up.' : d >= 28 ? 'Each leg now pulls about as much as the whole load.' : 'Each leg pulls more than the whole load. Time to change the rigging.';
  const s = $('.sl-say'); if (s.textContent !== m) s.textContent = m;
}
let auto = !calm; ang.oninput = () => { auto = false; sling(); }; sling();
seen($('.slv'), v => {
  if (!v || !auto) return; auto = false; const t1 = performance.now(); let run = true; ang.addEventListener('pointerdown', () => run = false, { once: true });
  (function go(t) { if (!run) return; const p = clamp((t - t1) / 3600, 0, 1); ang.value = Math.round(60 - 32 * Math.sin(p * Math.PI)); sling(); if (p < 1) requestAnimationFrame(go); })(t1);
}, { threshold: .6 });

/* lift plan drawing */
const st = $$('.stages li'), ly = $$('.sheet g'); let far = -1;
const stage = i => { st.forEach((l, j) => l.classList.toggle('on', j === i)); ly.forEach((g, j) => { g.classList.toggle('on', j <= i); g.classList.toggle('now', j === i); }); };
const pick = () => { const mid = innerHeight * (innerWidth > 800 || innerHeight < 520 ? .5 : .74); let b = 0; st.forEach((l, i) => { if (l.getBoundingClientRect().top < mid) b = i; }); if (b !== far) { far = b; stage(b); } };
let near = false; seen($('.work'), v => { near = v; if (v) pick(); }); addEventListener('scroll', () => near && requestAnimationFrame(pick), { passive: true });
if (calm) { st.forEach(l => l.style.opacity = 1); }

/* jobs are lowered into place */
if (!calm) $$('.job').forEach(j => {
  j.style.opacity = 0; let done = false;
  seen(j, v => {
    if (!v || done) return; done = true; j.style.opacity = '';
    j.animate([{ transform: 'translateY(-150px) rotate(-1.6deg)', opacity: 0 }, { transform: 'translateY(-90px) rotate(1.2deg)', opacity: 1, offset: .35 }, { transform: 'translateY(-14px) rotate(-.4deg)', offset: .8 }, { transform: 'none' }], { duration: 1300, easing: 'cubic-bezier(.4,0,.3,1)' });
    $('.sl', j).animate([{ opacity: 1 }, { opacity: 1, offset: .72, transform: 'none' }, { opacity: 0, transform: 'translateY(-50px)' }], { duration: 1900 });
  }, { threshold: .22 });
});

/* copy email */
$('.copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText('aswinmaleth2000@gmail.com'); b.textContent = 'Email copied'; } catch { b.textContent = 'Select the address above to copy'; } setTimeout(() => b.textContent = 'Copy email', 2400); };
})();
