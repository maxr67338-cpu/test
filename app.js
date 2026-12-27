// Firebase Web SDK — NEON LIVE
// Firebase Console > Project settings > Your apps > Web app: copy the config below.
// ADMIN_UID is your own Firebase Authentication user UID. It is also checked in firestore.rules.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore, collection, addDoc, serverTimestamp, query, orderBy,
  getDocs, doc, updateDoc
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDmakSuVWnfFJBIoxkudH11j12TkrzwxjQ",
  authDomain: "dallol-67f8d.firebaseapp.com",
  projectId: "dallol-67f8d",
  storageBucket: "dallol-67f8d.firebasestorage.app",
  messagingSenderId: "333353312485",
  appId: "1:333353312485:web:2d3d912fc3034f3299740c",
  measurementId: "G-V7RG6J5X4B"
};

// Set this to the UID shown for YOUR account in Firebase Authentication > Users.
// This value is not a password. Access is enforced again by Firestore Security Rules.
const ADMIN_UID = "lNsDDEVtpgNfYUFeA57fu8V7Kti1";
const configured = Object.values(firebaseConfig).every(v => v && !v.startsWith("DEIN_")) &&
  ADMIN_UID && !ADMIN_UID.startsWith("DEINE_");

const app = configured ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const $ = id => document.getElementById(id);
const modal = $('application-modal');
const formMessage = $('form-message');
const adminPage = $('admin-page');
const adminLogin = $('admin-login');
const adminDashboard = $('admin-dashboard');
let currentFilter = 'all';

function showMessage(el, message, error=false) {
  el.textContent = message;
  el.classList.toggle('error', error);
}
function setPage() {
  const isDev = location.hash.startsWith('#/dev');
  document.querySelector('header').hidden = isDev;
  document.querySelector('main:not(.admin-page)').hidden = isDev;
  adminPage.hidden = !isDev;
  if (isDev) checkSession();
}
window.addEventListener('hashchange', setPage);
setPage();

$('open-application').addEventListener('click', () => {
  modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); $('roblox-name').focus();
});
$('close-application').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden','true'); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

$('application-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!configured) {
    showMessage(formMessage, 'Die Firebase-Einrichtung ist noch nicht abgeschlossen. Bitte versuche es später erneut.', true);
    return;
  }
  const submit = $('submit-application');
  submit.disabled = true; submit.textContent = 'WIRD GESENDET …'; showMessage(formMessage, '');
  const data = {
    robloxName: $('roblox-name').value.trim(),
    role: $('crew-role').value,
    discordName: $('discord-name').value.trim() || '',
    motivation: $('motivation').value.trim() || '',
    status: 'pending',
    createdAt: serverTimestamp()
  };
  if (data.robloxName.length < 3) {
    showMessage(formMessage, 'Bitte gib einen gültigen Roblox-Nutzernamen ein.', true);
    submit.disabled = false; submit.innerHTML = 'ANFRAGE ABSENDEN <span>↗</span>'; return;
  }
  try {
    await addDoc(collection(db, 'applications'), data);
    $('application-form').reset();
    $('application-form').innerHTML = '<div class="success-mark">✓</div><h3>ANFRAGE EINGEREICHT.</h3><p class="modal-intro">Danke für deine Bewerbung! Deine Anfrage wurde gespeichert. Wir prüfen sie und melden uns anschließend per DM bei dir.</p><button type="button" class="button button-primary button-wide" id="success-close">ALLES KLAR</button>';
    $('success-close').addEventListener('click', closeModal);
  } catch (err) {
    console.error('NEON LIVE application submit failed:', err);
    showMessage(formMessage, 'Senden fehlgeschlagen: ' + (err?.code || 'Bitte Firebase-Regeln und Datenbank prüfen.'), true);
  } finally {
    submit.disabled = false;
    if ($('submit-application')) $('submit-application').innerHTML = 'ANFRAGE ABSENDEN <span>↗</span>';
  }
});

async function checkSession() {
  if (!configured) {
    adminLogin.hidden = false; adminDashboard.hidden = true;
    showMessage($('login-message'), 'Bitte trage zuerst deine Firebase-Konfiguration und Admin-UID in app.js ein.', true);
    return;
  }
  const user = auth.currentUser;
  const isAdmin = !!user && user.uid === ADMIN_UID;
  adminLogin.hidden = isAdmin;
  adminDashboard.hidden = !isAdmin;
  if (isAdmin) await loadApplications();
}
if (auth) {
  onAuthStateChanged(auth, async user => {
    if (location.hash.startsWith('#/dev')) {
      if (user && user.uid !== ADMIN_UID) {
        await signOut(auth);
        adminLogin.hidden = false; adminDashboard.hidden = true;
        showMessage($('login-message'), 'Dieses Konto hat keinen Admin-Zugriff.', true);
      } else {
        await checkSession();
      }
    }
  });
}
$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (!configured) return;
  try {
    const credential = await signInWithEmailAndPassword(auth, $('admin-email').value, $('admin-password').value);
    if (credential.user.uid !== ADMIN_UID) {
      await signOut(auth);
      showMessage($('login-message'), 'Dieses Konto hat keinen Admin-Zugriff.', true);
      return;
    }
    showMessage($('login-message'), '');
    await checkSession();
  } catch (err) {
    showMessage($('login-message'), 'Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort.', true);
  }
});
$('logout-admin').addEventListener('click', async () => { await signOut(auth); checkSession(); });
$('refresh-applications').addEventListener('click', loadApplications);
document.querySelectorAll('.filter').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
  btn.classList.add('active'); currentFilter = btn.dataset.filter; loadApplications();
}));

async function loadApplications() {
  if (!db || !auth.currentUser || auth.currentUser.uid !== ADMIN_UID) return;
  const list = $('applications-list');
  list.innerHTML = '<div class="empty-state">Bewerbungen werden geladen …</div>';
  try {
    const q = query(collection(db, 'applications'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    $('application-count').textContent = data.length;
    let filtered = currentFilter === 'all' ? data : data.filter(x => x.status === currentFilter);
    const role = $('role-filter').value;
    if (role) filtered = filtered.filter(x => (x.role || 'Security') === role);
    if (!filtered.length) { list.innerHTML = '<div class="empty-state">Hier gibt es aktuell keine Bewerbungen.</div>'; return; }
    list.innerHTML = '';
    filtered.forEach(item => {
      const card = document.createElement('article'); card.className = 'application-card';
      const details = document.createElement('div');
      const title = document.createElement('h3'); title.textContent = item.robloxName || 'Unbekannt'; details.append(title);
      const roleLine = document.createElement('p'); roleLine.textContent = 'Rolle: ' + (item.role || 'Security'); details.append(roleLine);
      const discord = document.createElement('p'); discord.textContent = 'Discord: ' + (item.discordName || 'Nicht angegeben'); details.append(discord);
      const motivation = document.createElement('p'); motivation.textContent = 'Motivation: ' + (item.motivation || 'Keine Angabe'); details.append(motivation);
      const date = document.createElement('p');
      date.textContent = 'Eingegangen: ' + (item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString('de-DE') : 'Gerade eben');
      details.append(date);
      const status = document.createElement('span'); status.className = 'status ' + item.status;
      status.textContent = ({pending:'OFFEN', accepted:'ANGENOMMEN', rejected:'ABGELEHNT'})[item.status] || item.status;
      card.append(details, status);
      const actions = document.createElement('div'); actions.className = 'application-actions';
      const accept = document.createElement('button'); accept.className = 'accept'; accept.textContent = '✓ Annehmen';
      accept.addEventListener('click', () => updateStatus(item.id, 'accepted'));
      const reject = document.createElement('button'); reject.className = 'reject'; reject.textContent = '× Ablehnen';
      reject.addEventListener('click', () => updateStatus(item.id, 'rejected'));
      const pending = document.createElement('button'); pending.textContent = '↺ Auf offen setzen';
      pending.addEventListener('click', () => updateStatus(item.id, 'pending'));
      actions.append(accept, reject, pending, ...extraButtons(item)); card.append(actions); list.append(card);
    });
  } catch (err) {
    console.error('NEON LIVE load applications failed:', err);
    list.innerHTML = '<div class="empty-state">Laden fehlgeschlagen: ' + (err?.code || 'Firestore-Regeln prüfen.') + '</div>';
  }
}
async function updateStatus(id, status) {
  try {
    await updateDoc(doc(db, 'applications', id), { status });
    showMessage($('admin-message'), 'Status aktualisiert. Bitte sende der Person jetzt manuell eine DM.');
    await loadApplications();
  } catch (err) {
    console.error('NEON LIVE update status failed:', err);
    showMessage($('admin-message'), 'Status fehlgeschlagen: ' + (err?.code || 'Firestore-Regeln prüfen.'), true);
  }
}

// ---------- Erweiterungen: Countdown, News, Line-up, Songs, Trailer ----------
import { onSnapshot, setDoc, getDoc, deleteDoc, increment, Timestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

async function run(fn, ok = 'Gespeichert.') {
  try { await fn(); showMessage($('admin-message'), ok); return true; }
  catch (err) { console.error(err); showMessage($('admin-message'), 'Fehlgeschlagen: ' + (err.code || 'Regeln prüfen.'), true); return false; }
}
function makeButton(label, onClick) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = onClick; return b;
}
function extraButtons(item) {
  const who = `${item.robloxName}, deine Bewerbung als ${item.role || 'Security'} für NEON LIVE`;
  const texts = { accepted: `Hey ${who} wurde angenommen! 🎉`, rejected: `Hey ${who} hat diesmal leider nicht geklappt. Danke fürs Mitmachen!` };
  return [
    makeButton('⧉ DM kopieren', async () => {
      const t = texts[item.status];
      if (!t) return showMessage($('admin-message'), 'Erst annehmen oder ablehnen.', true);
      try { await navigator.clipboard.writeText(t); showMessage($('admin-message'), 'DM-Text kopiert.'); } catch { prompt('DM-Text:', t); }
    }),
    makeButton('🗑 Löschen', async () => {
      if (confirm(`Bewerbung von ${item.robloxName} löschen?`) && await run(() => deleteDoc(doc(db, 'applications', item.id)), 'Gelöscht.')) loadApplications();
    })
  ];
}
function row(title, sub, label, onClick) {
  const el = document.createElement('div'); el.className = 'row';
  const text = document.createElement('div'); text.textContent = title;
  if (sub) { const s = document.createElement('small'); s.textContent = sub; text.append(s); }
  el.append(text);
  if (label) { const b = makeButton(label, onClick); b.disabled = label.startsWith('✓'); el.append(b); }
  return el;
}
function live(col, order, listId, adminId, title, sub, empty, action) {
  onSnapshot(query(collection(db, col), orderBy(order, 'desc')), snap => {
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    $(listId).replaceChildren(...items.map(x => row(title(x), sub(x), action?.label(x), action && (() => action.click(x)))));
    if (!items.length) $(listId).textContent = empty;
    $(adminId).replaceChildren(...items.map(x => row(title(x), sub(x), '✕', () => run(() => deleteDoc(doc(db, col, x.id)), 'Gelöscht.'))));
  }, err => { console.error(err); $(listId).textContent = 'Noch nicht verfügbar.'; });
}

// Songs
const voted = () => { try { return JSON.parse(localStorage.getItem('voted') || '[]'); } catch { return []; } };
const remember = list => { try { localStorage.setItem('voted', JSON.stringify(list)); } catch {} };
const songId = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
async function wish(input, fixedId) {
  if (!fixedId && ytId(input)) return wishLink(ytId(input));
  const title = input.trim().slice(0, 100), id = fixedId || songId(title), msg = $('song-message');
  if (!db || title.length < 2 || !id) return showMessage(msg, 'Bitte gib einen Song ein.', true);
  if (voted().includes(id)) return showMessage(msg, 'Für den Song hast du schon gestimmt.', true);
  remember([...voted(), id]);
  try {
    const ref = doc(db, 'songs', id);
    if ((await getDoc(ref)).exists()) await updateDoc(ref, { votes: increment(1) });
    else if (isDev()) await setDoc(ref, { title, votes: 1, createdAt: serverTimestamp() });
    else if (!djCode) throw { code: 'Nur DJs und Devs können neue Songs wünschen.' };
    else {
      const batch = writeBatch(db);
      batch.set(doc(db, 'djProofs', id), { code: djCode, at: serverTimestamp() });
      batch.set(ref, { title, votes: 1, createdAt: serverTimestamp() });
      await batch.commit();
    }
    $('song-input').value = ''; $('song-results').replaceChildren();
    showMessage(msg, 'Deine Stimme zählt!');
  } catch (err) {
    console.error(err); remember(voted().filter(x => x !== id));
    if (err.code === 'permission-denied' && djCode && !isDev()) { setDjCode(''); return showMessage(msg, 'Der DJ-Code gilt nicht mehr.', true); }
    showMessage(msg, 'Senden fehlgeschlagen: ' + (err.code || 'bitte später nochmal.'), true);
  }
}
$('song-form').addEventListener('submit', e => { e.preventDefault(); wish($('song-input').value); });
let searchTimer;
$('song-input').addEventListener('input', () => {
  clearTimeout(searchTimer);
  const term = $('song-input').value.trim();
  if (term.length < 3 || ytId(term)) return $('song-results').replaceChildren();
  searchTimer = setTimeout(async () => {
    try {
      const res = await fetch('https://itunes.apple.com/search?entity=song&limit=5&country=DE&term=' + encodeURIComponent(term.replace(/\s+von\s+/i, ' ')));
      const { results } = await res.json();
      if ($('song-input').value.trim() !== term) return;
      $('song-results').replaceChildren(...results.map(r => { const t = `${r.trackName} – ${r.artistName}`; return row(t, '', '+ Wünschen', () => wish(t)); }));
    } catch { $('song-results').replaceChildren(); }
  }, 400);
});

// Countdown und Trailer
let concertAt = null, trailerId = '';
const ytId = url => url?.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([\w-]{11})/)?.[1] || '';
function tick() {
  if (!concertAt) return;
  const s = Math.max(0, Math.floor((concertAt - Date.now()) / 1000));
  $('countdown').textContent = s ? `${Math.floor(s / 86400)} Tage ${Math.floor(s / 3600) % 24} Std ${Math.floor(s / 60) % 60} Min ${s % 60} Sek` : 'ES GEHT LOS! 🎉';
}
setInterval(tick, 1000);
function showSettings(s) {
  boost = s.boost || {}; videos = s.videos || {}; renderSongs();
  concertAt = s.concertAt?.toDate() || null;
  const when = concertAt ? concertAt.toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'short' }) + ' Uhr' : '';
  $('countdown-box').hidden = !concertAt;
  document.querySelector('.date-card strong').textContent = when || 'WIRD NOCH BEKANNT GEGEBEN';
  document.querySelector('.hero-meta strong').textContent = concertAt ? concertAt.toLocaleDateString('de-DE') : 'SOON';
  document.querySelector('.hero-meta span').textContent = concertAt ? 'Konzertstart' : 'Termin folgt';
  $('faq-date').textContent = when ? `Das Konzert startet am ${when}.` : 'Das Datum steht noch nicht fest.';
  tick();
  const id = ytId(s.trailerUrl);
  if (id === trailerId) return;
  trailerId = id; $('trailer').hidden = !id;
  const load = makeButton('▶ TRAILER LADEN (YOUTUBE)', () => {
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id; frame.allowFullscreen = true; frame.title = 'Trailer';
    $('trailer').replaceChildren(frame);
  });
  load.className = 'button button-primary';
  $('trailer').replaceChildren(load);
}

// Mini-Fenster zum Ansehen und Anhören
let videos = {};
function setVideo(x) {
  const link = prompt(`YouTube-Link für „${x.title}“ (leer = entfernen)`, videos[x.id] ? 'https://youtu.be/' + videos[x.id] : '');
  if (link === null) return;
  const id = ytId(link);
  if (link.trim() && !id) return showMessage($('admin-message'), 'Das ist kein YouTube-Link.', true);
  saveSettings({ videos: { [x.id]: id } });
}
function outLink(label, href) {
  const a = document.createElement('a'); a.textContent = label; a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'color:var(--cyan);font-size:12px';
  return a;
}
async function openPlayer(x) {
  $('mini-player')?.remove();
  const box = document.createElement('div'); box.id = 'mini-player';
  box.style.cssText = 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));width:min(360px,calc(100vw - 24px));z-index:30;display:grid;gap:10px;padding:14px;border-radius:16px;background:#121221;border:1px solid #9d80ff88;box-shadow:0 20px 60px #000c';
  const title = document.createElement('strong'); title.textContent = x.title;
  const body = document.createElement('div'); body.style.cssText = 'display:grid;gap:8px';
  const close = makeButton('✕ SCHLIESSEN', () => box.remove()); close.className = 'button button-ghost';
  box.append(title, body, close); document.body.append(box);
  if (videoOf(x.id)) {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${videoOf(x.id)}?autoplay=1&playsinline=1`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture'; frame.allowFullscreen = true; frame.title = x.title;
    frame.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;border-radius:10px';
    return body.append(frame);
  }
  body.textContent = 'Lädt …';
  try {
    const res = await fetch('https://itunes.apple.com/search?entity=song&limit=1&country=DE&term=' + encodeURIComponent(x.title.replace(' – ', ' ')));
    const hit = (await res.json()).results[0];
    const audio = document.createElement('audio');
    audio.src = hit.previewUrl; audio.controls = true; audio.autoplay = true; audio.style.width = '100%';
    if (!hit.previewUrl) throw new Error('keine Hörprobe');
    body.replaceChildren(`Hörprobe: ${hit.trackName} – ${hit.artistName}`, audio, outLink('Bei Apple Music', hit.trackViewUrl));
  } catch { body.textContent = 'Keine Hörprobe gefunden.'; }
  body.append(outLink('Auf YouTube suchen', 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.title)));
}

// Stimmen mit Startwert
let songs = [], boost = {};
const shown = x => x.votes + (boost[x.id] || 0);
function renderSongs() {
  const list = [...songs].sort((a, b) => shown(b) - shown(a));
  $('song-list').replaceChildren(...list.map(x => {
    const el = row(x.title, `${shown(x)} Stimme(n)`, voted().includes(x.id) ? '✓ Gestimmt' : '▲ Dafür', () => wish(x.title, x.id));
    el.style.flexWrap = 'wrap'; el.firstChild.style.marginRight = 'auto';
    // Songs von vor diesem Update sind nie NEU
    if (x.createdAt === null || (x.createdAt?.toMillis() > 1798374748947 && Date.now() - x.createdAt.toMillis() < 24 * 60 * 60 * 1000)) {
      const badge = document.createElement('span'); badge.textContent = 'NEU';
      badge.style.cssText = 'display:inline-block;margin-right:8px;padding:3px 8px;border-radius:30px;font-size:10px;font-weight:800;color:#090914;background:linear-gradient(105deg,#ad8aff,#6ce2ff)';
      el.firstChild.prepend(badge);
    }
    el.insertBefore(makeButton(videoOf(x.id) ? '▶ YouTube ansehen' : '▶ Anhören', () => openPlayer(x)), el.lastChild);
    return el;
  }));
  if (!list.length) $('song-list').textContent = 'Noch keine Wünsche.';
  $('song-admin').replaceChildren(...list.map(x => {
    const el = row(x.title, `Angezeigt: ${shown(x)} · Echt: ${x.votes}`, '✎ Zahl', () => setShown(x));
    el.firstChild.style.marginRight = 'auto';
    el.append(makeButton('🔗 Video', () => setVideo(x)));
    el.append(makeButton('✕', () => run(async () => {
      await deleteDoc(doc(db, 'songs', x.id));
      if (boost[x.id]) await setDoc(doc(db, 'settings', 'public'), { boost: { [x.id]: 0 } }, { merge: true });
    }, 'Gelöscht.')));
    return el;
  }));
}
function setShown(x) {
  const input = prompt(`Wie viele Stimmen soll „${x.title}“ anzeigen?`, shown(x));
  if (input === null) return;
  const n = Number(input);
  if (!Number.isInteger(n) || n < x.votes) return showMessage($('admin-message'), `Bitte eine ganze Zahl ab ${x.votes} eingeben.`, true);
  saveSettings({ boost: { [x.id]: n - x.votes } });
}

if (db) {
  onSnapshot(doc(db, 'settings', 'public'), snap => showSettings(snap.data() || {}), console.error);
  live('news', 'createdAt', 'news-list', 'news-admin', x => x.text, x => x.createdAt?.toDate().toLocaleDateString('de-DE'), 'Noch keine News.');
  live('lineup', 'createdAt', 'act-list', 'act-admin', x => x.name, x => x.info, 'Wird noch bekannt gegeben.');
  onSnapshot(collection(db, 'songs'), snap => { songs = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderSongs(); },
    err => { console.error(err); $('song-list').textContent = 'Noch nicht verfügbar.'; });
}

// Dashboard
const saveSettings = data => run(() => setDoc(doc(db, 'settings', 'public'), data, { merge: true }));
$('date-save').onclick = () => {
  const v = $('date-input').value;
  if (!v) return showMessage($('admin-message'), 'Bitte Datum und Uhrzeit wählen.', true);
  saveSettings({ concertAt: Timestamp.fromDate(new Date(v)) });
};
$('date-clear').onclick = () => saveSettings({ concertAt: null });
$('trailer-save').onclick = () => {
  const v = $('trailer-input').value.trim();
  if (v && !ytId(v)) return showMessage($('admin-message'), 'Das ist kein YouTube-Link.', true);
  saveSettings({ trailerUrl: v });
};
$('news-add').onclick = async () => {
  const text = $('news-input').value.trim();
  if (text && await run(() => addDoc(collection(db, 'news'), { text, createdAt: serverTimestamp() }))) $('news-input').value = '';
};
$('act-add').onclick = async () => {
  const name = $('act-name').value.trim(), info = $('act-info').value.trim();
  if (name && await run(() => addDoc(collection(db, 'lineup'), { name, info, createdAt: serverTimestamp() }))) $('act-name').value = $('act-info').value = '';
};
$('role-filter').onchange = loadApplications;

// YouTube ohne Schlüssel: auf YouTube suchen, Link kopieren, einfügen
const videoOf = id => videos[id] || (id.startsWith('yt~') ? id.slice(3) : '');
async function linkTitle(videoId) {
  try {
    const res = await fetch('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + videoId));
    return (await res.json()).title?.slice(0, 100) || '';
  } catch { return ''; }
}
async function wishLink(videoId) {
  const title = await linkTitle(videoId) || prompt('Wie heißt der Song?');
  if (title) wish(title, 'yt~' + videoId);
}
$('song-input').removeAttribute('maxlength');
$('song-input').placeholder = 'Songtitel oder YouTube-Link';
$('song-input').addEventListener('input', async () => {
  const value = $('song-input').value, videoId = ytId(value);
  if (!videoId) return;
  const title = await linkTitle(videoId) || 'YouTube-Video';
  if ($('song-input').value !== value) return;
  const el = row(title, 'YouTube', '+ Wünschen', () => wishLink(videoId));
  el.style.flexWrap = 'wrap'; el.firstChild.style.marginRight = 'auto';
  el.insertBefore(makeButton('▶ Ansehen', () => openPlayer({ id: 'yt~' + videoId, title })), el.lastChild);
  $('song-results').replaceChildren(el);
});
const ytButton = makeButton('▶ AUF YOUTUBE SUCHEN', () => window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent($('song-input').value.trim()), '_blank', 'noopener'));
ytButton.className = 'button button-primary'; ytButton.style.margin = '6px';
const ytHint = document.createElement('p'); ytHint.textContent = 'Nicht dabei? Such auf YouTube, kopier den Link und füg ihn hier ein.';
$('song-form').append(ytButton, ytHint);

// Wünschen dürfen nur DJs (mit DJ-Code) und Devs (eingeloggt im Dashboard)
import { writeBatch } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
let djCode = '';
try { djCode = localStorage.getItem('djCode') || ''; } catch {}
const isDev = () => auth?.currentUser?.uid === ADMIN_UID;

const djBox = document.createElement('details');
const djTitle = document.createElement('summary'); djTitle.textContent = 'Ich bin DJ';
const djInput = document.createElement('input'); djInput.type = 'password'; djInput.className = 'field'; djInput.placeholder = 'DJ-Code';
const djButton = makeButton('Freischalten', async () => {
  const code = djInput.value.trim();
  if (!code) return;
  try {
    await setDoc(doc(db, 'djProofs', 'check'), { code, at: serverTimestamp() });
    setDjCode(code); djInput.value = '';
    showMessage($('song-message'), 'DJ freigeschaltet.');
  } catch (err) { console.error(err); showMessage($('song-message'), 'Der DJ-Code stimmt nicht.', true); }
});
djButton.className = 'button button-ghost';
djBox.append(djTitle, djInput, djButton);
$('song-form').before(djBox);
document.querySelector('#songs > p').textContent = 'Songs wünschen können DJs und Devs. Abstimmen darf jeder.';

function showWishForm() {
  const allowed = isDev() || !!djCode;
  $('song-form').hidden = !allowed; $('song-results').hidden = !allowed; djBox.hidden = allowed;
}
function setDjCode(code) {
  djCode = code;
  try { localStorage.setItem('djCode', code); } catch {}
  showWishForm();
}
showWishForm();
if (auth) onAuthStateChanged(auth, showWishForm);

const codeInput = document.createElement('input'); codeInput.className = 'field'; codeInput.placeholder = 'DJ-Code festlegen (mindestens 6 Zeichen)';
const codeSave = makeButton('DJ-Code speichern', async () => {
  const code = codeInput.value.trim();
  if (code.length < 6) return showMessage($('admin-message'), 'Mindestens 6 Zeichen.', true);
  if (await run(() => setDoc(doc(db, 'secrets', 'dj'), { code }), 'DJ-Code gespeichert.')) codeInput.value = '';
});
codeSave.className = 'button button-ghost';
document.querySelector('#admin-dashboard .manage h2').after(codeInput, codeSave);
