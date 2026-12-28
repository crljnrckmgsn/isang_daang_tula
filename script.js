const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad = n => String(n).padStart(3, '0');

const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X'];
$('#message').textContent = AUTHOR_MESSAGE;
if (!LETTER) $('#letterlink').hidden = true;

// Saved state (storage may be blocked, so failures are ignored)
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const read = new Set(load('read', [])), favs = new Set(load('favs', []));
const prefs = load('prefs', { size: 1.15, wide: false, dark: false });

// All 100 slots; any number without text is reported as missing
const all = Array.from({ length: 100 }, (_, i) =>
  POEMS.find(p => p.number === i + 1 && p.text.trim()) || { number: i + 1, missing: true });
const chapterName = p => CHAPTERS[p.chapter - 1]?.title || 'Chapter not yet assigned';

const card = p => p.missing
  ? `<div class="card missing"><b>${pad(p.number)}</b> Not yet added</div>`
  : `<a class="card" href="#read/${p.number}"><b>${pad(p.number)}</b> <h4>${esc(p.title)}</h4>
     <p>${esc(p.text.trim().split('\n').slice(0, 2).join('\n'))}</p>
     <small>${favs.has(p.number) ? '♥ Favorite ' : ''}${read.has(p.number) ? '✓ Read' : ''}</small></a>`;
const grid = ps => `<div class="grid">${ps.map(card).join('')}</div>`;

function renderList() {
  const q = $('#q').value.trim().toLowerCase(), f = Number($('#filter').value);
  const hits = all.filter(p => (!f || p.chapter === f) && (!q ||
    (/^\d+$/.test(q) ? p.number === Number(q)
      : !p.missing && `${p.title} ${chapterName(p)} ${p.text}`.toLowerCase().includes(q))));
  const groups = [...CHAPTERS.keys()].map(i => i + 1).map(c => {
    const ps = hits.filter(p => p.chapter === c);
    if (!ps.length) return '';
    return `<div class="${c % 2 ? '' : 'alt'}"><h3>${'Kabanata ' + ROMAN[c-1] + ': ' + esc(CHAPTERS[c-1].title)}</h3>
      <p>${esc(CHAPTERS[c-1].description)}</p>${grid(ps)}</div>`;
  }).join('');
  $('#list').innerHTML = groups || '<p>No poems match. Try another word or chapter.</p>';
}

function renderReader(n) {
  const p = all[n - 1];
  if (!p) return location.hash = 'collection';
  if (!p.missing) { read.add(n); save('read', [...read]); }
  const link = (m, label) => all[m - 1] ? `<a href="#read/${m}">${label}</a>` : '<span></span>';
  $('#reader').innerHTML = `<small>Poem ${pad(n)}, ${esc(p.missing ? 'not yet added' : chapterName(p))}</small>
    <h2>${esc(p.missing ? 'This page is waiting' : p.title)}</h2>
    <div class="poem">${esc(p.missing ? 'This poem has not been added to the manuscript.' : p.text)}</div>
    <p class="sub">I love you, my Louise</p>
    ${p.missing ? '' : `<button id="fav" aria-pressed="${favs.has(n)}">${favs.has(n) ? '♥ Saved' : '♡ Save to favorites'}</button>`}
    <div class="pager">${link(n - 1, 'Previous poem')}
    <a href="#${p.chapter ? 'chapter/' + p.chapter : 'collection'}">Back to chapter</a>
    ${n === 100 ? '<a href="#final">The Final Page</a>' : link(n + 1, 'Next poem')}</div>`;
  if ($('#fav')) $('#fav').onclick = () => {
    favs.has(n) ? favs.delete(n) : favs.add(n);
    save('favs', [...favs]); renderReader(n);
  };
}

// Hash routing, so Back and bookmarks work
function route() {
  let [view, arg] = (location.hash.slice(1) || 'home').split('/');
  if (view === 'chapter') { $('#filter').value = arg; $('#q').value = ''; view = 'collection'; }
  if (!$(`[data-view="${view}"]`)) view = 'home';
  document.querySelectorAll('[data-view]').forEach(s => s.hidden = s.dataset.view !== view);
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + view));
  $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false);
  if (view === 'read') renderReader(Number(arg));
  renderList();
  const total = all.filter(p => !p.missing);
  const done = total.filter(p => read.has(p.number)).length;
  $('#progress').textContent = `${done} read, ${100 - done} remaining, ${done}% complete.`;
  $('#bar').value = done;
  const liked = total.filter(p => favs.has(p.number));
  $('#favs').innerHTML = liked.length ? grid(liked) : '<p>Open a poem and save it to find it here.</p>';
  const doc = total.filter(p => /future\s+doctor/i.test(p.text));
  $('#doctor').innerHTML = doc.length ? grid(doc) : '<p>Poems that say “my future doctor” will gather here once added.</p>';
  scrollTo(0, 0);
}

function applyPrefs() {
  document.documentElement.style.setProperty('--size', prefs.size + 'rem');
  document.body.classList.toggle('dark', prefs.dark);
  document.body.classList.toggle('wide', prefs.wide);
  save('prefs', prefs);
}
const change = fn => () => { fn(); applyPrefs(); };
$('#smaller').onclick = change(() => prefs.size = Math.max(.95, prefs.size - .1));
$('#larger').onclick = change(() => prefs.size = Math.min(1.8, prefs.size + .1));
$('#width').onclick = change(() => prefs.wide = !prefs.wide);
$('#theme').onclick = change(() => prefs.dark = !prefs.dark);
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
$('#random').onclick = () => {
  const ps = all.filter(p => !p.missing);
  if (!ps.length) return $('#progress').textContent = 'Add poems to poems.js to use this.';
  location.hash = 'read/' + ps[Math.floor(Math.random() * ps.length)].number;
};
$('#filter').innerHTML = '<option value="0">All chapters</option>' +
  CHAPTERS.map((c, i) => `<option value="${i+1}">${esc(c.title)}</option>`).join('');
document.querySelectorAll('.chapters').forEach(el => el.innerHTML = CHAPTERS.map((c, i) =>
  `<a class="card ${i % 2 ? 'alt' : ''}" href="#chapter/${i+1}"><small>Kabanata ${ROMAN[i]}</small><h4>${esc(c.title)}</h4><p>${esc(c.description)}</p></a>`).join(''));
$('#letter').textContent = LETTER || 'The letter to Louise has not been added yet.';
$('#q').oninput = renderList; $('#filter').onchange = renderList;
addEventListener('hashchange', route);
applyPrefs(); route();
