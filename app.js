import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// 1) Trage hier deine Supabase-Projekt-URL und den anon/public key ein.
// Diese Werte sind für den Browser gedacht. NIEMALS einen service_role key eintragen.
const SUPABASE_URL = 'https://supabase.com/dashboard/project/eeynciyslgibqezfjzab/sql/dee9f903-438b-432e-8802-a04ba309e255';
const SUPABASE_ANON_KEY = 'sb_publishable_goPxdEHgpkGIHRY6UyzBgQ_pYZeRtoI';
const configured = SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('DEINE_') && !SUPABASE_ANON_KEY.includes('DEIN_');
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (id) => document.getElementById(id);
const modal = $('application-modal');
const formMessage = $('form-message');
const adminPage = $('admin-page');
const adminLogin = $('admin-login');
const adminDashboard = $('admin-dashboard');
let currentFilter = 'all';

function showMessage(el, message, error=false){el.textContent=message;el.classList.toggle('error',error)}
function setPage(){
  const isDev = location.hash.startsWith('#/dev');
  document.querySelector('header').hidden = isDev;
  document.querySelector('main:not(.admin-page)').hidden = isDev;
  adminPage.hidden = !isDev;
  if(isDev) checkSession();
}
window.addEventListener('hashchange',setPage);
setPage();

$('open-application').addEventListener('click',()=>{modal.classList.add('open');modal.setAttribute('aria-hidden','false');$('roblox-name').focus()});
$('close-application').addEventListener('click',closeModal);
modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
function closeModal(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

$('application-form').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!supabase){showMessage(formMessage,'Die Webseite ist noch nicht mit der Datenbank verbunden. Bitte später erneut versuchen.',true);return}
  const submit=$('submit-application');submit.disabled=true;submit.textContent='WIRD GESENDET …';showMessage(formMessage,'');
  const data={roblox_name:$('roblox-name').value.trim(),discord_name:$('discord-name').value.trim()||null,motivation:$('motivation').value.trim()||null};
  if(data.roblox_name.length<3){showMessage(formMessage,'Bitte gib einen gültigen Roblox-Nutzernamen ein.',true);submit.disabled=false;submit.innerHTML='ANFRAGE ABSENDEN <span>↗</span>';return}
  const {error}=await supabase.from('applications').insert(data);
  if(error){showMessage(formMessage,'Deine Anfrage konnte gerade nicht gesendet werden. Bitte versuche es später erneut.',true)}
  else{
    $('application-form').reset();
    $('application-form').innerHTML='<div class="success-mark">✓</div><h3>ANFRAGE EINGEREICHT.</h3><p class="modal-intro">Danke für deine Bewerbung! Deine Anfrage wurde gespeichert. Wir prüfen sie und melden uns anschließend per DM bei dir.</p><button type="button" class="button button-primary button-wide" id="success-close">ALLES KLAR</button>';
    $('success-close').addEventListener('click',closeModal);
  }
  submit.disabled=false;
});

async function checkSession(){
  if(!supabase){adminLogin.hidden=false;adminDashboard.hidden=true;showMessage($('login-message'),'Bitte zuerst die Supabase-Konfiguration in app.js eintragen.',true);return}
  const {data:{session}}=await supabase.auth.getSession();
  adminLogin.hidden=!!session;adminDashboard.hidden=!session;
  if(session) await loadApplications();
}
$('login-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!supabase)return;
  const {error}=await supabase.auth.signInWithPassword({email:$('admin-email').value,password:$('admin-password').value});
  if(error){showMessage($('login-message'),'Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort.',true);return}
  showMessage($('login-message'),'');await checkSession();
});
$('logout-admin').addEventListener('click',async()=>{await supabase.auth.signOut();checkSession()});
$('refresh-applications').addEventListener('click',loadApplications);
document.querySelectorAll('.filter').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('.filter').forEach(b=>b.classList.remove('active'));btn.classList.add('active');currentFilter=btn.dataset.filter;loadApplications();
}));

async function loadApplications(){
  if(!supabase)return;
  const list=$('applications-list');list.innerHTML='<div class="empty-state">Bewerbungen werden geladen …</div>';
  const {data,error}=await supabase.from('applications').select('*').order('created_at',{ascending:false});
  if(error){list.innerHTML='<div class="empty-state">Keine Berechtigung oder Datenbank nicht eingerichtet. Prüfe die Admin-Freigabe in der Anleitung.</div>';return}
  $('application-count').textContent=data.length;
  const filtered=currentFilter==='all'?data:data.filter(x=>x.status===currentFilter);
  if(!filtered.length){list.innerHTML='<div class="empty-state">Hier gibt es aktuell keine Bewerbungen.</div>';return}
  list.innerHTML='';
  filtered.forEach(item=>{
    const card=document.createElement('article');card.className='application-card';
    const details=document.createElement('div');
    const title=document.createElement('h3');title.textContent=item.roblox_name;details.append(title);
    const discord=document.createElement('p');discord.textContent='Discord: '+(item.discord_name||'Nicht angegeben');details.append(discord);
    const motivation=document.createElement('p');motivation.textContent='Motivation: '+(item.motivation||'Keine Angabe');details.append(motivation);
    const date=document.createElement('p');date.textContent='Eingegangen: '+new Date(item.created_at).toLocaleString('de-DE');details.append(date);
    const status=document.createElement('span');status.className='status '+item.status;status.textContent=({pending:'OFFEN',accepted:'ANGENOMMEN',rejected:'ABGELEHNT'})[item.status]||item.status;
    card.append(details,status);
    const actions=document.createElement('div');actions.className='application-actions';
    const accept=document.createElement('button');accept.className='accept';accept.textContent='✓ Annehmen';accept.addEventListener('click',()=>updateStatus(item.id,'accepted'));
    const reject=document.createElement('button');reject.className='reject';reject.textContent='× Ablehnen';reject.addEventListener('click',()=>updateStatus(item.id,'rejected'));
    const pending=document.createElement('button');pending.textContent='↺ Auf offen setzen';pending.addEventListener('click',()=>updateStatus(item.id,'pending'));
    actions.append(accept,reject,pending);card.append(actions);list.append(card);
  });
}
async function updateStatus(id,status){
  const {error}=await supabase.from('applications').update({status}).eq('id',id);
  if(error){showMessage($('admin-message'),'Status konnte nicht geändert werden.',true);return}
  showMessage($('admin-message'),'Status aktualisiert. Bitte sende der Person jetzt manuell eine DM.');
  await loadApplications();
}
