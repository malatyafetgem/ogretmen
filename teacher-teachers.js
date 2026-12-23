let selectedTeacherId='';

function teacherLink(t,label=''){
  if(!t) return '<span class="text-muted">—</span>';
  return `<a href="#teachers" class="teacher-name-link" onclick="event.stopPropagation(); return goTeacherProfile('${escapeInlineJsString(t.id)}')">${escapeHtml(label||teacherName(t))}</a>`;
}

/* ── Ana sayfa: gün / ders saati gezinmesi ───────────────────
   dashNav.day  = '' ise gerçek bugün; dolu ise seçilen gün
   dashNav.hour = 0  ise gerçek (şu anki) ders saati; dolu ise seçilen saat
   Üç panel (Bugün · Şu anda dersi olanlar · Müsait öğretmenler) ve üstteki özet kutuları aynı seçimi kullanır.
   Gezinme yalnızca dersi olan günler ve saatler arasında yapılır; dersi olmayan gün/saatler atlanır. */
let dashNav={day:'',hour:0};

function dashLessonDays(){ return schoolDays().filter(d=>DB.schedules.some(s=>s.day===d)); }
function dashLessonHours(day){ return schoolHours().map(Number).filter(h=>DB.schedules.some(s=>s.day===day&&Number(s.hour)===h)); }
function dashTimeline(){ const out=[]; dashLessonDays().forEach(d=>dashLessonHours(d).forEach(h=>out.push({day:d,hour:h}))); return out; }
function dashTodayIndex(){ const wd=new Date().getDay(); return wd>=1&&wd<=5?wd-1:(wd===6?99:-1); }

function dashEffective(){
  const live=todayName(), liveSlot=currentLessonSlot();
  const day=dashNav.day||live;
  const isLiveDay=!dashNav.day;
  let hour=0, isLiveHour=!dashNav.hour;
  if(dashNav.hour) hour=Number(dashNav.hour);
  else if(isLiveDay&&liveSlot) hour=Number(liveSlot.hour);
  else if(!isLiveDay) hour=dashLessonHours(day)[0]||0;
  // Seçilen gün o saati içermiyorsa o günün ilk dersine geç
  if(dashNav.hour&&day&&!dashLessonHours(day).includes(hour)&&dashLessonHours(day).length) hour=dashLessonHours(day)[0];
  return {day,hour,isLiveDay,isLiveHour,live:isLiveDay&&isLiveHour,inLesson:!!hour};
}

function dashDayStep(dir){
  const days=dashLessonDays();
  if(!days.length){ showToast('Ders programı kaydı olmadığı için gezinilemiyor.','info'); return; }
  const eff=dashEffective();
  let i=days.indexOf(eff.day), day;
  if(i>=0) day=days[(i+dir+days.length)%days.length];
  else {
    const ti=dashTodayIndex();
    day=dir>0?(days.find(d=>dayOrder(d)>ti)||days[0]):([...days].reverse().find(d=>dayOrder(d)<ti)||days[days.length-1]);
  }
  dashNav.day=day===todayName()?'':day;
  renderDashboard();
}
function dashDayNow(){ dashNav.day=''; renderDashboard(); }

function dashHourStep(dir){
  const tl=dashTimeline();
  if(!tl.length){ showToast('Ders programı kaydı olmadığı için gezinilemiyor.','info'); return; }
  const eff=dashEffective();
  const idx=tl.findIndex(x=>x.day===eff.day&&x.hour===eff.hour);
  let target;
  if(idx>=0) target=tl[(idx+dir+tl.length)%tl.length];
  else {
    // Şu an ders saati dışındayız: zamana göre en yakın sonraki/önceki ders saatine geç
    const now=new Date(), mins=now.getHours()*60+now.getMinutes(), ti=dashTodayIndex();
    const startOf=h=>{ const t=lessonTimeByHour(h); return t?timeToMinutes(t.start):0; };
    const endOf=h=>{ const t=lessonTimeByHour(h); return t?timeToMinutes(t.end):0; };
    target=dir>0
      ?(tl.find(x=>{ const di=dayOrder(x.day); return di>ti||(di===ti&&startOf(x.hour)>mins); })||tl[0])
      :([...tl].reverse().find(x=>{ const di=dayOrder(x.day); return di<ti||(di===ti&&endOf(x.hour)<mins); })||tl[tl.length-1]);
  }
  dashNav.day=target.day===todayName()?'':target.day;
  dashNav.hour=target.hour;
  renderDashboard();
}
function dashHourNow(){ dashNav={day:'',hour:0}; renderDashboard(); }

function dashNavButtons(stepFn,nowFn,nowLabel,isNow,labels){
  return `<div class="dash-nav" role="group"><button type="button" class="dash-nav-btn" onclick="${stepFn}(-1)" title="${labels[0]}" aria-label="${labels[0]}"><i class="fas fa-chevron-left"></i></button><button type="button" class="dash-nav-btn dash-nav-now${isNow?' is-active':''}" onclick="${nowFn}()">${nowLabel}</button><button type="button" class="dash-nav-btn" onclick="${stepFn}(1)" title="${labels[1]}" aria-label="${labels[1]}"><i class="fas fa-chevron-right"></i></button></div>`;
}

function renderDashboard(){
  const teachers=sortedTeachers();
  const eff=dashEffective();
  const day=eff.day, hour=eff.hour, live=eff.live;
  const slotLabel=hour?`${hour}. Ders`:'Ders saati dışında';
  const duty=day?teachers.filter(t=>t.dutyDay===day).length:0;
  const active=hour&&day?DB.schedules.filter(s=>s.day===day&&Number(s.hour)===hour).slice().sort((a,b)=>classCompare(a,b)||teacherCompare(teacherById(a.teacherId),teacherById(b.teacherId))):[];
  // Canlı görünümde, ders günü bittikten sonra günlük paneller kapanır; seçilen günlerde her zaman açıktır
  const dailyPanelsOpen=eff.isLiveDay?isDashboardSchoolDayOpen():!!day;
  const schedulableFree=day?teachers.filter(t=>isSchedulableTeacher(t)&&isTeacherFreeAllDay(t.id,day)).length:0;
  const prefix=live?'':'';
  getEl('dashboardCards').innerHTML=[
    dashboardCard('Öğretmen',DB.teachers.length,'fas fa-user-tie','primary',`${branchList().length} branş`),
    dashboardCard(eff.isLiveHour&&eff.isLiveDay?'Şu Anda Dersi Olan':'Dersi Olan',active.length,'fas fa-chalkboard-user','primary',hour?`${eff.isLiveDay&&eff.isLiveHour?'':day+' · '}${slotLabel}`:slotLabel),
    dashboardCard(eff.isLiveDay?'Bugün Nöbetçi':'Nöbetçi',duty,'fas fa-clipboard-check','warning',day||'Hafta sonu'),
    dashboardCard(eff.isLiveDay?'Bugün Boş Günü':'Boş Günü',schedulableFree,'fas fa-calendar-minus','primary',day||'Hafta sonu')
  ].join('');

  // Başlıklar: [ikon + başlık] [rozetler]   [‹ Bugün ›] — iki panel aynı düzende
  const chip=(html,cls='')=>`<span class="dash-chip${cls?' '+cls:''}">${html}</span>`;
  const timeObj=hour?lessonTimeByHour(hour):null;
  const timeText=timeObj?.start&&timeObj?.end?`${timeObj.start} – ${timeObj.end}`:'';
  const dayTitle=eff.isLiveDay?'Bugün':escapeHtml(day);
  const dayChips=eff.isLiveDay?(day?chip(escapeHtml(day)):chip('Ders günü değil','dash-chip-muted')):'';
  getEl('dashTodayHeader').innerHTML=`<h3 class="card-title dash-title"><span class="dash-title-main"><i class="fas fa-calendar-day"></i><span>${dayTitle}</span></span><span class="dash-chips">${dayChips}</span></h3>${dashNavButtons('dashDayStep','dashDayNow','Bugün',eff.isLiveDay,['Önceki ders günü','Sonraki ders günü'])}`;
  const hourTitle=hour?`${hour}. Ders`:'Şu anda';
  const hourChips=hour?[timeText?chip(`<i class="far fa-clock"></i>${escapeHtml(timeText)}`):'',(eff.isLiveDay&&eff.isLiveHour)?chip('<span class="dash-live-dot"></span>Şimdi','dash-chip-live'):''].join(''):chip('Ders saati dışında','dash-chip-muted');
  getEl('dashQuickHeader').innerHTML=`<h3 class="card-title dash-title"><span class="dash-title-main"><i class="fas fa-chalkboard-user"></i><span>${hourTitle}</span></span><span class="dash-chips">${hourChips}</span></h3>${dashNavButtons('dashHourStep','dashHourNow','Şimdi',eff.isLiveDay&&eff.isLiveHour,['Önceki ders saati','Sonraki ders saati'])}`;
  getEl('dashFreeHeader').innerHTML=`<h3 class="card-title dash-title"><span class="dash-title-main"><i class="fas fa-calendar-minus"></i><span>Müsait Öğretmenler</span></span><span class="dash-chips">${day?chip(escapeHtml(day)):''}${hour?chip(`${hour}. Ders`):''}</span></h3>`;

  const rows=day?DB.teachers.filter(t=>t.dutyDay===day).sort(sortByDutyPlace).map(t=>`<tr><td>${teacherLink(t)}</td><td>${escapeHtml(t.branch)}</td><td>${escapeHtml(t.dutyPlace||'—')}</td></tr>`).join(''):'';
  getEl('todayPanel').innerHTML=!day
    ? dashboardOutOfLessonState('Bugün ders günü değil. İleri düğmesiyle sonraki ders gününe geçebilirsiniz.')
    : dailyPanelsOpen
      ? (rows?`<div class="table-responsive"><table class="table table-sm mb-0"><thead><tr><th>Öğretmen</th><th>Branş</th><th>Nöbet Yeri</th></tr></thead><tbody>${rows}</tbody></table></div>`:emptyState(eff.isLiveDay?'Bugün için nöbet kaydı yok.':`${day} günü için nöbet kaydı yok.`))
      : dashboardOutOfLessonState('Ders saati dışında. Bugünün nöbet bilgisi ders günü içinde gösterilir.');
  const activeRows=active.map(s=>{ const t=teacherById(s.teacherId); return `<tr><td>${teacherLink(t)}</td><td>${escapeHtml(s.className)}</td><td>${escapeHtml(displaySubjectName(s.subject))}</td></tr>`; }).join('');
  const freeRows=day?teachers.filter(t=>isSchedulableTeacher(t)&&isTeacherFreeAllDay(t.id,day)&&teacherLessons(t.id).length>0).map(t=>`<span class="soft-chip">${teacherLink(t)}</span>`).join(''):'';
  const currentFreeRows=day&&hour?teachers.filter(t=>isSchedulableTeacher(t)&&teacherLessons(t.id).some(s=>s.day===day)&&isTeacherFreeAt(t.id,day,hour)).map(t=>`<span class="soft-chip">${teacherLink(t)}</span>`).join(''):'';
  getEl('quickQueryPanel').innerHTML=`<div class="quick-section">${activeRows?`<div class="table-responsive"><table class="table table-sm mb-0"><thead><tr><th>Öğretmen</th><th>Sınıf</th><th>Ders</th></tr></thead><tbody>${activeRows}</tbody></table></div>`:emptyState(hour?'Bu ders saatinde kayıt yok.':'Şu an ders saati dışında. İleri düğmesiyle sonraki ders saatine geçebilirsiniz.')}</div>`;
  getEl('freeDayPanel').innerHTML=(day&&dailyPanelsOpen)
    ? `${hour?`<div class="quick-section"><strong>${eff.live?'Şu an müsait olanlar':'Bu saatte müsait olanlar'} (${hour}. Ders)</strong><p class="text-muted small mb-1">Bu saatte boş, ama o gün dersi olan öğretmenler</p><div class="chip-wrap">${currentFreeRows||'<span class="text-muted">Kayıt yok.</span>'}</div></div>`:''}<div class="quick-section${hour?' mt-3':''}"><strong>${escapeHtml(day)}</strong> boş günü olanlar<div class="chip-wrap">${freeRows||'<span class="text-muted">Kayıt yok.</span>'}</div></div>`
    : dashboardOutOfLessonState(day?'Ders saati dışında. Müsaitlik ve boş gün bilgileri ders günü içinde gösterilir.':'Bugün ders günü değil. İleri düğmesiyle sonraki ders gününe geçebilirsiniz.');
  renderDashboardSearch();
}

function isDashboardSchoolDayOpen(date=new Date()){
  if(!todayName()) return false;
  const times=(DB.settings?.lessonTimes||LESSON_TIMES).filter(t=>t.end);
  if(!times.length) return true;
  const lastEnd=Math.max(...times.map(t=>timeToMinutes(t.end)).filter(Number.isFinite));
  if(!Number.isFinite(lastEnd)) return true;
  const now=date.getHours()*60+date.getMinutes();
  return now<=lastEnd;
}

function dashboardOutOfLessonState(text){
  return `<div class="empty-state dashboard-time-state"><i class="fas fa-clock"></i><span>${escapeHtml(text)}</span></div>`;
}

function renderDashboardSearch(){
  const input=getEl('dashboardSearch'), target=getEl('dashboardSearchResults');
  if(!input||!target) return;
  const q=normalizeText(input.value||'');
  if(!q){ target.innerHTML=''; return; }
  const teacherRows=sortedTeachers().filter(t=>normalizeText(`${teacherName(t)} ${t.branch}`).includes(q)).slice(0,8);
  const classRows=sortedClassList(DB.settings.classes||CLASS_LIST).filter(cls=>normalizeText(cls).includes(q)).slice(0,8);
  const items=[
    ...teacherRows.map(t=>`<button class="search-result-item" onclick="goTeacherProfile('${escapeInlineJsString(t.id)}')"><i class="fas fa-user-tie"></i><span><strong>${escapeHtml(teacherName(t))}</strong><small>${escapeHtml(t.branch||'')}</small></span><span class="search-result-select">Seç</span></button>`),
    ...classRows.map(cls=>`<button class="search-result-item" onclick="goClassProfile('${escapeInlineJsString(cls)}')"><i class="fas fa-users"></i><span><strong>${escapeHtml(cls)}</strong><small>Sınıf profiline git</small></span><span class="search-result-select">Seç</span></button>`)
  ];
  target.innerHTML=items.length?`<div class="search-result-list">${items.join('')}</div>`:emptyState('Aramaya uygun öğretmen veya sınıf bulunamadı.');
}
function clearDashboardSearch(){
  const input=getEl('dashboardSearch'); if(input) input.value='';
  const results=getEl('dashboardSearchResults'); if(results) results.innerHTML='';
  renderDashboardSearch();
}
function filteredTeachers(){ const q=normalizeText(getEl('teacherSearch')?.value||''); return sortedTeachers().filter(t=>!q||normalizeText(`${teacherName(t)} ${t.branch}`).includes(q)); }
function renderTeacherSearch(){
  const input=getEl('teacherSearch'), target=getEl('teacherSearchResults');
  if(!input||!target) return;
  const q=normalizeText(input.value||'');
  if(!q){ target.innerHTML=''; return; }
  const teacherRows=sortedTeachers().filter(t=>normalizeText(`${teacherName(t)} ${t.branch}`).includes(q)).slice(0,8);
  const items=teacherRows.map(t=>`<button class="search-result-item" onclick="selectTeacherFromSearch('${escapeInlineJsString(t.id)}')"><i class="fas fa-user-tie"></i><span><strong>${escapeHtml(teacherName(t))}</strong><small>${escapeHtml(t.branch||'')}</small></span><span class="search-result-select">Seç</span></button>`);
  target.innerHTML=items.length?`<div class="search-result-list">${items.join('')}</div>`:emptyState('Aramaya uygun öğretmen bulunamadı.');
}
function selectTeacherFromSearch(id){
  const t=teacherById(id); if(!t) return;
  selectedTeacherId=id;
  // Arama kutusunu temizle, sonuçları kapat
  const input=getEl('teacherSearch'); if(input) input.value='';
  const results=getEl('teacherSearchResults'); if(results) results.innerHTML='';
  // Badge güncelle
  updateTeacherBadge(t);
  // Profil butonlarını göster
  showProfileButtons(true);
  // Profil render
  showTeacherProfile(id);
}
function updateTeacherBadge(t){
  const badge=getEl('teacherSelectedBadge'); if(!badge) return;
  if(!t){ badge.style.display='none'; badge.innerHTML=''; return; }
  badge.style.display='';
  badge.innerHTML=`<i class="fas fa-user-tie"></i><div class="teacher-preview-info"><strong>${escapeHtml(teacherName(t))}</strong><span>${escapeHtml(t.branch||'Branş yok')}</span></div>`;
}
function showProfileButtons(visible){
  const editBtn=getEl('teacherEditBtn'), printBtn=getEl('teacherPrintBtn'), deleteBtn=getEl('teacherDeleteBtn');
  const row=document.querySelector('.teacher-action-row');
  if(editBtn) editBtn.style.display=visible?'':'none';
  if(printBtn) printBtn.style.display=visible?'':'none';
  if(deleteBtn) deleteBtn.style.display=visible?'':'none';
  if(row) row.classList.toggle('teacher-action-row--single',!visible);
}
function renderTeachers(){
  const rows=filteredTeachers(), table=getEl('teacherTable'), profile=getEl('teacherProfile');
  // Tablo sadece details açıksa render edilir
  const details=document.querySelector('.teacher-list-details');
  if(table && details?.open) table.innerHTML=teacherTableHtml(rows,{actions:true});
  if(selectedTeacherId && rows.some(t=>t.id===selectedTeacherId)){
    showTeacherProfile(selectedTeacherId);
  } else if(!selectedTeacherId){
    if(profile) profile.innerHTML='';
    updateTeacherBadge(null);
    showProfileButtons(false);
  }
}
function teacherTableHtml(rows,{actions=false}={}){
  if(!rows.length) return `<tbody><tr><td>${emptyState('Kayıt bulunamadı.')}</td></tr></tbody>`;
  return `<thead><tr><th>#</th><th>Ad Soyad</th><th>Branş</th><th>Sınıf</th><th>Nöbet</th><th>Ders</th><th>Görev</th>${actions?'<th class="no-print">İşlem</th>':''}</tr></thead><tbody>${rows.map((t,i)=>{
    const lessons=teacherLessons(t.id), tasks=teacherTasks(t.id), selected=t.id===selectedTeacherId?' selected-row':'';
    return `<tr class="teacher-row${selected}" data-teacher-id="${escapeHtml(t.id)}" onclick="goTeacherProfile(this.dataset.teacherId)"><td>${i+1}</td><td><strong>${teacherLink(t)}</strong></td><td>${escapeHtml(t.branch)}</td><td>${escapeHtml(t.classAdvisor||'—')}</td><td>${escapeHtml([t.dutyDay,t.dutyPlace].filter(Boolean).join(' / ')||'—')}</td><td>${uniqueScheduleHourCount(lessons,'teacher')}</td><td>${tasks.length}</td>${actions?`<td class="no-print table-actions"><button class="btn btn-sm btn-outline-primary" onclick="event.stopPropagation();openTeacherModal(this.closest('tr').dataset.teacherId)"><i class="fas fa-pen"></i></button><button class="btn btn-sm btn-outline-danger" onclick="event.stopPropagation();deleteTeacher(this.closest('tr').dataset.teacherId)"><i class="fas fa-trash"></i></button></td>`:''}</tr>`;
  }).join('')}</tbody>`;
}
function renderTeacherReport(){
  const target=getEl('reportTeacherListContent');
  if(!target) return;
  const rows=sortedTeachers();
  target.innerHTML=`<div class="card obs-panel"><div class="card-header d-flex align-items-center justify-content-between"><h3 class="card-title"><i class="fas fa-user-tie me-2"></i>Öğretmen Listesi</h3><span class="small text-muted">${rows.length} öğretmen</span></div><div class="card-body p-0"><div class="table-responsive"><table class="table table-hover align-middle mb-0">${teacherTableHtml(rows,{actions:false})}</table></div></div></div>`;
}
function goTeacherProfile(id){
  const t=teacherById(id); if(!t)return false;
  selectedTeacherId=id;
  // Her yerden gelinebilir — dashboard ve öğretmen aramasını temizle
  ['dashboardSearch','teacherSearch'].forEach(sid=>{ const el=getEl(sid); if(el) el.value=''; });
  ['dashboardSearchResults','teacherSearchResults'].forEach(sid=>{ const el=getEl(sid); if(el) el.innerHTML=''; });
  const select=getEl('teacherProfileSelect'); if(select) select.value=id;
  updateTeacherBadge(t);
  showProfileButtons(true);
  sTab('teachers');
  showTeacherProfile(id);
  return false;
}
function showTeacherProfile(id){
  const t=teacherById(id); if(!t)return;
  selectedTeacherId=id;
  const select=getEl('teacherProfileSelect'); if(select && [...select.options].some(o=>o.value===id)) select.value=id;
  document.querySelectorAll('#teacherTable tr').forEach(row=>row.classList.remove('selected-row'));
  document.querySelectorAll('#teacherTable tbody tr').forEach(row=>{ if(row.dataset.teacherId===id) row.classList.add('selected-row'); });
  const lessons=teacherLessons(id), tasks=teacherTasks(id), free=teacherFreeInfo(id);
  const lessonHourCount=uniqueScheduleHourCount(lessons,'teacher');
  // Badge ve butonları güncelle
  updateTeacherBadge(t);
  showProfileButtons(true);
  // Bugün ders günüyse o günden, değilse haftalık başlat
  const _today=todayName();
  currentProgramMode=_today?'day':'weekly';
  getEl('teacherProfile').innerHTML=`<div class="card obs-panel profile-card"><div class="card-body profile-disclosures">
    ${disclosureSection({key:`teacher-${id}-program`,title:'Ders Programı',icon:'fas fa-calendar-days',meta:'Öğretmen programı',content:buildTeacherProgramContent(id, _today),open:false})}
    ${disclosureSection({key:`teacher-${id}-load`,title:'Ders Yükü',icon:'fas fa-book-open',meta:`${lessonHourCount} saat / hafta`,content:buildTeacherLessonLoad(t, lessons)})}
    ${disclosureSection({key:`teacher-${id}-free`,title:'Boş Saatler',icon:'fas fa-calendar-minus',meta:`${free.freeSlots.length} boş ders`,content:buildTeacherFreeSlots(free)})}
    ${disclosureSection({key:`teacher-${id}-personal`,title:'Kişisel Bilgiler',icon:'fas fa-user',meta:'Öğretmen kartı',content:buildTeacherPersonalInfo(t, lessons, tasks, free),open:false})}
    ${disclosureSection({key:`teacher-${id}-tasks`,title:'Görevler',icon:'fas fa-list-check',meta:`${tasks.length} görev`,content:buildTeacherProfileTasks(t, tasks)})}
  </div></div>`;
}

function buildTeacherProgramContent(id, initialDay=''){
  const days=schoolDays();
  // Bugün ders günüyse o gün aktif, değilse haftalık
  const useDay=initialDay&&days.includes(initialDay);
  const dayBtns=days.map(d=>`<button class="prog-mode-btn${useDay&&d===initialDay?' prog-mode-active':''}" data-mode="${escapeHtml(d)}" onclick="selectDayFromProgram('${escapeInlineJsString(d)}')">${escapeHtml(d)}</button>`).join('');
  const weeklyActive=!useDay?' prog-mode-active':'';
  const btns=`<div class="program-mode-btns" id="programModeBtns">${dayBtns}<button class="prog-mode-btn${weeklyActive}" data-mode="weekly" onclick="setProgramMode('weekly')">Haftalık</button></div>`;
  const t=teacherById(id);
  let initialContent='';
  if(t){
    const lessons=teacherLessons(id);
    if(useDay){
      initialContent=`<div class="program-section-content">${buildTeacherDailySchedule(t,lessons,initialDay)}</div>`;
    } else {
      initialContent=`<div class="program-section-content">${buildTeacherProfileSchedule(t,lessons)}</div>`;
    }
  }
  return `<div class="program-filter-inline">${btns}</div><div id="teacherProgramSection" class="teacher-program-section">${initialContent}</div>`;
}

function setProgramMode(mode, day='', render=true){
  currentProgramMode=mode;
  // Buton vurgularını güncelle
  document.querySelectorAll('.prog-mode-btn').forEach(btn=>{
    const isDay=mode==='day';
    const matches=(!isDay && btn.dataset.mode===mode) || (isDay && btn.dataset.mode===day);
    btn.classList.toggle('prog-mode-active', btn.dataset.mode===mode||(mode==='day'&&btn.dataset.mode===day));
  });
  // Gün butonlarını güncelle (haftalık değilse gün seçimi göster)
  const daySelect=getEl('teacherProfileDay');
  if(daySelect){ daySelect.style.display=(mode===''||mode==='weekly')?'none':''; }
  if(!render) return;
  const t=teacherById(selectedTeacherId); if(!t) return;
  const lessons=teacherLessons(selectedTeacherId);
  const section=getEl('teacherProgramSection'); if(!section) return;
  if(!mode){ section.innerHTML=''; return; }
  if(mode==='weekly'){
    section.innerHTML=`<div class="program-section-content">${buildTeacherProfileSchedule(t,lessons)}</div>`;
  } else if(mode==='day'){
    const selectedDay=day||getEl('teacherProfileDay')?.value||schoolDays()[0];
    section.innerHTML=`<div class="program-section-content">${buildTeacherDailySchedule(t,lessons,selectedDay)}</div>`;
  }
}

function selectDayFromProgram(day){
  const daySelect=getEl('teacherProfileDay');
  if(daySelect) daySelect.value=day;
  // Gün butonunu aktif et
  document.querySelectorAll('.prog-mode-btn').forEach(btn=>btn.classList.toggle('prog-mode-active', btn.dataset.mode===day));
  currentProgramMode='day';
  const t=teacherById(selectedTeacherId); if(!t) return;
  const lessons=teacherLessons(selectedTeacherId);
  const section=getEl('teacherProgramSection'); if(!section) return;
  section.innerHTML=`<div class="program-section-content">${buildTeacherDailySchedule(t,lessons,day)}</div>`;
}
function clearTeacherSearch(){
  const input=getEl('teacherSearch'); if(input) input.value='';
  const results=getEl('teacherSearchResults'); if(results) results.innerHTML='';
  selectedTeacherId='';
  currentProgramMode='';
  updateTeacherBadge(null);
  showProfileButtons(false);
  const profile=getEl('teacherProfile'); if(profile) profile.innerHTML='';
  const table=getEl('teacherTable'); if(table) table.innerHTML=teacherTableHtml(filteredTeachers(),{actions:true});
}
function openTeacherModal(id=''){
  if(typeof isAdminUser==='function' && !isAdminUser()){
    showToast('Öğretmen ekleme/düzenleme için admin yetkisi gerekir.','warning');
    return;
  }
  const t=id?teacherById(id):null, nameParts=t?teacherNameParts(t):null;
  getEl('teacherModalTitle').textContent=t?'Öğretmen Düzenle':'Öğretmen Ekle';
  getEl('teacherId').value=t?.id||'';
  ['FirstName','LastName','Branch','ClassAdvisor','Club','Project','DutyPlace','ScheduleNote'].forEach(k=>{
    const map={FirstName:'firstName',LastName:'lastName',Branch:'branch',ClassAdvisor:'classAdvisor',Club:'club',Project:'project',DutyPlace:'dutyPlace',ScheduleNote:'scheduleNote'};
    getEl('t'+k).value=t?.[map[k]]||'';
  });
  getEl('tRole').value=t?resolveTeacherRole(t):'Öğretmen';
  if(nameParts){ getEl('tFirstName').value=nameParts.first; getEl('tLastName').value=nameParts.last; }
  getEl('tFreeDay').value=t?.freeDay||'';
  getEl('tDutyDay').value=t?.dutyDay||'';
  // Verdiği Dersler: kayıtlı subjects varsa onlar, yoksa ders programındaki dersler, o da yoksa branş
  const scheduleSubjects=t?.id ? [...new Set(teacherLessons(t.id).map(s=>displaySubjectName(s.subject)))] : [];
  const subjects=t?.subjects?.length ? [...t.subjects] : (scheduleSubjects.length ? scheduleSubjects : (t?.branch ? [t.branch] : []));
  renderTeacherSubjectsList(subjects,t?.id||'');
  renderTeacherModalTasks(t);
  bootstrap.Modal.getOrCreateInstance(getEl('teacherModal')).show();
}

// Öğretmen düzenleme ekranında görev özeti + görev ekleme kısayolu
function renderTeacherModalTasks(t){
  const box=getEl('tTasksBox');
  if(!box) return;
  if(!t){ box.innerHTML='<div class="text-muted small">Öğretmeni kaydettikten sonra buradan veya öğretmen sayfasındaki Görevler bölümünden görev ekleyebilirsiniz.</div>'; return; }
  const rows=teacherTaskRows(t.id);
  const chips=rows.map(r=>`<span class="soft-chip" title="${escapeHtml(r.kind)}">${escapeHtml(r.title)}${r.role?` · ${escapeHtml(r.role)}`:''}</span>`).join('');
  box.innerHTML=`<div class="chip-wrap mb-2">${chips||'<span class="text-muted small">Görev kaydı yok.</span>'}</div><button type="button" class="btn btn-sm btn-outline-primary" onclick="addTaskFromTeacherModal('${escapeInlineJsString(t.id)}')"><i class="fas fa-plus me-1"></i>Görev Ekle</button><span class="text-muted small ms-2">Düzenlemek/silmek için öğretmen sayfasındaki Görevler bölümü.</span>`;
}

// Verdiği Dersler: programdaki dersler otomatik gelir ve kilitlidir (programdan çıkarılmadan kaldırılamaz);
// diğer dersler (sistemdeki tüm dersler + katalog) seçilebilir
function renderTeacherSubjectsList(subjects,teacherId=''){
  const list=getEl('tSubjectsList'); if(!list) return;
  const scheduled=new Map();
  (teacherId?teacherLessons(teacherId):[]).forEach(s=>{
    const name=normalizeSubjectName(s.subject,teacherId), key=plainKey(name);
    const cur=scheduled.get(key)||{name,hours:0}; cur.hours++; scheduled.set(key,cur);
  });
  const picked=new Set((subjects||[]).map(x=>plainKey(normalizeSubjectName(x,teacherId))));
  const cand=new Map();
  const add=n=>{ const k=plainKey(n); if(k&&!cand.has(k)) cand.set(k,n); };
  scheduled.forEach(x=>add(x.name));
  (subjects||[]).forEach(x=>add(normalizeSubjectName(x,teacherId)));
  subjectSettings().forEach(s=>add(s.name));
  SUBJECT_CATALOG.forEach(c=>add(c.name));
  const item=(key,name)=>{
    const sch=scheduled.get(key), checked=sch||picked.has(key);
    return `<label class="teacher-subject-check${sch?' is-scheduled':''}" data-subject="${escapeHtml(plainKey(name))}"><input type="checkbox" value="${escapeHtml(name)}"${checked?' checked':''}${sch?' disabled':''}> ${escapeHtml(name)}${sch?` <small class="teacher-subject-hours" title="Programda bu ders">${sch.hours} saat</small>`:''}</label>`;
  };
  const fromSchedule=[...scheduled.entries()].sort((a,b)=>a[1].name.localeCompare(b[1].name,'tr')).map(([k,x])=>item(k,x.name)).join('');
  const others=[...cand.entries()].filter(([k])=>!scheduled.has(k)).sort((a,b)=>a[1].localeCompare(b[1],'tr')).map(([k,n])=>item(k,n)).join('');
  list.innerHTML=(fromSchedule?`<div class="teacher-subject-group"><div class="teacher-subject-group-title"><i class="fas fa-calendar-check me-1"></i>Ders programından (otomatik)</div><div class="teacher-subject-items">${fromSchedule}</div></div>`:'')
    +`<div class="teacher-subject-group"><div class="teacher-subject-group-title"><i class="fas fa-list-check me-1"></i>${fromSchedule?'Diğer dersler':'Dersler'} <span class="text-muted small">(işaretleyerek seçin)</span></div><input type="search" class="form-control form-control-sm teacher-subject-search" placeholder="Ders ara…" oninput="filterTeacherSubjects(this.value)" aria-label="Ders ara"><div class="teacher-subject-items" id="tSubjectsOthers">${others}</div></div>`;
}
// Yeni öğretmende henüz hiç ders seçilmemişse, branşla aynı adlı dersi işaretle
function suggestTeacherSubjectFromBranch(){
  const boxes=[...document.querySelectorAll('#tSubjectsList input[type=checkbox]')];
  if(!boxes.length||boxes.some(b=>b.checked)) return;
  const key=plainKey(getEl('tBranch')?.value||'');
  if(!key) return;
  const match=boxes.find(b=>plainKey(b.value)===key);
  if(match) match.checked=true;
}
function filterTeacherSubjects(text){
  const q=plainKey(text);
  document.querySelectorAll('#tSubjectsOthers .teacher-subject-check').forEach(l=>{
    const checked=l.querySelector('input')?.checked;
    l.classList.toggle('d-none',!!q&&!checked&&!(l.dataset.subject||'').includes(q));
  });
}
function saveTeacherForm(){
  if(typeof isAdminUser==='function' && !isAdminUser()){
    showToast('Öğretmen kaydetmek için admin yetkisi gerekir.','warning');
    return;
  }
  const oldId=getEl('teacherId').value;
  const existing=oldId?teacherById(oldId):null;
  // Öğretmen No: mevcut öğretmende korunur; yeni öğretmene sıradaki numara verilir (Ayarlar'dan değiştirilebilir)
  const no=existing?.no?teacherNoValue(existing.no):nextTeacherNo();
  const id=existing?.id||teacherIdForNo(no);
  const draft={firstName:getEl('tFirstName').value.trim(),lastName:getEl('tLastName').value.trim()};
  const nameParts=teacherNameParts(draft);
  const subjectsList=getEl('tSubjectsList');
  const subjects=[...subjectsList?.querySelectorAll('input[type=checkbox]:checked')||[]].map(cb=>cb.value);
  const t={...(existing||{}),id,no,firstName:nameParts.first,lastName:nameParts.last,branch:getEl('tBranch').value.trim(),role:getEl('tRole').value||'Öğretmen',classAdvisor:cleanClassName(getEl('tClassAdvisor').value),club:getEl('tClub').value.trim(),project:getEl('tProject').value.trim(),freeDay:getEl('tFreeDay').value,dutyDay:getEl('tDutyDay').value,dutyPlace:getEl('tDutyPlace').value.trim(),scheduleNote:getEl('tScheduleNote').value.trim(),subjects};
  if(!t.firstName||!t.lastName){showToast('Ad ve soyad zorunlu.','warning');return;}
  const i=DB.teachers.findIndex(x=>x.id===oldId||x.id===id);
  if(i>=0)DB.teachers[i]=t; else DB.teachers.push(t);
  saveDB();
  bootstrap.Modal.getInstance(getEl('teacherModal')).hide();
  renderAll(); showTeacherProfile(t.id); showToast('Öğretmen kaydedildi.','success');
}
function deleteTeacher(id){
  if(typeof isAdminUser==='function' && !isAdminUser()){
    showToast('Öğretmen silmek için admin yetkisi gerekir.','warning');
    return;
  }
  const teacherId=String(id||selectedTeacherId||'');
  const t=teacherById(teacherId);
  if(!t) return;
  const lessons=DB.schedules.filter(x=>x.teacherId===teacherId);
  const tasks=(DB.tasks||[]).filter(x=>x.teacherId===teacherId);
  const lessonCount=uniqueScheduleHourCount(lessons,'teacher');
  const confirmLines=[
    `${teacherName(t)} kalıcı olarak silinecek.`,
    lessonCount?`${lessonCount} ders saati program kaydı silinecek.`:'',
    tasks.length?`${tasks.length} görev kaydı silinecek.`:'',
    'Bu işlem geri alınamaz.'
  ].filter(Boolean).join('\n');
  if(!confirm(confirmLines)) return;
  DB.teachers=DB.teachers.filter(x=>x.id!==teacherId);
  DB.schedules=DB.schedules.filter(x=>x.teacherId!==teacherId);
  DB.tasks=(DB.tasks||[]).filter(x=>x.teacherId!==teacherId);
  if(selectedTeacherId===teacherId){
    selectedTeacherId='';
    currentProgramMode='';
    const profile=getEl('teacherProfile');
    if(profile) profile.innerHTML='';
    updateTeacherBadge(null);
    showProfileButtons(false);
  }
  saveDB();
  renderAll();
  showToast('Öğretmen ve bağlı kayıtları silindi.','success');
}

function isBlankProfileValue(value){
  const text=String(value ?? '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  return !text || text==='—' || text==='-';
}
function profileInfo(label,value,icon){ return `<div class="col-6 col-xl-3${isBlankProfileValue(value)?' profile-info-empty':''}"><div class="info-line profile-info"><span><i class="${icon} me-1"></i>${label}</span><strong>${escapeHtml(value)}</strong></div></div>`; }
function profileInfoRaw(label,valueHtml,icon){ return `<div class="col-6 col-xl-3${isBlankProfileValue(valueHtml)?' profile-info-empty':''}"><div class="info-line profile-info"><span><i class="${icon} me-1"></i>${label}</span><strong>${valueHtml}</strong></div></div>`; }
function buildTeacherPersonalInfo(t, lessons, tasks, free){
  const extraHtml = Object.entries(t.extraFields||{}).map(([label,value])=>
    value ? profileInfo(label, value, 'fas fa-tag') : ''
  ).join('');
  return `<div class="row g-3 profile-info-grid-print">
      ${profileInfo('Branş',t.branch||'—','fas fa-book-open')}
      ${profileInfo('Sınıf Öğretmenliği',t.classAdvisor||'—','fas fa-users')}
      ${profileInfo('Kulüp',t.club||'—','fas fa-people-group')}
      ${profileInfo('Proje',t.project||'—','fas fa-diagram-project')}
      ${profileInfo('Ders Saati',uniqueScheduleHourCount(lessons,'teacher'),'fas fa-clock')}
      ${profileInfo('Boş Gün',free.freeDays||'—','fas fa-calendar-minus')}
      ${profileInfo('Görev',tasks.length,'fas fa-list-check')}
      ${profileInfo('Ders Programı Notu',t.scheduleNote||'—','fas fa-note-sticky')}
      ${profileInfo('Nöbet', [t.dutyDay,t.dutyPlace].filter(Boolean).join(' / ')||'—','fas fa-clipboard-check')}
      ${extraHtml}
    </div>`;
}
function buildTeacherLessonLoad(t, lessons){
  const map=new Map();
  mergeSameHourLessons(lessons,'teacher').forEach(s=>{
    const subjectLabel=[...new Set((s.subjects||[s.subject]).map(displaySubjectName))].join(' / ');
    const key=`${s.className}__${plainKey(subjectLabel)}`;
    const item=map.get(key)||{className:s.className,subject:subjectLabel,hours:0,days:new Set()};
    item.hours++;
    item.days.add(s.day);
    map.set(key,item);
  });
  const rows=[...map.values()].sort((a,b)=>classCompare(a.className,b.className)||displaySubjectName(a.subject).localeCompare(displaySubjectName(b.subject),'tr')).map(item=>`<tr><td><strong>${escapeHtml(item.className)}</strong></td><td>${escapeHtml(displaySubjectName(item.subject))}</td><td>${item.hours}</td><td>${escapeHtml([...item.days].sort((a,b)=>dayOrder(a)-dayOrder(b)).join(', '))}</td></tr>`).join('');
  return `${rows?`<div class="table-responsive"><table class="table table-sm table-hover mb-0"><thead><tr><th>Sınıf</th><th>Ders</th><th>Saat</th><th>Günler</th></tr></thead><tbody>${rows}</tbody></table></div>`:emptyState('Bu öğretmen için ders kaydı yok.')}`;
}
function teacherLessons(id){ return DB.schedules.filter(s=>s.teacherId===id).sort((a,b)=>dayOrder(a.day)-dayOrder(b.day)||hourOrder(a.hour)-hourOrder(b.hour)||String(a.className).localeCompare(String(b.className),'tr')); }
function teacherTasks(id){ return teacherTaskRows(id); }
function teacherFreeInfo(id){
  const freeSlots=[], freeDays=[];
  schoolDays().forEach(day=>{
    let dayBusy=0;
    schoolHours().forEach(hour=>{
      const busy=DB.schedules.some(s=>s.teacherId===id&&s.day===day&&Number(s.hour)===Number(hour));
      if(busy) dayBusy++; else freeSlots.push({day,hour,label:`${day} ${lessonHourLabel(hour)}`});
    });
    if(dayBusy===0) freeDays.push(day);
  });
  return {freeSlots, freeDays:freeDays.join(', ')};
}
function buildTeacherProfileSchedule(t, lessons){
  const days=schoolDays(), hours=schoolHours();
  const hourHeads=hours.map(hour=>`<th class="prog-th-hour">${lessonBoardHeader(hour)}</th>`).join('');
  const timeHeads=hours.map(hour=>{ const tm=lessonTimeByHour(hour); return `<th class="prog-th-time">${tm?.start&&tm?.end?`${escapeHtml(tm.start)}<br><span>${escapeHtml(tm.end)}</span>`:''}</th>`; }).join('');
  const rows=days.map(day=>{
    const cells=[];
    for(let i=0;i<hours.length;i++){
      const hour=hours[i], slot=lessons.filter(s=>s.day===day&&Number(s.hour)===hour);
      const span=slot.length ? matchingSlotSpan(lessons,day,i,hours,slot) : 1;
      const duty=t.dutyDay===day?' prog-td-duty':'';
      if(slot.length){
        cells.push(`<td colspan="${span}" class="prog-td-filled${duty}">${teacherBoardSlotHtml(slot)}</td>`);
      } else {
        cells.push(`<td class="prog-td-empty${duty}"></td>`);
      }
      i+=span-1;
    }
    return `<tr><th class="prog-th-day">${escapeHtml(day)}</th>${cells.join('')}</tr>`;
  }).join('');
  return `<div class="teacher-weekly-scroll"><table class="prog-table mb-0"><thead><tr><th class="prog-th-day"></th>${hourHeads}</tr><tr><th class="prog-th-day prog-th-sub">Saat</th>${timeHeads}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function teacherBoardSlotHtml(slots){
  const classes=[...new Set(slots.map(s=>s.className))].join('/');
  const rawSubject=[...new Set(slots.map(s=>displaySubjectName(s.subject)))].join('/');
  const subject=rawSubject.length>12 ? [...new Set(slots.map(s=>subjectCode(s.subject)))].join('/') : rawSubject;
  const notes=[...new Set(slots.map(scheduleNoteText).filter(Boolean))].join('/');
  return `<div class="prog-slot"><strong>${escapeHtml(classes)}</strong><span>${escapeHtml(subject)}</span>${notes?`<small>${escapeHtml(notes)}</small>`:''}</div>`;
}

function teacherDailySlotHtml(slot){
  const classes=[...new Set(slot.map(s=>s.className))].join(' / ');
  const subjects=[...new Set(slot.map(s=>displaySubjectName(s.subject)))].join(' / ');
  const notes=[...new Set(slot.map(scheduleNoteText).filter(Boolean))].join(' / ');
  return `<div class="daily-slot teacher-daily-slot"><strong class="slot-class">${escapeHtml(classes)}</strong><span class="slot-subject">${escapeHtml(subjects)}</span>${notes?`<small>${escapeHtml(notes)}</small>`:''}</div>`;
}

function buildTeacherDailySchedule(t, lessons, day){
  const dayLessons=lessons.filter(s=>s.day===day);
  if(!dayLessons.length) return `<div class="program-empty"><i class="fas fa-calendar-xmark"></i><span>${escapeHtml(day)} günü dersi bulunmamaktadır.</span></div>`;
  // O gün nöbetçi olan diğer öğretmenleri bul (bu öğretmen hariç)
  const dutyTeachersOnDay=DB.teachers.filter(dt=>dt.dutyDay===day && dt.id!==t.id);
  const cards=schoolHours().map(hour=>{
    const slot=dayLessons.filter(s=>Number(s.hour)===Number(hour));
    const duty=t.dutyDay===day?' duty-sheet':'';
    let dutyHint='';
    if(slot.length && dutyTeachersOnDay.length){
      // O saatte dersi olmayan nöbetçileri bul
      const freeDuty=dutyTeachersOnDay.filter(dt=>isTeacherFreeAt(dt.id,day,hour));
      if(freeDuty.length){
        const names=freeDuty.map(dt=>compactTeacherCode(dt)).join(', ');
        dutyHint=`<span class="duty-hint no-print">(${escapeHtml(names)})</span>`;
      }
    }
    return `<div class="daily-lesson-card${slot.length?' has-lesson':''}${duty}"><div class="daily-lesson-hour">${lessonHourCell(hour)}</div>${slot.length?teacherDailySlotHtml(slot)+''+dutyHint:'<span class="text-muted">—</span>'}</div>`;
  }).join('');
  return `<div class="daily-program-grid">${cards}</div>`;
}
function buildTeacherDutyInfo(t){
  const hasDuty=!!(t.dutyDay||t.dutyPlace);
  return `${hasDuty?`<div class="duty-profile-box"><div><span>Gün</span><strong>${escapeHtml(t.dutyDay||'—')}</strong></div><div><span>Yer</span><strong>${escapeHtml(t.dutyPlace||'—')}</strong></div></div>`:emptyState('Bu öğretmen için nöbet kaydı yok.')}`;
}
function buildTeacherProfileTasks(t, tasks){
  const admin=typeof isAdminUser==='function'&&isAdminUser();
  const addBtn=admin?`<div class="mb-2"><button type="button" class="btn btn-sm btn-outline-primary" onclick="openTaskModalForTeacher('${escapeInlineJsString(t.id)}')"><i class="fas fa-plus me-1"></i>Görev Ekle</button></div>`:'';
  const rows=tasks.slice(0,60).map(task=>{
    const detail=[task.role,taskDateText(task.startDate,task.endDate),task.description].filter(Boolean).join(' · ');
    const key=escapeInlineJsString(task.key);
    const actions=admin?`<td class="no-print table-actions" style="white-space:nowrap"><button class="btn btn-sm btn-outline-primary" onclick="openTaskModal('${key}')" aria-label="Düzenle"><i class="fas fa-pen"></i></button> <button class="btn btn-sm btn-outline-danger" onclick="deleteTask('${key}')" aria-label="Sil"><i class="fas fa-trash"></i></button></td>`:'';
    return `<tr><td>${escapeHtml(task.kind)}</td><td><strong>${escapeHtml(task.title||'—')}</strong></td><td>${detail?escapeHtml(detail):'<span class="text-muted">—</span>'}</td>${actions}</tr>`;
  }).join('');
  const table=rows?`<div class="table-responsive"><table class="table table-sm table-hover mb-0"><thead><tr><th>Görev Türü</th><th>Görev</th><th>Ayrıntı</th>${admin?'<th class="no-print">İşlem</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>${tasks.length>60?'<div class="text-muted small mt-2">İlk 60 görev gösteriliyor. Tümü için Rapor &gt; Görevler.</div>':''}`:emptyState('Bu öğretmen için görev kaydı yok.');
  return addBtn+table;
}
function buildTeacherFreeSlots(free){
  const freeDaySet=new Set(free.freeDays?free.freeDays.split(',').map(d=>d.trim()).filter(Boolean):[]);
  const grouped=schoolDays().map(day=>({day, slots:free.freeSlots.filter(s=>s.day===day), isAllFree:freeDaySet.has(day)}));
  return `<div class="free-slot-grid">${grouped.map(g=>`<div class="free-day"><strong>${g.day}</strong><div>${g.isAllFree?'<span class="soft-chip chip-free-day">Boş Gün</span>':(g.slots.length?`<span class="free-hours-line">${escapeHtml(compactHourList(g.slots.map(s=>s.hour)))}</span>`:'<span class="text-muted">Dolu gün</span>')}</div></div>`).join('')}</div>`;
}
function openTeacherSchedule(id){
  sTab('reports');
  setReportMode('schedule');
  const view=getEl('scheduleViewMode'), teacher=getEl('scheduleTeacherFilter'), cls=getEl('scheduleClassFilter'), grade=getEl('scheduleGradeFilter'), day=getEl('scheduleDayFilter'), hour=getEl('scheduleHourFilter');
  if(view)view.value='teacherPrograms';
  if(teacher)teacher.value=id;
  if(cls)cls.value='';
  if(grade)grade.value='';
  if(day)day.value='';
  if(hour)hour.value='';
  renderSchedule();
}
