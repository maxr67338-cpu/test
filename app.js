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
    const filtered = currentFilter === 'all' ? data : data.filter(x => x.status === currentFilter);
    if (!filtered.length) { list.innerHTML = '<div class="empty-state">Hier gibt es aktuell keine Bewerbungen.</div>'; return; }
    list.innerHTML = '';
    filtered.forEach(item => {
      const card = document.createElement('article'); card.className = 'application-card';
      const details = document.createElement('div');
      const title = document.createElement('h3'); title.textContent = item.robloxName || 'Unbekannt'; details.append(title);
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
      actions.append(accept, reject, pending); card.append(actions); list.append(card);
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
