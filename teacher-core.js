const STORAGE_KEY = 'ogretmenBilgiDB.v1';
const REMOTE_DB_PATH = 'ogretmenSistemi/main';
const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8];
const LESSON_TIMES = [
  {hour:1,start:'08:15',end:'08:55'},
  {hour:2,start:'09:05',end:'09:45'},
  {hour:3,start:'09:55',end:'10:35'},
  {hour:4,start:'10:45',end:'11:25'},
  {hour:5,start:'11:35',end:'12:15'},
  {hour:6,start:'13:00',end:'13:40'},
  {hour:7,start:'13:50',end:'14:30'},
  {hour:8,start:'14:40',end:'15:20'}
];
const CLASS_LIST = ['9A','9B','9C','9D','10A','10B','10C','10D','11A','11B','11C','11D','12A','12B'];

/* Görev türleri (ayrıntı: aşağıdaki "Görev türleri" bölümü) */
const TASK_KIND_ADVISOR='Sınıf Rehber Öğretmenliği';
const TASK_KIND_CLUB='Kulüp';
const TASK_KIND_COMMITTEE='Kurul Komisyon Üyelikleri';
const TASK_KIND_DAYS='Belirli Gün ve Haftalar';
const TASK_KIND_PROJECT='Proje';
const TASK_KIND_ZUMRE='Zümre Başkanlığı';
const TASK_KINDS=[TASK_KIND_ADVISOR,TASK_KIND_CLUB,TASK_KIND_COMMITTEE,TASK_KIND_DAYS,TASK_KIND_PROJECT,TASK_KIND_ZUMRE];
const TASK_ROLES=['Başkan','Asıl Üye','Yedek Üye'];
const TASK_LIST_FIELDS={[TASK_KIND_CLUB]:'club',[TASK_KIND_PROJECT]:'project'};
const TASK_KEY_PREFIX={club:'club',project:'proj'};
const TASK_KIND_ICONS={[TASK_KIND_ADVISOR]:'fas fa-chalkboard-user',[TASK_KIND_CLUB]:'fas fa-people-group',[TASK_KIND_COMMITTEE]:'fas fa-users-gear',[TASK_KIND_DAYS]:'fas fa-calendar-day',[TASK_KIND_PROJECT]:'fas fa-diagram-project',[TASK_KIND_ZUMRE]:'fas fa-user-tie'};

const CLASS_MIGRATION_VERSION = 'classes-no-12cd-v1';
const DATA_NORMALIZATION_VERSION = 'task-kinds-v2';
const TEACHER_FIELDS = ['ADI','SOYADI','ÖĞRETMEN NO','BRANŞI','SINIFI','KULÜP','PROJE','BOŞ GÜN','NÖBET GÜNÜ','NÖBET YERİ','DERS PROGRAMI'];
const SCHEDULE_IMPORT_FIELDS = ['SINIF','GÜN','DERS SAATİ','ÖĞRETMEN NO','ÖĞRETMEN','DERS','BAŞLANGIÇ','BİTİŞ','NOT'];
const SUBJECT_CATALOG = [
  ['Beden Eğitimi ve Spor','BED'],
  ['Bilişim Teknolojileri ve Yazılım','BİL'],
  ['Biyoloji','BİY'],
  ['Coğrafya','COĞ'],
  ['Din Kültürü ve Ahlak Bilgisi','DİN'],
  ['Felsefe','FEL'],
  ['Fizik','FİZ'],
  ['Görsel Sanatlar','GÖR'],
  ['Müzik','MÜZ'],
  ['Kimya','KİM'],
  ['Matematik','MAT'],
  ['Rehberlik ve Yönlendirme','REH'],
  ['Sağlık Bilgisi ve Trafik Kültürü','SAĞ'],
  ['S. Adabımuaşeret','S. AD'],
  ['S. İkinci Yabancı Dil','S. ALM'],
  ['S. Klasik Ahlak Metinleri','S. KAM'],
  ['S. Türk Sosyal Hayatında Aile','S. TSHA'],
  ['S. Matematik Uygulamaları','S. MATU'],
  ['S. Peygamberimizin Hayatı','S. PEY'],
  ['S. Proje Tasarımı ve Uygulamaları','S. PRO'],
  ['S. Spor Eğitimi','S. SPR'],
  ['S. Temel Dini Bilgiler','S. TDB'],
  ['T.C. İnkılap Tarihi ve Atatürkçülük','İNK'],
  ['Tarih','TAR'],
  ['Türk Dili ve Edebiyatı','TDE'],
  ['Yabancı Dil','İNG']
].map(([name,code])=>({name,code,key:plainKey(name)}));
const DEFAULT_SHARED_LESSON_PAIRS = [
  ['Görsel Sanatlar','Müzik'],
  ['S. Klasik Ahlak Metinleri','S. Türk Sosyal Hayatında Aile']
];
const SUBJECT_ALIASES = new Map();
SUBJECT_CATALOG.forEach(s=>SUBJECT_ALIASES.set(s.key,s));
[
  ['beden egitimi','Beden Eğitimi ve Spor'],
  ['bilisim teknolojileri','Bilişim Teknolojileri ve Yazılım'],
  ['din kult ve ahl bil','Din Kültürü ve Ahlak Bilgisi'],
  ['din kulturu ve ahlak bilgisi','Din Kültürü ve Ahlak Bilgisi'],
  ['din kulturu ve ahlak bilgisi','Din Kültürü ve Ahlak Bilgisi'],
  ['gorsel sanatlar muzik','Görsel Sanatlar'],
  ['ingilizce','Yabancı Dil'],
  ['kimya kimya teknolojisi','Kimya'],
  ['rehberlik','Rehberlik ve Yönlendirme'],
  ['turk dili ve edebiyati','Türk Dili ve Edebiyatı'],
  ['t c inkilap tarihi ve ataturkculuk','T.C. İnkılap Tarihi ve Atatürkçülük'],
  ['secmeli adabimuaseret','S. Adabımuaşeret'],
  ['secmeli ikinci yabanci dil','S. İkinci Yabancı Dil'],
  ['secmeli klasik ahlak metinleri','S. Klasik Ahlak Metinleri'],
  ['klasik ahlak metinleri','S. Klasik Ahlak Metinleri'],
  ['secmeli turk sosyal hayatinda aile','S. Türk Sosyal Hayatında Aile'],
  ['turk sosyal hayatinda aile','S. Türk Sosyal Hayatında Aile'],
  ['secmeli matematik uygulamalari','S. Matematik Uygulamaları'],
  ['secmeli peygamberimizin hayati','S. Peygamberimizin Hayatı'],
  ['secmeli proje tasarimi ve uygulamalari','S. Proje Tasarımı ve Uygulamaları'],
  ['secmeli spor egitimi','S. Spor Eğitimi'],
  ['secmeli temel dini bilgiler','S. Temel Dini Bilgiler']
].forEach(([alias,target])=>SUBJECT_ALIASES.set(alias,SUBJECT_CATALOG.find(s=>s.name===target)));
let SUBJECT_SETTINGS_RUNTIME = [...SUBJECT_CATALOG];
let MEMORY_DB_VALUE = null;
let MEMORY_SESSION_LOGGED_IN = false;
let FIREBASE_APP = null;
let FIREBASE_AUTH = null;
let FIREBASE_DB = null;
let REMOTE_READY = false;
let REMOTE_SAVE_TIMER = null;
let REMOTE_RETRY_TIMER = null;
let REMOTE_HYDRATE_PROMISE = null;
let REMOTE_SAVE_PENDING = false;
let APP_STARTED = false;
let CURRENT_USER = null;
let CURRENT_ROLE = 'guest';

function uid(prefix='id'){
  const safePrefix=String(prefix||'id').replace(/[^a-z0-9_-]/gi,'')||'id';
  if(globalThis.crypto?.randomUUID) return `${safePrefix}_${crypto.randomUUID().replace(/-/g,'').slice(0,12)}`;
  return `${safePrefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,9)}`;
}

let DB = loadDB();

function makeEmptyDB(){ return { teachers: [], schedules: [], tasks: [], meta: {}, settings: { schoolName: 'FETGEM Fen Lisesi', classes: [...CLASS_LIST], days: DAY_NAMES, hours: HOURS, lessonTimes: LESSON_TIMES, sharedLessonPairs: DEFAULT_SHARED_LESSON_PAIRS } }; }
function normalizeDB(d){
  d.meta=d.meta||{};
  d.settings=d.settings||{};
  if(!d.settings.schoolName) d.settings.schoolName='FETGEM Fen Lisesi';
  d.settings.classes=normalizeClassSettings(d.settings.classes, d.meta);
  d.settings.days=normalizeDaySettings(d.settings.days);
  d.settings.hours=normalizeHourSettings(d.settings.hours, d.settings.lessonTimes);
  d.settings.lessonTimes=normalizeLessonTimes(d.settings.lessonTimes, d.settings.hours);
  d.settings.subjects=normalizeSubjectSettings(d.settings.subjects);
  SUBJECT_SETTINGS_RUNTIME=d.settings.subjects.map(s=>({...s,key:plainKey(s.name)}));
  d.settings.sharedLessonPairs=normalizeSharedLessonPairs(d.settings.sharedLessonPairs);
  const rawTeachers=Array.isArray(d.teachers)?d.teachers:[];
  // Çok eski kayıtlarda ders/görev öğretmene ham numarayla bağlı olabilir: yalnızca bu dönüşüm için
  // geçici eşleme kurulur, hiçbir yerde saklanmaz.
  const legacyIdMap=new Map();
  rawTeachers.forEach(t=>{
    const digits=String(t._tcRaw||t.identityNo||(/^\d{11}$/.test(String(t.id||''))?t.id:'')).replace(/\D+/g,'');
    if(digits&&t.id) legacyIdMap.set(digits,t.id);
  });
  d.teachers=sortedTeachers(rawTeachers.map(normalizeTeacherRecord));
  // Öğretmen No: pozitif tamsayı, benzersiz. Kimlik de numaradan türer ('t12').
  const idRemap=assignTeacherNumbers(d.teachers);
  const relinkTeacherId=id=>{
    const legacy=legacyIdMap.has(id)?legacyIdMap.get(id):id;
    return idRemap.has(legacy)?idRemap.get(legacy):legacy;
  };
  d.schedules=normalizeScheduleRecords((Array.isArray(d.schedules)?d.schedules:[]).map(s=>{
    const next=relinkTeacherId(s.teacherId);
    return next===s.teacherId?s:{...s,teacherId:next};
  }));
  d.tasks=normalizeTaskRecords((Array.isArray(d.tasks)?d.tasks:[]).map(task=>{
    const next=relinkTeacherId(task.teacherId);
    return next===task.teacherId?task:{...task,teacherId:next};
  }),d.teachers);
  syncSubjectsWithSchedule(d);
  d.meta.dataNormalizationVersion=DATA_NORMALIZATION_VERSION;
  return d;
}
function classOrderCompare(a,b){
  const pa=String(a||'').match(/^(\d+)(.*)$/), pb=String(b||'').match(/^(\d+)(.*)$/);
  const ga=pa?Number(pa[1]):Infinity, gb=pb?Number(pb[1]):Infinity;
  if(ga!==gb) return ga<gb?-1:1;
  return String(pa?pa[2]:a||'').localeCompare(String(pb?pb[2]:b||''),'tr');
}
function sortedClassList(list){ return (Array.isArray(list)?list:[]).slice().sort(classOrderCompare); }
function normalizeClassSettings(classes, meta={}){
  let list=Array.isArray(classes)&&classes.length ? classes.map(cleanClassName).filter(Boolean) : [...CLASS_LIST];
  if(meta.classMigrationVersion!==CLASS_MIGRATION_VERSION){
    list=list.filter(cls=>!['12C','12D'].includes(cls));
    meta.classMigrationVersion=CLASS_MIGRATION_VERSION;
  }
  const seen=new Set();
  return sortedClassList(list.filter(cls=>{ if(seen.has(cls)) return false; seen.add(cls); return true; }));
}
function normalizeDaySettings(days){
  const source=Array.isArray(days)&&days.length ? days : DAY_NAMES;
  const seen=new Set(), list=[];
  source.forEach(day=>{
    const clean=String(day||'').replace(/\s+/g,' ').trim();
    const key=plainKey(clean);
    if(clean&&!seen.has(key)){ seen.add(key); list.push(clean); }
  });
  return list.length ? list : [...DAY_NAMES];
}
function normalizeHourSettings(hours, lessonTimes){
  const source=Array.isArray(hours)&&hours.length ? hours : (Array.isArray(lessonTimes)&&lessonTimes.length ? lessonTimes.map(t=>t.hour) : HOURS);
  const list=[...new Set(source.map(h=>Number(h)).filter(h=>Number.isFinite(h)&&h>0))].sort((a,b)=>a-b);
  return list.length ? list : [...HOURS];
}
function normalizeLessonTimes(lessonTimes, hours){
  const source=Array.isArray(lessonTimes)?lessonTimes:[];
  return hours.map(hour=>{
    const item=source.find(t=>Number(t.hour)===Number(hour)) || LESSON_TIMES.find(t=>Number(t.hour)===Number(hour)) || {};
    return {hour:Number(hour),start:String(item.start||'').trim(),end:String(item.end||'').trim()};
  });
}
function migrateSubjectName(name){
  // "Seçmeli " ön ekini "S. " ile değiştir (büyük/küçük harf fark etmez)
  return name.replace(/^Seçmeli\s+/i,'S. ').replace(/\s+Seçmeli\s+/gi,' S. ');
}
function normalizeSubjectSettings(subjects){
  const source=Array.isArray(subjects)&&subjects.length ? subjects : SUBJECT_CATALOG;
  const seen=new Set(), list=[];
  source.forEach(item=>{
    const rawName=String(item?.name||item?.[0]||'').replace(/\s+/g,' ').trim();
    if(!rawName) return;
    const name=migrateSubjectName(rawName);
    const key=plainKey(name);
    if(seen.has(key)) return;
    seen.add(key);
    // fallback: önce yeni adla, bulamazsa eski adla (migration sonrası eşleşmesi için)
    const fallback=SUBJECT_CATALOG.find(s=>s.key===key)
      || SUBJECT_CATALOG.find(s=>plainKey(migrateSubjectName(s.name))===key);
    const code=upperNamePart(String(item?.code||item?.[1]||fallback?.code||name.split(/\s+/).map(w=>w[0]).join('')).replace(/\s+/g,' ').trim());
    list.push({name,code});
  });
  return list.length ? list : SUBJECT_CATALOG.map(s=>({name:s.name,code:s.code}));
}
function normalizeSharedLessonPairs(pairs){
  const list=[], seen=new Set();
  // Varsayılan çiftler yalnızca liste hiç oluşturulmamışken eklenir; kullanıcı sildikten sonra geri gelmez
  (Array.isArray(pairs)?pairs:DEFAULT_SHARED_LESSON_PAIRS).forEach(pair=>{
    if(!Array.isArray(pair)||pair.length<2) return;
    const a=subjectInfo(pair[0])?.name || migrateSubjectName(String(pair[0]||'').replace(/\s+/g,' ').trim());
    const b=subjectInfo(pair[1])?.name || migrateSubjectName(String(pair[1]||'').replace(/\s+/g,' ').trim());
    if(!a||!b||plainKey(a)===plainKey(b)) return;
    const key=[plainKey(a),plainKey(b)].sort().join('__');
    if(seen.has(key)) return;
    seen.add(key);
    list.push([a,b]);
  });
  return list;
}
function subjectSettings(){ return SUBJECT_SETTINGS_RUNTIME.map(s=>({name:s.name,code:s.code,key:s.key||plainKey(s.name)})); }
function schoolDays(){ return normalizeDaySettings(DB?.settings?.days); }
function schoolHours(){ return normalizeHourSettings(DB?.settings?.hours, DB?.settings?.lessonTimes); }
function dayOrder(day){ const days=schoolDays(), i=days.indexOf(day); return i>=0?i:DAY_NAMES.indexOf(day); }
function hourOrder(hour){ const hours=schoolHours(), i=hours.indexOf(Number(hour)); return i>=0?i:HOURS.indexOf(Number(hour)); }
function loadDB(){
  // localStorage yalnızca oturum içi geçici önbellek olarak kullanılır.
  // Gerçek veri kaynağı Firebase'dir; uygulama açılınca hydrateRemoteDB() çağrılır.
  try{
    const d=JSON.parse(readStorage(STORAGE_KEY)||'null');
    if(d&&Array.isArray(d.teachers)&&Array.isArray(d.schedules)){
      normalizeDB(d);
      return d;
    }
  }catch(e){}
  return makeEmptyDB();
}
function readStorage(key){ try{ return localStorage.getItem(key); }catch(e){ return MEMORY_DB_VALUE; } }
function writeStorage(key,value){ MEMORY_DB_VALUE=value; try{ localStorage.setItem(key,value); }catch(e){} }
function readSession(){ try{ return sessionStorage.getItem('obsLoggedIn')==='1'; }catch(e){ return MEMORY_SESSION_LOGGED_IN; } }
function writeSession(){ MEMORY_SESSION_LOGGED_IN=true; try{ sessionStorage.setItem('obsLoggedIn','1'); }catch(e){} }
function clearSession(){ MEMORY_SESSION_LOGGED_IN=false; try{ sessionStorage.removeItem('obsLoggedIn'); }catch(e){} clearAuthHint(); }
// Cihazda oturum olduğuna dair küçük ipucu ('admin' | 'user'): giriş formunu hiç göstermeden açılışı hızlandırır.
// Yetki kararı ipucuyla verilmez; Firebase oturumu ve sunucu kuralları geçerlidir.
function readAuthHint(){ try{ const v=localStorage.getItem('obsAuthHint'); return v==='admin'||v==='user'?v:''; }catch(e){ return ''; } }
function writeAuthHint(role){ try{ if(role==='admin'||role==='user') localStorage.setItem('obsAuthHint',role); }catch(e){} }
function clearAuthHint(){ try{ localStorage.removeItem('obsAuthHint'); }catch(e){} }
function endAuthPending(){ document.documentElement.classList.remove('auth-pending'); }
function dbForStorage(db){
  // Kimlik numarası türünden hiçbir alan (_tcRaw, identityNo) kaydedilmez
  return {...db, teachers: db.teachers.map(t=>{ const {_tcRaw, identityNo, ...rest}=t; return {...rest}; })};
}
function isAdminUser(){ return CURRENT_ROLE === 'admin'; }
function requireAdminAction(message='Bu işlem için admin yetkisi gerekir.'){
  if(isAdminUser()) return true;
  showToast(message,'warning');
  return false;
}
function restoreDBFromStorage(){
  try{
    const d=JSON.parse(readStorage(STORAGE_KEY)||'null');
    if(d&&Array.isArray(d.teachers)&&Array.isArray(d.schedules)){
      DB=normalizeDB(d);
      return true;
    }
  }catch(e){}
  return false;
}
function applyAuthUiState(){
  const isAdmin=isAdminUser(), isReadOnly=!isAdmin;
  document.body.classList.toggle('role-admin', isAdmin);
  document.body.classList.toggle('role-user', isReadOnly);
  document.body.dataset.authRole=CURRENT_ROLE;
  ['nav-settings','bnav-settings'].forEach(id=>{
    const el=getEl(id);
    if(!el) return;
    const wrapper=el.closest?.('.nav-item') || el;
    wrapper.classList.toggle('d-none', !isAdmin);
    el.setAttribute('aria-disabled', isAdmin ? 'false' : 'true');
    el.tabIndex=isAdmin ? 0 : -1;
  });
}
function saveDB(){
  if(!isAdminUser()){
    restoreDBFromStorage();
    showToast('Bu işlem için admin yetkisi gerekir. Değişiklik kaydedilmedi.','warning');
    renderAll();
    return false;
  }
  normalizeDB(DB);
  writeStorage(STORAGE_KEY, JSON.stringify(dbForStorage(DB)));
  queueRemoteSave();
  return true;
}
function hasFirebaseConfig(){ return !!window.OGRETMEN_FIREBASE_CONFIG?.databaseURL; }
function initFirebase(){
  if(!window.firebase||!hasFirebaseConfig()) return false;
  if(!FIREBASE_APP) FIREBASE_APP=window.firebase.apps?.length ? window.firebase.app() : window.firebase.initializeApp(window.OGRETMEN_FIREBASE_CONFIG);
  FIREBASE_AUTH=window.firebase.auth();
  FIREBASE_DB=window.firebase.database();
  return true;
}
function canUseLocalAuthFallback(){
  return location.protocol==='file:' || ['localhost','127.0.0.1','::1'].includes(location.hostname);
}
function showLoginSystemMessage(message){
  const err=getEl('loginError');
  if(!err) return;
  err.textContent=message;
  err.classList.remove('d-none');
}
function remoteRef(){ return FIREBASE_DB?.ref(REMOTE_DB_PATH); }
function queueRemoteSave(){
  if(!isAdminUser()||!remoteRef()) return;
  REMOTE_SAVE_PENDING=true;
  clearTimeout(REMOTE_SAVE_TIMER);
  if(!REMOTE_READY){
    showSyncState('Bulut kaydı bekliyor', 'warning');
    scheduleRemoteRetry();
    return;
  }
  REMOTE_SAVE_TIMER=setTimeout(pushRemoteDB,350);
}
function pushRemoteDB(){
  if(!isAdminUser()||!REMOTE_READY||!remoteRef()||!REMOTE_SAVE_PENDING) return Promise.resolve();
  REMOTE_SAVE_PENDING=false;
  return remoteRef().set(dbForStorage(DB)).then(()=>{
    showSyncState('Bulut bağlı','success');
  }).catch(()=>{
    REMOTE_READY=false;
    REMOTE_SAVE_PENDING=true;
    showSyncState('Bulut kaydı bekliyor', 'warning');
    scheduleRemoteRetry();
  });
}
function scheduleRemoteRetry(delay=8000){
  if(!isAdminUser()||!remoteRef()) return;
  clearTimeout(REMOTE_RETRY_TIMER);
  REMOTE_RETRY_TIMER=setTimeout(()=>{
    REMOTE_RETRY_TIMER=null;
    if(!isAdminUser()||!REMOTE_SAVE_PENDING) return;
    hydrateRemoteDB().catch(()=>{
      showSyncState('Bulut kaydı bekliyor', 'warning');
      if(REMOTE_SAVE_PENDING) scheduleRemoteRetry(Math.min(delay*2,60000));
    });
  }, delay);
}
function showSyncState(text='',tone=''){
  const badge=getEl('versionBadge');
  if(!badge) return;
  badge.title=text;
  badge.className=`nav-link version-pill${tone?` version-${tone}`:''}`;
}
async function hydrateRemoteDB(){
  if(!remoteRef()) return;
  if(REMOTE_HYDRATE_PROMISE) return REMOTE_HYDRATE_PROMISE;
  REMOTE_HYDRATE_PROMISE=(async()=>{
    const snapshot=await remoteRef().once('value');
    const remote=snapshot.val();
    const keepLocalPending=isAdminUser()&&REMOTE_SAVE_PENDING;
    if(remote&&Array.isArray(remote.teachers)&&Array.isArray(remote.schedules)){
      const needsMigration=remote.meta?.dataNormalizationVersion!==DATA_NORMALIZATION_VERSION;
      if(keepLocalPending){
        normalizeDB(DB);
        writeStorage(STORAGE_KEY, JSON.stringify(dbForStorage(DB)));
      }else{
        DB=normalizeDB(remote);
        writeStorage(STORAGE_KEY, JSON.stringify(dbForStorage(DB)));
        // Versiyon eskiyse normalize edilmiş veriyi Firebase'e geri yaz (bir kez)
        if(needsMigration&&isAdminUser()) await remoteRef().set(dbForStorage(DB)).catch(()=>{});
      }
    }else{
      if(keepLocalPending){
        normalizeDB(DB);
      }else{
        // Firebase'de veri yok — boş veritabanıyla başla, seed yükleme yok
        DB=makeEmptyDB();
      }
      writeStorage(STORAGE_KEY, JSON.stringify(dbForStorage(DB)));
      if(isAdminUser()&&!REMOTE_SAVE_PENDING) await remoteRef().set(dbForStorage(DB));
    }
    REMOTE_READY=true;
    clearTimeout(REMOTE_RETRY_TIMER);
    showSyncState('Bulut bağlı','success');
    if(REMOTE_SAVE_PENDING&&isAdminUser()) await pushRemoteDB();
  })();
  try{
    return await REMOTE_HYDRATE_PROMISE;
  }finally{
    REMOTE_HYDRATE_PROMISE=null;
  }
}
/* ── Görev türleri ───────────────────────────────────────────
   Dört başlık vardır:
   1) Sınıf Rehber Öğretmenliği  → öğretmen kartındaki "Sınıfı" alanından gelir (t.classAdvisor)
   2) Kulüp                      → öğretmen kartındaki "Kulübü" alanından gelir (t.club)
   3) Kurul Komisyon Üyelikleri  → DB.tasks: başlık = kurul/komisyon adı, role = Başkan | Asıl Üye | Yedek Üye
   4) Belirli Gün ve Haftalar    → DB.tasks: başlık = gün/hafta adı, startDate/endDate
   1 ve 2 ayrıca saklanmaz; tek kaynak öğretmen kartıdır. Görev listesi ve aktarımlar hepsini birlikte gösterir. */
function taskKindFromText(text){
  const k=plainKey(text);
  if(!k) return '';
  if(/rehber|sinif ogretmen|sinif ogrt|sinif danisman/.test(k)) return TASK_KIND_ADVISOR;
  if(/kulup/.test(k)) return TASK_KIND_CLUB;
  if(/proje/.test(k)) return TASK_KIND_PROJECT;
  if(/zumre/.test(k)) return TASK_KIND_ZUMRE;          // zümre başkanlığı bir görevdir, kurul üyeliği değil
  if(/kurul|komisyon|uyelik/.test(k)) return TASK_KIND_COMMITTEE;
  if(/belirli|gun|hafta/.test(k)) return TASK_KIND_DAYS;
  return '';
}
// Dört standart tür dışında istenen her tür (Proje, Zümre Başkanlığı, Sınav Görevi …) serbestçe kullanılabilir.
function resolveTaskKind(text){
  const raw=String(text||'').trim().replace(/\s+/g,' ');
  return taskKindFromText(raw)||raw;
}
function taskKindsInUse(){
  return [...new Set((DB.tasks||[]).map(t=>t.kind).filter(k=>k&&!TASK_KINDS.includes(k)))].sort((a,b)=>a.localeCompare(b,'tr'));
}
function taskRoleFromText(text){
  const k=plainKey(text);
  if(!k) return '';
  if(/baskan/.test(k)) return 'Başkan';
  if(/yedek/.test(k)) return 'Yedek Üye';
  if(/asil|asli|uye/.test(k)) return 'Asıl Üye';
  return '';
}
function taskKindOrder(kind){ const i=TASK_KINDS.indexOf(kind); return i<0?TASK_KINDS.length:i; }
function taskKindCompare(a,b){ return taskKindOrder(a)-taskKindOrder(b)||String(a).localeCompare(String(b),'tr'); }
function taskDateText(startDate,endDate){
  const f=v=>{ const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m?`${m[3]}.${m[2]}.${m[1]}`:String(v||''); };
  const a=f(startDate), b=f(endDate);
  return a&&b&&a!==b?`${a} – ${b}`:(a||b||'');
}

// Kulüp ve Proje: öğretmen kartında virgül/noktalı virgülle ayrılmış metin; her biri ayrı görev satırıdır
function teacherFieldList(t,field){ return String(t?.[field]||'').split(/[;,\n]+/).map(x=>x.trim()).filter(Boolean); }
function setTeacherFieldList(t,field,list){
  const seen=new Set(), out=[];
  (list||[]).forEach(x=>{ const v=String(x||'').trim(), key=plainKey(v); if(v&&!seen.has(key)){ seen.add(key); out.push(v); } });
  t[field]=out.join(', ');
}
function teacherClubList(t){ return teacherFieldList(t,'club'); }
function setTeacherClubList(t,list){ setTeacherFieldList(t,'club',list); }
function isTeacherFieldKind(kind){ return kind===TASK_KIND_ADVISOR||!!TASK_LIST_FIELDS[kind]; }

// Eski kayıtları yeni düzene çevirir: Kulüp / Sınıf rehberliği görevleri öğretmen kartına taşınır,
// Kurul · Komisyon · Zümre tek başlıkta toplanır, "Ayrıntılar" açıklamaya katılır.
function normalizeTaskRecords(tasks,teachers){
  const out=[];
  tasks.forEach(task=>{
    if(!task) return;
    const teacher=teachers.find(t=>t.id===task.teacherId);
    let kind=taskKindFromText(task.kind);
    // "Başkan", "Asıl Üye", "Yedek Üye" bir görev türü değil üyelik rolüdür: yanlış aktarılmış kayıtları düzelt
    const kindAsRole=!kind&&/^(baskan|asil uye|asli uye|yedek uye|uye)$/.test(plainKey(task.kind))?taskRoleFromText(task.kind):'';
    if(kindAsRole) kind=TASK_KIND_COMMITTEE;
    const title=String(task.title||'').trim().replace(/^(kulüp|kulup):\s*/i,'');
    let description=String(task.description||'').trim().replace(/^(kulüp|sinif|sınıf|konu|grup):\s*/i,'');
    const details=String(task.details||'').trim();
    if(details&&!details.includes('Okul zümre başkanları')&&!description.includes(details)) description=description?`${description} — ${details}`:details;
    if(kind===TASK_KIND_ADVISOR){
      if(teacher&&!teacher.classAdvisor) teacher.classAdvisor=cleanClassName(title||description);
      return;
    }
    if(TASK_LIST_FIELDS[kind]){
      if(teacher&&title) setTeacherFieldList(teacher,TASK_LIST_FIELDS[kind],[...teacherFieldList(teacher,TASK_LIST_FIELDS[kind]),title]);
      return;
    }
    const rec={id:task.id||uid('g'),teacherId:task.teacherId,kind:kind||String(task.kind||'').trim()||'Diğer',title,description,startDate:task.startDate||'',endDate:task.endDate||''};
    const rawRole=String(task.role||'').trim();
    if(kind===TASK_KIND_COMMITTEE) rec.role=kindAsRole||taskRoleFromText(rawRole)||taskRoleFromText(description);
    else if(rawRole) rec.role=rawRole;
    out.push(rec);
  });
  // Aynı öğretmen + tür + görev (+ başlangıç) birden fazla kez varsa tek kayıtta birleştir (yinelenen aktarımlar)
  const seen=new Map(), unique=[];
  out.forEach(rec=>{
    const key=[rec.teacherId,rec.kind,plainKey(rec.title),rec.startDate||''].join('|');
    const prev=seen.get(key);
    if(!prev){ seen.set(key,rec); unique.push(rec); return; }
    if(!prev.role&&rec.role) prev.role=rec.role;
    if(!prev.description&&rec.description) prev.description=rec.description;
    if(!prev.endDate&&rec.endDate) prev.endDate=rec.endDate;
  });
  return unique;
}

// Öğretmen kartı alanları + kayıtlı görevler, tek liste halinde
function allTaskRows(){
  const rows=[];
  DB.teachers.forEach(t=>{
    const adv=cleanClassName(t.classAdvisor);
    if(adv) rows.push({key:'adv:'+t.id,source:'teacher',kind:TASK_KIND_ADVISOR,teacherId:t.id,title:adv,role:'',description:'',startDate:'',endDate:''});
    Object.entries(TASK_LIST_FIELDS).forEach(([kind,field])=>teacherFieldList(t,field).forEach((name,i)=>rows.push({key:`${TASK_KEY_PREFIX[field]}:${t.id}:${i}`,source:'teacher',kind,teacherId:t.id,title:name,role:'',description:'',startDate:'',endDate:''})));
  });
  (DB.tasks||[]).forEach(task=>rows.push({key:task.id,source:'task',kind:task.kind||'Diğer',teacherId:task.teacherId,title:task.title||'',role:task.role||'',description:task.description||'',startDate:task.startDate||'',endDate:task.endDate||''}));
  return rows;
}
function taskRowsCompare(a,b){
  return taskKindCompare(a.kind,b.kind)
    ||(a.kind===TASK_KIND_ADVISOR?classOrderCompare(a.title,b.title):String(a.title).localeCompare(String(b.title),'tr'))
    ||teacherCompare(teacherById(a.teacherId),teacherById(b.teacherId));
}
function teacherTaskRows(id){ return allTaskRows().filter(r=>r.teacherId===id).sort(taskRowsCompare); }

function removeTaskRow(key){
  key=String(key||'');
  if(key.startsWith('adv:')){ const t=teacherById(key.slice(4)); if(!t) return false; t.classAdvisor=''; return true; }
  const lm=key.match(/^(club|proj):([^:]+):(\d+)$/);
  if(lm){
    const field=lm[1]==='club'?'club':'project', t=teacherById(lm[2]);
    if(!t) return false;
    const list=teacherFieldList(t,field); list.splice(Number(lm[3]),1); setTeacherFieldList(t,field,list);
    return true;
  }
  const before=(DB.tasks||[]).length;
  DB.tasks=(DB.tasks||[]).filter(x=>x.id!==key);
  return DB.tasks.length!==before;
}

// Bir görevi doğrular; hata varsa metnini döndürür (boş = geçerli)
function validateTaskSpec(spec,opts={}){
  const t=teacherById(spec.teacherId);
  if(!t) return 'Öğretmen seçiniz.';
  const kind=String(spec.kind||'').trim();
  if(!kind) return 'Görev türü seçiniz.';
  if(kind.length>60) return 'Görev türü en fazla 60 karakter olmalı.';
  const title=String(spec.title||'').trim();
  if(kind===TASK_KIND_ADVISOR){
    const cls=cleanClassName(title);
    if(!cls) return 'Sınıf seçiniz.';
    if(!(DB.settings.classes||CLASS_LIST).includes(cls)) return `${cls} sınıfı sistemde tanımlı değil.`;
    if(!opts.takeOver){
      const other=DB.teachers.find(o=>o.id!==t.id&&cleanClassName(o.classAdvisor)===cls);
      if(other&&!String(opts.oldKey||'').startsWith('adv:'+other.id)) return `${cls} sınıfının rehber öğretmeni zaten ${teacherName(other)}.`;
    }
    return '';
  }
  if(!title) return kind===TASK_KIND_CLUB?'Kulüp adını yazınız.':kind===TASK_KIND_PROJECT?'Proje adını yazınız.':kind===TASK_KIND_COMMITTEE?'Kurul / komisyon adını yazınız.':kind===TASK_KIND_DAYS?'Gün / hafta adını yazınız.':'Görev adını yazınız.';
  if(kind===TASK_KIND_COMMITTEE&&spec.role&&!TASK_ROLES.includes(spec.role)) return 'Üyelik: Başkan, Asıl Üye veya Yedek Üye olmalı.';
  if(!TASK_LIST_FIELDS[kind]&&spec.startDate&&spec.endDate&&spec.endDate<spec.startDate) return 'Bitiş tarihi başlangıçtan önce olamaz.';
  return '';
}

// Görevi uygular (modal ve Excel aktarımı aynı yolu kullanır). opts: {oldKey, takeOver}
// Dönüş: {ok, message, status:'added'|'updated'|'unchanged'}
function applyTaskSpec(spec,opts={}){
  const err=validateTaskSpec(spec,opts);
  if(err) return {ok:false,message:err};
  const t=teacherById(spec.teacherId), title=String(spec.title||'').trim();
  const oldKey=String(opts.oldKey||'');
  const keepId=oldKey&&!/^(adv|club|proj):/.test(oldKey)?oldKey:'';
  if(oldKey) removeTaskRow(oldKey);
  let status='added';
  spec={...spec,kind:String(spec.kind||'').trim()};
  if(spec.kind===TASK_KIND_ADVISOR){
    const cls=cleanClassName(title);
    if(opts.takeOver) DB.teachers.forEach(o=>{ if(o.id!==t.id&&cleanClassName(o.classAdvisor)===cls) o.classAdvisor=''; });
    status=cleanClassName(t.classAdvisor)===cls?'unchanged':(t.classAdvisor?'updated':'added');
    t.classAdvisor=cls;
  } else if(TASK_LIST_FIELDS[spec.kind]){
    const field=TASK_LIST_FIELDS[spec.kind];
    const list=teacherFieldList(t,field), exists=list.some(x=>plainKey(x)===plainKey(title));
    if(!exists) list.push(title);
    setTeacherFieldList(t,field,list);
    status=exists?'unchanged':'added';
  } else {
    DB.tasks=DB.tasks||[];
    const kind=String(spec.kind).trim();
    const same=x=>x.teacherId===t.id&&x.kind===kind&&plainKey(x.title)===plainKey(title)&&(x.startDate||'')===(spec.startDate||'');
    const rec={id:keepId||uid('g'),teacherId:t.id,kind,title,description:String(spec.description||'').trim(),startDate:spec.startDate||'',endDate:spec.endDate||''};
    const role=String(spec.role||'').trim();
    if(kind===TASK_KIND_COMMITTEE) rec.role=role||'Asıl Üye';
    else if(role) rec.role=role;
    const existing=DB.tasks.find(same);
    if(existing){ rec.id=existing.id; Object.keys(existing).forEach(k=>delete existing[k]); Object.assign(existing,rec); status='updated'; }
    else DB.tasks.push(rec);
  }
  return {ok:true,message:'',status};
}

// Benzersiz kısaltma üretir: mevcut kod → ad baş harfleri → ilk 3..6 harf → sayı eki
function uniqueSubjectCode(name,usedCodes,preferred=''){
  const up=String(name||'').replace(/\s+/g,' ').trim().toLocaleUpperCase('tr-TR');
  const letters=up.replace(/[^A-ZÇĞİÖŞÜ0-9]/g,'');
  const words=up.split(' ').filter(Boolean);
  const initials=words.map(w=>w[0]).join('');
  const catalogCode=subjectInfo(name)?.code||'';
  const cands=[preferred,catalogCode,words.length>1?initials:'',letters.slice(0,3),letters.slice(0,4),letters.slice(0,5),letters.slice(0,6),letters].map(x=>String(x||'').toLocaleUpperCase('tr-TR').trim()).filter(x=>x.length>=2);
  for(const c of cands) if(!usedCodes.has(c)) return c;
  const base=cands[0]||letters.slice(0,3)||'DERS';
  let n=2; while(usedCodes.has(base+n)) n++;
  return base+n;
}

// Programdaki dersler ve öğretmenlerin "verdiği dersler" listesi:
//  • programda geçen her ders, ders listesine (kısaltmasıyla) eklenir
//  • bir öğretmenin programdaki dersleri, kartındaki "verdiği dersler" listesine katılır (elle seçilenler korunur)
function syncSubjectsWithSchedule(d){
  const canon=raw=>String(subjectInfo(raw)?.name||raw||'').replace(/\s+/g,' ').trim();
  const known=new Set(d.settings.subjects.map(x=>plainKey(x.name)));
  const codes=new Set(d.settings.subjects.map(x=>String(x.code||'').toLocaleUpperCase('tr-TR')));
  const byTeacher=new Map();
  (d.schedules||[]).forEach(sc=>{
    const name=canon(sc.subject), key=plainKey(name);
    if(!key) return;
    if(!known.has(key)){ known.add(key); const code=uniqueSubjectCode(name,codes); codes.add(code); d.settings.subjects.push({name,code}); }
    if(!byTeacher.has(sc.teacherId)) byTeacher.set(sc.teacherId,new Map());
    byTeacher.get(sc.teacherId).set(key,name);
  });
  SUBJECT_SETTINGS_RUNTIME=d.settings.subjects.map(x=>({...x,key:plainKey(x.name)}));
  d.teachers.forEach(t=>{
    const merged=new Map();
    (t.subjects||[]).forEach(x=>{ const n=canon(x), k=plainKey(n); if(k) merged.set(k,n); });
    (byTeacher.get(t.id)||new Map()).forEach((n,k)=>{ if(!merged.has(k)) merged.set(k,n); });
    if(merged.size) t.subjects=[...merged.values()];
  });
}

/* ── Öğretmen No ──────────────────────────────────────────────
   Her öğretmenin pozitif tamsayı bir numarası vardır (t.no). Dahili kimlik
   de bu numaradan türer ('t12'). Ders ve görev kayıtları kimlikle bağlıdır;
   numara değişirse kayıtlar yeni kimliğe taşınır (Ayarlar > Öğretmen Numaraları).
   Numara ekranlarda gösterilmez; Excel aktarımlarında anahtar olarak kullanılır. */
function teacherNoValue(v){
  const text=String(v??'').trim().replace(',','.');
  if(!/^\d+(\.0+)?$/.test(text)) return 0;
  const n=Number(text);
  return Number.isSafeInteger(n)&&n>0?n:0;
}
function teacherIdForNo(no){ return 't'+teacherNoValue(no); }
function teacherByNo(no,list=DB.teachers){
  const n=teacherNoValue(no);
  return n?(list.find(t=>teacherNoValue(t.no)===n)||null):null;
}
function nextTeacherNo(list=DB.teachers){
  return (Array.isArray(list)?list:[]).reduce((max,t)=>Math.max(max,teacherNoValue(t.no)),0)+1;
}
// Numarası olmayan/çakışan öğretmenlere numara verir (alfabetik sırada, mevcut en büyük numaradan sonra).
// Kimliği numaradan türetir. Eski kimlik → yeni kimlik eşlemesini döndürür.
function assignTeacherNumbers(teachers){
  const used=new Set(), pending=[];
  teachers.forEach(t=>{
    const n=teacherNoValue(t.no);
    if(n&&!used.has(n)){ t.no=n; used.add(n); } else pending.push(t);
  });
  let next=[...used].reduce((m,n)=>Math.max(m,n),0)+1;
  pending.forEach(t=>{ t.no=next++; });
  const idRemap=new Map();
  teachers.forEach(t=>{
    const id=teacherIdForNo(t.no);
    if(t.id!==id){ idRemap.set(t.id,id); t.id=id; }
  });
  return idRemap;
}
function getEl(id){ return document.getElementById(id); }
function escapeHtml(v){ return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function escapeJsString(v){ return String(v??'').replace(/[\\'"\n\r\u2028\u2029]/g,ch=>({'\\':'\\\\',"'":"\\'",'"':'\\"','\n':'\\n','\r':'\\r','\u2028':'\\u2028','\u2029':'\\u2029'}[ch])); }
function escapeInlineJsString(v){ return escapeHtml(escapeJsString(v)); }
function normalizeText(v){ return String(v||'').toLocaleLowerCase('tr-TR').replace(/\s+/g,' ').trim(); }
function plainKey(v){ return normalizeText(v).replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(); }
function cleanClassName(v){ const raw=String(v||'').toLocaleUpperCase('tr-TR').replace(/\s+/g,''); const m=raw.match(/^(\d{1,2})([A-ZÇĞİÖŞÜ])$/); return m?`${m[1]}${m[2]}`:raw; }
function titleCaseNamePart(value){
  return String(value||'').replace(/\s+/g,' ').trim().split(' ').filter(Boolean).map(word=>
    word.split('-').map(part=>{
      const lower=part.toLocaleLowerCase('tr-TR');
      return lower ? lower.charAt(0).toLocaleUpperCase('tr-TR')+lower.slice(1) : '';
    }).join('-')
  ).join(' ');
}
function upperNamePart(value){ return String(value||'').replace(/\s+/g,' ').trim().toLocaleUpperCase('tr-TR'); }
function teacherNameParts(t){
  const rawFirst=String(t?.firstName||'').replace(/\s+/g,' ').trim();
  const rawLast=String(t?.lastName||'').replace(/\s+/g,' ').trim();
  const full=`${rawFirst} ${rawLast}`.replace(/\s+/g,' ').trim();
  if(rawLast) return {first:titleCaseNamePart(rawFirst), last:upperNamePart(rawLast)};
  const parts=full.split(' ').filter(Boolean);
  if(parts.length>1) return {first:titleCaseNamePart(parts.slice(0,-1).join(' ')), last:upperNamePart(parts[parts.length-1])};
  return {first:titleCaseNamePart(full), last:''};
}
function teacherName(t){
  const parts=teacherNameParts(t);
  return `${parts.first} ${parts.last}`.replace(/\s+/g,' ').trim() || 'Adsız Öğretmen';
}
function compactTeacherCode(t){
  if(!t) return '—';
  const parts=teacherNameParts(t);
  const first=parts.first.split(/\s+/).filter(Boolean).map(w=>upperNamePart(w.slice(0,1))+'.').join('');
  const last=parts.last.split(/\s+/).filter(Boolean).map(w=>upperNamePart(w).slice(0,3)).join(' ');
  return `${first}${last}`.trim() || teacherName(t);
}
function sheetTeacherCode(t){
  if(!t) return '—';
  const parts=teacherNameParts(t);
  const firstCode=parts.first.split(/\s+/).filter(Boolean).map(w=>upperNamePart(w).slice(0,1)).join('');
  const lastWords=parts.last.split(/\s+/).filter(Boolean);
  const lastCode=lastWords.length>1
    ? lastWords.map(w=>upperNamePart(w).slice(0,1)).join('')
    : (lastWords[0] ? upperNamePart(lastWords[0]).slice(0,3) : '');
  return `${firstCode}${lastCode}`.replace(/\s+/g,'').trim() || compactTeacherCode(t);
}
function uniqueScheduleHourKey(s, scope='teacher'){
  const base=`${s.day||''}__${Number(s.hour)||''}`;
  if(scope==='class') return `${s.className||''}__${base}`;
  if(scope==='teacher') return `${s.teacherId||''}__${base}`;
  return base;
}
function uniqueScheduleHourCount(items, scope='teacher'){
  return new Set((items||[]).map(s=>uniqueScheduleHourKey(s, scope))).size;
}
function compactHourList(hours){
  const values=[...new Set((hours||[]).map(Number).filter(Boolean))].sort((a,b)=>a-b);
  if(!values.length) return '—';
  const prefix=values.slice(0,-1).join(', ');
  return `${prefix}${prefix?', ':''}${values.at(-1)}. Saat${values.length>1?'ler':''}`;
}
function mergeSameHourLessons(items, scope='teacher'){
  const map=new Map();
  (items||[]).forEach(s=>{
    const key=uniqueScheduleHourKey(s, scope);
    const item=map.get(key);
    if(item){
      item.subjects.push(s.subject);
      item.notes.push(s.note||'');
      item.records.push(s);
    } else {
      map.set(key,{...s,subjects:[s.subject],notes:[s.note||''],records:[s]});
    }
  });
  return [...map.values()];
}
function normalizeBranchName(value){
  const text=String(value||'').replace(/\s+/g,' ').trim();
  const noRole=text.replace(/^(Müdür Başyardımcısı|Müdür Yardımcısı|Müdür)\s*\/\s*/i,'').trim();
  const key=plainKey(noRole);
  const branchMap={
    'beden egitimi':'Beden Eğitimi',
    'bilisim teknolojileri':'Bilişim Teknolojileri',
    'din kult ve ahl bil':'Din Kültürü ve Ahlak Bilgisi',
    'din kulturu ve ahlak bilgisi':'Din Kültürü ve Ahlak Bilgisi',
    'kimya kimya teknolojisi':'Kimya',
    'turk dili ve edebiyati':'Türk Dili ve Edebiyatı'
  };
  return branchMap[key]||titleCaseNamePart(noRole);
}
// Rol çözümleyici: kayıtlı t.role varsa onu kullan, yoksa varsayılan
function resolveTeacherRole(t){
  if(t.role) return t.role;
  return 'Öğretmen';
}
function normalizeTeacherRecord(t){
  const parts=teacherNameParts(t);
  const id=t.id||uid('t');
  const rec={...t, id, firstName:parts.first, lastName:parts.last, branch:normalizeBranchName(t.branch), classAdvisor:cleanClassName(t.classAdvisor)};
  // Rol ataması: sabit listeden veya kayıtlı değerden
  rec.role=resolveTeacherRole({...rec, firstName:parts.first, lastName:parts.last});
  // Kimlik numarası türünden hiçbir veri tutulmaz
  delete rec._tcRaw;
  delete rec.identityNo;
  delete rec.phone;
  delete rec.email;
  return rec;
}
function subjectInfo(subject){
  const migrated=migrateSubjectName(String(subject||''));
  const key=plainKey(migrated);
  const settings=subjectSettings();
  const exact=settings.find(s=>s.key===key);
  if(exact) return exact;
  if(SUBJECT_ALIASES.has(key)){
    const alias=SUBJECT_ALIASES.get(key);
    return settings.find(s=>s.key===alias.key) || alias;
  }
  if(key.includes('klasik ahlak')&&key.includes('turk sosyal')) return settings.find(s=>s.name==='S. Klasik Ahlak Metinleri') || SUBJECT_CATALOG.find(s=>s.name==='S. Klasik Ahlak Metinleri');
  if(key.includes('klasik ahlak')) return settings.find(s=>s.name==='S. Klasik Ahlak Metinleri') || SUBJECT_CATALOG.find(s=>s.name==='S. Klasik Ahlak Metinleri');
  if(key.includes('turk sosyal hayatinda aile')) return settings.find(s=>s.name==='S. Türk Sosyal Hayatında Aile') || SUBJECT_CATALOG.find(s=>s.name==='S. Türk Sosyal Hayatında Aile');
  return null;
}
function normalizeSubjectName(subject, teacherId=''){
  const key=plainKey(subject);
  if(key==='gorsel sanatlar muzik'){
    const teacher=teacherById(teacherId);
    if(plainKey(teacher?.branch||'').includes('muzik')) return 'Müzik';
    return 'Görsel Sanatlar';
  }
  return subjectInfo(subject)?.name || migrateSubjectName(titleCaseNamePart(String(subject||'Ders').replace(/\s+/g,' ').trim()));
}
function subjectCode(subject, teacherId=''){
  if(plainKey(subject)==='almanca') return 'ALM';
  const name=normalizeSubjectName(subject, teacherId);
  return subjectInfo(name)?.code || name.split(/\s+/).filter(Boolean).map(w=>upperNamePart(w.slice(0,1))).join('').slice(0,6);
}
function normalizeScheduleRecords(schedules){
  const result=[];
  schedules.forEach(raw=>{
    result.push(normalizeScheduleRecord(raw));
  });
  return result;
}
function normalizeScheduleRecord(raw){
  const subject=normalizeSubjectName(raw.subject, raw.teacherId);
  let note=String(raw.note||'').trim();
  return {...raw, className:cleanClassName(raw.className), subject, note};
}
function teacherById(id){ return DB.teachers.find(t=>t.id===id)||null; }
function teacherCompare(a,b){ return teacherName(a).localeCompare(teacherName(b),'tr') || String(a?.id||'').localeCompare(String(b?.id||''),'tr'); }
function sortedTeachers(list=DB.teachers){ return (Array.isArray(list)?list:[]).slice().sort(teacherCompare); }
function classCompare(a,b){
  const ca=cleanClassName(typeof a==='string'?a:a?.className), cb=cleanClassName(typeof b==='string'?b:b?.className);
  return classOrderCompare(ca,cb);
}
function branchList(){ return [...new Set(DB.teachers.map(t=>t.branch).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr')); }
function dutyPlaceList(){
  const defaults=['Bahçe Batı','Bahçe Doğu','Zemin','1. Kat','2. Kat'];
  const configured=Array.isArray(DB.settings?.dutyPlaces)?DB.settings.dutyPlaces:[];
  const values=[...(configured.length?configured:defaults),...DB.teachers.map(t=>t.dutyPlace).filter(Boolean)];
  const list=[], seen=new Set();
  values.forEach(place=>{
    const clean=String(place||'').trim(), key=normalizeText(clean);
    if(clean&&!seen.has(key)){ seen.add(key); list.push(clean); }
  });
  return list.length?list:defaults;
}
function dutyPlaceKey(place){
  return normalizeText(place).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ç/g,'c').replace(/ı/g,'i');
}
function dutyPlaceRank(place){
  const key=dutyPlaceKey(place), list=dutyPlaceList().map(p=>dutyPlaceKey(p)), index=list.indexOf(key);
  return index>=0?index:list.length;
}
function sortByDutyPlace(a,b){
  return dutyPlaceRank(a.dutyPlace)-dutyPlaceRank(b.dutyPlace) || teacherName(a).localeCompare(teacherName(b),'tr');
}
function todayName(){ const d=new Date().getDay(), days=schoolDays(); return d>=1&&d<=5 ? (days[d-1]||DAY_NAMES[d-1]||'') : ''; }
function lessonTimeByHour(hour){ return (DB.settings?.lessonTimes||LESSON_TIMES).find(t=>Number(t.hour)===Number(hour)) || LESSON_TIMES.find(t=>Number(t.hour)===Number(hour)); }
function scheduleTimeLabel(item){ const t=lessonTimeByHour(item.hour); return t?`${item.hour}. Ders (${t.start}-${t.end})`:`${item.hour}. Ders`; }
function lessonHourLabel(hour){ return `${Number(hour)}. Ders`; }
function lessonTimeRange(hour){ const t=lessonTimeByHour(hour); return t&&t.start&&t.end ? `${t.start}-${t.end}` : ''; }
function lessonHourCell(hour,showTime=false){ const range=lessonTimeRange(hour); return `<span class="lesson-hour-label">${escapeHtml(lessonHourLabel(hour))}</span>${showTime&&range?`<small class="lesson-time-sub">${escapeHtml(range)}</small>`:''}`; }
function lessonBoardHeader(hour){ return `<span class="lesson-board-hour">(${escapeHtml(hour)})</span>`; }
function displaySubjectName(subject){ return normalizeSubjectName(subject); }
function scheduleNoteText(item){
  const note=String(item?.note||'').trim();
  const key=plainKey(note);
  return ['resim sinifi','muzik sinifi'].includes(key) || /^grup [xy]$/.test(key) ? '' : note;
}
function timeToMinutes(value){ const [h,m]=String(value||'0:0').split(':').map(Number); return h*60+m; }
function currentLessonSlot(date=new Date()){
  const today=todayName();
  if(!today) return null;
  const now=date.getHours()*60+date.getMinutes();
  const slot=(DB.settings?.lessonTimes||LESSON_TIMES).find(t=>now>=timeToMinutes(t.start)&&now<=timeToMinutes(t.end));
  return slot ? {...slot, day: today} : null;
}
function activeLessonsNow(date=new Date()){
  const slot=currentLessonSlot(date);
  if(!slot) return [];
  return DB.schedules.filter(s=>s.day===slot.day&&Number(s.hour)===Number(slot.hour));
}
function mapHeaderKey(h){ return normalizeText(h).replace(/\./g,'').replace(/ı/g,'i').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ö/g,'o').replace(/ç/g,'c'); }
function teacherFromRow(row){
  const lookup={}; Object.keys(row||{}).forEach(k=>lookup[mapHeaderKey(k)]=row[k]);
  const get=(...ks)=>{ for(const k of ks){ const v=lookup[mapHeaderKey(k)]; if(v!==undefined&&v!==null&&String(v).trim()!=='') return String(v).trim(); } return ''; };
  const rec={ id:uid('t'), firstName:get('ADI','Adı','Ad'), lastName:get('SOYADI','Soyadı','Soyad'), branch:get('BRANŞI','Branşı','Branş'), classAdvisor:cleanClassName(get('SINIFI','Sınıfı','Sınıf')), club:get('KULÜP','Kulüp'), project:get('PROJE','Proje'), freeDay:get('BOŞ GÜN','Boş Gün'), dutyDay:get('NÖBET GÜNÜ','Nöbet Günü'), dutyPlace:get('NÖBET YERLERİ','Nöbet Yerleri','NÖBET YERİ','Nöbet Yeri'), scheduleNote:get('DERS PROGRAMI','Ders Programı') };
  return rec;
}
function rowLookup(row){
  const lookup={};
  Object.keys(row||{}).forEach(k=>lookup[mapHeaderKey(k)]=row[k]);
  return (...keys)=>{
    for(const key of keys){
      const value=lookup[mapHeaderKey(key)];
      if(value!==undefined&&value!==null&&String(value).trim()!=='') return String(value).trim();
    }
    return '';
  };
}
async function login(){
  const email=getEl('loginEmail').value.trim(), pass=getEl('loginPass').value, err=getEl('loginError');
  if(!initFirebase()){ err.textContent='Firebase bağlantısı hazır değil.'; err.classList.remove('d-none'); return; }
  try{
    await FIREBASE_AUTH.signInWithEmailAndPassword(email,pass);
    err.classList.add('d-none');
  }catch(e){
    err.textContent='Kullanıcı adı veya şifre hatalı.';
    err.classList.remove('d-none');
  }
}
async function logout(){
  clearSession();
  clearTimeout(REMOTE_SAVE_TIMER);
  clearTimeout(REMOTE_RETRY_TIMER);
  REMOTE_SAVE_PENDING=false;
  APP_STARTED=false;
  REMOTE_READY=false;
  CURRENT_USER=null;
  CURRENT_ROLE='guest';
  applyAuthUiState();
  showSyncState('');
  if(initFirebase()) await FIREBASE_AUTH.signOut().catch(()=>{});
  DB=makeEmptyDB();
  try{ localStorage.removeItem(STORAGE_KEY); }catch(e){}
  getEl('mainApp').style.display='none';
  getEl('loginScreen').style.display='flex';
}
function togglePassword(){
  const i=getEl('loginPass'), icon=getEl('togglePassIcon');
  if(!i||!icon) return;
  i.type=i.type==='password'?'text':'password';
  icon.className=i.type==='password'?'fas fa-eye':'fas fa-eye-slash';
}
function resetScrollTop(){
  try{ if('scrollRestoration' in history) history.scrollRestoration='manual'; }catch(e){}
  window.scrollTo(0,0);
}
function startApp(){
  endAuthPending();
  getEl('loginScreen').style.display='none';
  getEl('mainApp').style.display='block';
  const b=getEl('versionBadge'); if(b)b.textContent=window.OBS_APP_VERSION||'dev';
  applyAuthUiState();
  hydrateStaticSelects();
  renderDashboard();
  sTab((location.hash||'#dashboard').slice(1));
  // Adres çubuğundaki #bölüm, tarayıcıyı sayfanın o noktasına kaydırır; başlık üst çubuğun altında kalmasın
  if(!startApp._scrolled){
    startApp._scrolled=true;
    resetScrollTop();
    window.addEventListener('load',resetScrollTop,{once:true});
    if(window.requestAnimationFrame) requestAnimationFrame(resetScrollTop);
  }
  APP_STARTED=true;
}
function refreshRoleInBackground(user){
  user.getIdTokenResult(true).then(tokenResult=>{
    const role=tokenResult.claims.admin===true?'admin':'user';
    writeAuthHint(role);
    if(role!==CURRENT_ROLE){
      CURRENT_ROLE=role;
      applyAuthUiState();
      if(APP_STARTED) renderAll();
    }
  }).catch(()=>{});
}
async function handleAuthUser(user){
  if(!user){
    clearSession();
    APP_STARTED=false;
    REMOTE_READY=false;
    CURRENT_USER=null;
    CURRENT_ROLE='guest';
    applyAuthUiState();
    getEl('mainApp').style.display='none';
    getEl('loginScreen').style.display='flex';
    endAuthPending();
    return;
  }
  CURRENT_USER=user;
  // Önbellekteki belirteçle hızlıca rolü belirle (ağ gerektirmez); güncel yetki arka planda tazelenir
  try {
    const tokenResult = await user.getIdTokenResult();
    CURRENT_ROLE = tokenResult.claims.admin === true ? 'admin' : 'user';
  } catch (e) {
    CURRENT_ROLE = readAuthHint() || 'user';
  }
  applyAuthUiState();
  writeSession();
  writeAuthHint(CURRENT_ROLE);
  refreshRoleInBackground(user);
  const hasLocalData=Array.isArray(DB.teachers)&&DB.teachers.length>0;
  if(!APP_STARTED&&hasLocalData) startApp();
  showSyncState('Bulut bağlanıyor','');
  try{
    await hydrateRemoteDB();
    if(!APP_STARTED) startApp();
    else renderAll();
  }catch(e){
    if(!APP_STARTED) startApp();
    showSyncState('Yerel kopya','warning');
  }
}
document.addEventListener('DOMContentLoaded',()=>{
  hydrateStaticSelects();
  // Bu cihazda daha önce giriş yapılmışsa yerel kopyadan hemen aç; oturum ve bulut verisi arkadan doğrulanır
  const authHint=readAuthHint();
  if(authHint&&Array.isArray(DB.teachers)&&DB.teachers.length){
    CURRENT_ROLE=authHint;
    startApp();
  }
  // Firebase yanıt vermezse açılış ekranı sonsuza dek kalmasın
  setTimeout(()=>{ if(!APP_STARTED) endAuthPending(); },10000);
  if(initFirebase()) FIREBASE_AUTH.onAuthStateChanged(handleAuthUser);
  else if(canUseLocalAuthFallback()&&readSession()) startApp();
  else if(!canUseLocalAuthFallback()) showLoginSystemMessage('Firebase bağlantısı kurulamadı. Lütfen internet bağlantısını ve Firebase ayarlarını kontrol edin.');
  if('serviceWorker' in navigator&&location.protocol!=='file:') navigator.serviceWorker.register('/ogretmen/sw.js?v='+(window.OBS_APP_VERSION||'dev'),{scope:'/ogretmen/',updateViaCache:'none'}).catch(()=>{});
});
