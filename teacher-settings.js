function settingsGroup(tone,icon,title,subtitle,inner){
  return `<section class="settings-group sg-${tone}"><div class="settings-group-head"><span class="settings-group-icon"><i class="${icon}"></i></span><div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(subtitle)}</p></div></div><div class="settings-group-body">${inner}</div></section>`;
}

function renderSettings(){
  const dayValue=window.settingsProgramDay||getEl('classProgramDay')?.value||schoolDays()[0]||'Pazartesi';
  window.settingsProgramDay=dayValue;
  const mkCard=(...sections)=>`<div class="settings-section-panel">${sections.join('')}</div>`;
  const dutyCount=DB.teachers.filter(t=>t.dutyDay&&t.dutyPlace).length;
  getEl('settingsContent').innerHTML=`<div class="settings-page">
    ${settingsGroup('slate','fas fa-school','Genel','Okul bilgisi',`
      ${mkCard(`<div class="settings-school-row"><label for="settingsSchoolName" class="form-label mb-0"><i class="fas fa-school me-1 text-muted"></i>Okul Adı</label>
        <input id="settingsSchoolName" type="text" class="form-control" value="${escapeHtml(DB.settings.schoolName||'')}" placeholder="Okul adını girin" onchange="DB.settings.schoolName=this.value.trim();saveDB();"></div>`)}`)}
    ${settingsGroup('blue','fas fa-building-columns','Okul Yapısı','Günler, ders saatleri, dersler ve kısaltmalar, ortak dersler',`
      ${mkCard(disclosureSection({key:'settings-calendar',title:'Günler ve Ders Saatleri',icon:'fas fa-clock',meta:`${schoolDays().length} gün · ${schoolHours().length} ders saati`,content:buildCalendarSettings(),open:false}))}
      ${mkCard(disclosureSection({key:'settings-subjects',title:'Dersler ve Kısaltmalar',icon:'fas fa-book-open',meta:`${usedSubjectNames().length} ders`,content:buildSubjectSettings(),open:false}))}
      ${mkCard(disclosureSection({key:'settings-shared-lessons',title:'Ortak Ders Çiftleri',icon:'fas fa-link',meta:`${(DB.settings.sharedLessonPairs||[]).length} çift`,content:buildSharedLessonSettings(),open:false}))}`)}
    ${settingsGroup('green','fas fa-calendar-days','Program ve Nöbet','Ders programını hızlıca düzenleyin, nöbet çizelgesini oluşturun',`
      ${mkCard(disclosureSection({key:'settings-class-program',title:'Ders Programı Hızlı Düzenleme',icon:'fas fa-calendar-days',meta:dayValue,content:buildClassProgramSettings(dayValue),open:false}))}
      ${mkCard(disclosureSection({key:'settings-duty',title:'Nöbet Çizelgesi',icon:'fas fa-clipboard-check',meta:`${dutyCount} nöbet`,content:buildDutySettings(),open:false}))}`)}
    ${settingsGroup('orange','fas fa-user-tie','Öğretmenler','Excel aktarımlarında kullanılan öğretmen numaraları',`
      ${mkCard(disclosureSection({key:'settings-teacher-numbers',title:'Öğretmen Numaraları',icon:'fas fa-hashtag',meta:`${DB.teachers.length} öğretmen`,content:buildTeacherNumberSettings(),open:false}))}`)}
    ${settingsGroup('purple','fas fa-file-excel','Excel ile Aktarım','İçe aktarma sihirbazları ve tüm verinin Excel çıktısı',`
      ${mkCard(disclosureSection({key:'settings-import',title:'İçe Aktar',icon:'fas fa-file-arrow-up',meta:'Öğretmen · Program · Görev',content:buildImportSettings(),open:false}))}
      ${mkCard(disclosureSection({key:'settings-export',title:"Excel'e Aktar",icon:'fas fa-file-export',meta:`${exportSheetDefs().length} sayfa`,content:buildExportSettings(),open:false}))}`)}
    ${settingsGroup('red','fas fa-shield-halved','Yedekleme ve Silme','Sistemin tamamının yedeği, geri yükleme ve sıfırlama',`
      ${mkCard(disclosureSection({key:'settings-backup',title:'Yedekleme',icon:'fas fa-box-archive',meta:'JSON',content:buildBackupSettings(),open:false}))}
      ${mkCard(disclosureSection({key:'settings-reset',title:'Veri Sıfırlama',icon:'fas fa-triangle-exclamation',meta:'Dikkat',content:buildResetSettings(),open:false}))}`)}
  </div>`;
  setTimeout(()=>{ if(typeof updateClassProgramConflictWarnings==='function') updateClassProgramConflictWarnings(); },0);
}

/* ── Öğretmen Numaraları ─────────────────────────────────────
   Excel ile öğretmen / ders programı / görev aktarırken anahtar olarak kullanılır.
   Pozitif tamsayı ve benzersizdir; başka hiçbir ekranda gösterilmez.
   Numara değişince öğretmenin ders ve görev kayıtları yeni numaraya taşınır. */
function buildTeacherNumberSettings(){
  const list=DB.teachers.slice().sort((a,b)=>teacherNoValue(a.no)-teacherNoValue(b.no)||teacherCompare(a,b));
  const rows=list.map(t=>`<tr data-teacher-id="${escapeHtml(t.id)}"><td class="teacher-no-cell"><input type="number" min="1" step="1" inputmode="numeric" class="form-control form-control-sm teacher-no-input" value="${escapeHtml(String(t.no||''))}" aria-label="${escapeHtml(teacherName(t))} numarası"></td><td><strong>${escapeHtml(teacherName(t))}</strong></td><td>${escapeHtml(t.branch||'')}</td></tr>`).join('');
  return `<p class="text-muted small">Excel ile öğretmen, ders programı veya görev aktarırken <strong>Öğretmen No</strong> sütunu kullanılır. Numara pozitif tam sayı olmalı ve her öğretmende farklı olmalıdır. Yeni eklenen öğretmene sıradaki numara verilir. Bir numarayı değiştirirseniz o öğretmenin ders ve görev kayıtları otomatik yeni numaraya taşınır; ancak daha önce hazırladığınız Excel dosyalarındaki numaraları da güncellemeniz gerekir.</p>
    <div class="d-flex flex-wrap gap-2 mb-2">
      <button class="btn btn-primary btn-sm" onclick="saveTeacherNumbers()"><i class="fas fa-floppy-disk me-1"></i>Numaraları Kaydet</button>
      <button class="btn btn-outline-success btn-sm" onclick="downloadTeacherNumbers()"><i class="fas fa-file-excel me-1"></i>Excel İndir</button>
    </div>
    ${rows?`<div class="table-responsive"><table class="table table-sm table-hover mb-0 teacher-no-table"><thead><tr><th style="width:120px">No</th><th>Ad Soyad</th><th>Branş</th></tr></thead><tbody>${rows}</tbody></table></div>`:emptyState('Kayıtlı öğretmen yok.')}`;
}

function saveTeacherNumbers(){
  if(!requireSettingsAdmin()) return;
  const next=new Map(), seen=new Map();
  const rows=[...document.querySelectorAll('.teacher-no-table tbody tr[data-teacher-id]')];
  for(const row of rows){
    const id=row.dataset.teacherId, teacher=teacherById(id);
    if(!teacher) continue;
    const input=row.querySelector('.teacher-no-input');
    const no=teacherNoValue(input?.value);
    if(!no){ showToast(`${teacherName(teacher)}: numara pozitif tam sayı olmalı.`,'warning',5000); input?.focus(); return; }
    if(seen.has(no)){ showToast(`${no} numarası iki öğretmende var (${teacherName(teacher)}, ${seen.get(no)}).`,'warning',6000); input?.focus(); return; }
    seen.set(no,teacherName(teacher));
    next.set(id,no);
  }
  // Tüm değişiklikler tek geçişte uygulanır (numara takasında kayıtlar karışmaz)
  const idMap=new Map();
  next.forEach((no,id)=>{ const newId=teacherIdForNo(no); if(newId!==id) idMap.set(id,newId); });
  let changed=0;
  DB.teachers.forEach(t=>{
    const no=next.get(t.id);
    if(!no) return;
    if(teacherNoValue(t.no)!==no) changed++;
    t.no=no;
  });
  DB.teachers.forEach(t=>{ if(idMap.has(t.id)) t.id=idMap.get(t.id); });
  DB.schedules.forEach(s=>{ if(idMap.has(s.teacherId)) s.teacherId=idMap.get(s.teacherId); });
  (DB.tasks||[]).forEach(task=>{ if(idMap.has(task.teacherId)) task.teacherId=idMap.get(task.teacherId); });
  if(typeof selectedTeacherId!=='undefined'&&idMap.has(selectedTeacherId)) selectedTeacherId=idMap.get(selectedTeacherId);
  if(!changed){ showToast('Numaralarda değişiklik yok.','info'); return; }
  saveDB();
  renderAll();
  showToast(`${changed} öğretmenin numarası güncellendi.`,'success');
}

function downloadTeacherNumbers(){
  if(!window.XLSX){ showToast('Excel dosyası üretmek için XLSX kütüphanesi gerekir.','warning'); return; }
  const list=DB.teachers.slice().sort((a,b)=>teacherNoValue(a.no)-teacherNoValue(b.no)||teacherCompare(a,b));
  const ws=XLSX.utils.aoa_to_sheet([['Öğretmen No','Adı','Soyadı','Branş'],...list.map(t=>{ const p=teacherNameParts(t); return [teacherNoValue(t.no),p.first,p.last,t.branch||'']; })]);
  ws['!cols']=[{wch:12},{wch:18},{wch:18},{wch:22}];
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'Öğretmen Numaraları');
  XLSX.writeFile(wb,'ogretmen-numaralari.xlsx');
}

function requireSettingsAdmin(){
  return typeof requireAdminAction==='function'
    ? requireAdminAction('Ayarlar ve veri işlemleri için admin yetkisi gerekir.')
    : true;
}

function importCard({icon,title,desc,onchange,template,extra=''}){
  return `<div class="import-card"><div class="import-card-head"><span class="import-card-icon"><i class="${icon}"></i></span><div><h4>${title}</h4><p>${desc}</p></div></div>
    <div class="import-card-actions"><label class="btn btn-primary btn-sm mb-0"><i class="fas fa-file-arrow-up me-1"></i>Dosya Seç<input type="file" accept=".xlsx,.xls,.csv" hidden onchange="${onchange}"></label>${template?`<button type="button" class="btn btn-outline-secondary btn-sm" onclick="${template}()"><i class="fas fa-file-excel me-1"></i>Şablon İndir</button>`:''}${extra}</div></div>`;
}

function buildImportSettings(){
  return `<div class="import-card-list">
    <p class="text-muted small mb-0">Her aktarmada bir sihirbaz açılır: sütunları eşleştirir, önizleme gösterir, onayınızla kaydeder. Öğretmenler <strong>Öğretmen No</strong> ile eşleşir (numaralar Öğretmenler grubunda).</p>
    ${importCard({icon:'fas fa-user-tie',title:'Öğretmenler',desc:'Numara doluysa o numaralı öğretmen güncellenir; boşsa yeni öğretmen eklenir ve sıradaki numarayı alır.',onchange:'importTeacherFile(event)',template:'downloadTeacherTemplate'})}
    ${importCard({icon:'fas fa-calendar-days',title:'Ders Programı',desc:'Öğretmen No, sınıf, gün, ders saati ve ders. Çakışmalar önizlemede gösterilir.',onchange:'importScheduleFileWizard(event)',template:'downloadScheduleTemplate'})}
    ${importCard({icon:'fas fa-list-check',title:'Görevler',desc:'Sınıf rehberliği, kulüp, proje, kurul/komisyon, belirli gün ve haftalar ile kendi yazacağınız her tür.',onchange:'importTaskFileWizard(event)',template:'downloadTaskTemplate',extra:'<button type="button" class="btn btn-outline-danger btn-sm" onclick="deleteAllTasks()"><i class="fas fa-trash me-1"></i>Tüm Görevleri Sil</button>'})}
  </div>`;
}

function buildExportSettings(){
  const defs=exportSheetDefs();
  const sel=Array.isArray(window.exportSelection)?window.exportSelection:defs.map(d=>d.key);
  const allOn=defs.every(d=>sel.includes(d.key));
  const pills=defs.map(d=>`<label class="export-pill"><input type="checkbox" class="export-sheet-check" value="${d.key}" ${sel.includes(d.key)?'checked':''} onchange="syncExportSelection()"><span class="export-pill-body"><i class="${d.icon}"></i><span class="export-pill-text"><strong>${escapeHtml(d.label)}</strong>${d.count()?`<small>${escapeHtml(d.count())}</small>`:''}</span></span></label>`).join('');
  return `<div class="export-body">
    <p class="text-muted small mb-0">Dışa aktarmak istediğiniz sayfaları seçin; her biri Excel dosyasında ayrı bir sayfa olur.</p>
    <label class="export-pill export-pill-all"><input type="checkbox" id="exportAll" ${allOn?'checked':''} onchange="toggleExportAll(this)"><span class="export-pill-body"><i class="fas fa-check-double"></i><span class="export-pill-text"><strong>Tümü</strong><small>Sistemdeki her şey</small></span></span></label>
    <div class="export-grid">${pills}</div>
    <button id="exportDownloadBtn" class="btn btn-success" onclick="exportToExcel()"><i class="fas fa-file-excel me-1"></i>Excel İndir<span class="export-btn-count">${sel.length?` (${sel.length} sayfa)`:''}</span></button>
  </div>`;
}

function buildBackupSettings(){
  return `<div class="d-grid gap-3 settings-body-narrow">
    <p class="text-muted small mb-0">JSON yedeği sistemin tamamını içerir (öğretmenler, program, görevler, ayarlar). Başka bir cihaza taşımak veya geri dönmek için kullanın. Geri yüklemeden önce mevcut verinin yedeği otomatik indirilir.</p>
    <div class="d-flex flex-wrap gap-2">
      <button class="btn btn-outline-primary" onclick="exportBackup()"><i class="fas fa-download me-1"></i>Yedeği İndir</button>
      <label class="btn btn-outline-secondary mb-0"><i class="fas fa-upload me-1"></i>Yedekten Geri Yükle<input type="file" accept=".json" hidden onchange="importBackup(event)"></label>
    </div>
  </div>`;
}

function buildResetSettings(){
  return `<div class="d-grid gap-3 settings-body-narrow danger-zone-body">
    <p class="text-muted small mb-0">Tüm öğretmen, program, görev ve ayar verisini bulut dahil siler. İşlemden önce yedek indirilir ve onay için <strong>SİL</strong> yazmanız istenir. Bu işlem geri alınamaz.</p>
    <div><button class="btn btn-outline-danger" onclick="resetAllData()"><i class="fas fa-trash me-1"></i>Tüm Verileri Sıfırla</button></div>
  </div>`;
}

function buildCalendarSettings(){
  const dayRows=schoolDays().map((day,i)=>daySettingsRow(day,i)).join('');
  const timeRows=schoolHours().map((hour,i)=>lessonTimeRow(lessonTimeByHour(hour)||{hour,start:'',end:''},i)).join('');
  return `<div class="settings-editor"><div class="settings-editor-toolbar no-print"><button class="btn btn-sm btn-outline-secondary" onclick="addDaySettingsRow()">Gün Ekle</button><button class="btn btn-sm btn-outline-secondary" onclick="addLessonTimeRow()">Saat Ekle</button><button class="btn btn-sm btn-primary" onclick="saveCalendarSettings()">Kaydet</button></div><div class="settings-editor-body"><p class="text-muted small">Program, nöbet, boş saat ve çarşaf raporları bu gün/saat listesinden beslenir. Gün adı değişirse mevcut program ve nöbet kayıtları yeni ada aktarılır.</p><div class="settings-split-grid"><div><h4 class="settings-subtitle">Günler</h4><div class="settings-table-scroll"><table class="table settings-matrix mb-0 day-settings-table"><thead><tr><th>Gün</th><th class="no-print">İşlem</th></tr></thead><tbody id="daySettingsBody">${dayRows}</tbody></table></div></div><div><h4 class="settings-subtitle">Ders Saatleri</h4><div class="settings-table-scroll"><table class="table settings-matrix mb-0 lesson-time-settings-table"><thead><tr><th>Ders</th><th>Başlangıç</th><th>Bitiş</th><th class="no-print">İşlem</th></tr></thead><tbody id="lessonTimeBody">${timeRows}</tbody></table></div></div></div></div></div>`;
}

function daySettingsRow(day,index){
  return `<tr class="day-settings-row" data-original-day="${escapeHtml(day||'')}" data-row="${index}"><td><input class="form-control form-control-sm day-name-input" value="${escapeHtml(day||'')}" placeholder="Gün adı"></td><td class="no-print"><button class="btn btn-sm btn-outline-danger" onclick="removeSettingsRow(this)">Sil</button></td></tr>`;
}

function lessonTimeRow(item,index){
  return `<tr class="lesson-time-row" data-row="${index}"><td><input type="number" min="1" class="form-control form-control-sm lesson-hour-input" value="${escapeHtml(item.hour||'')}" placeholder="Ders"></td><td><input type="time" class="form-control form-control-sm lesson-start-input" value="${escapeHtml(item.start||'')}"></td><td><input type="time" class="form-control form-control-sm lesson-end-input" value="${escapeHtml(item.end||'')}"></td><td class="no-print"><button class="btn btn-sm btn-outline-danger" onclick="removeSettingsRow(this)">Sil</button></td></tr>`;
}

function addDaySettingsRow(){
  if(!requireSettingsAdmin()) return;
  getEl('daySettingsBody').insertAdjacentHTML('beforeend',daySettingsRow('',Date.now()));
}

function addLessonTimeRow(){
  if(!requireSettingsAdmin()) return;
  const next=Math.max(0,...schoolHours())+1;
  getEl('lessonTimeBody').insertAdjacentHTML('beforeend',lessonTimeRow({hour:next,start:'',end:''},Date.now()));
}

function saveCalendarSettings(){
  if(!requireSettingsAdmin()) return;
  const dayRows=[...document.querySelectorAll('#daySettingsBody .day-settings-row')];
  const days=[], dayKeys=new Set(), dayMap=new Map();
  for(const row of dayRows){
    const oldName=row.dataset.originalDay||'';
    const day=row.querySelector('.day-name-input').value.replace(/\s+/g,' ').trim();
    if(!day) continue;
    const key=plainKey(day);
    if(dayKeys.has(key)){ showToast('Aynı gün adı iki kez yazılmış.','warning'); return; }
    dayKeys.add(key);
    days.push(day);
    if(oldName&&oldName!==day) dayMap.set(oldName,day);
  }
  if(!days.length){ showToast('En az bir gün tanımlı olmalı.','warning'); return; }
  const timeRows=[...document.querySelectorAll('#lessonTimeBody .lesson-time-row')];
  const times=[], hourKeys=new Set();
  for(const row of timeRows){
    const hour=Number(row.querySelector('.lesson-hour-input').value);
    const start=row.querySelector('.lesson-start-input').value;
    const end=row.querySelector('.lesson-end-input').value;
    if(!Number.isFinite(hour)||hour<=0) continue;
    if(hourKeys.has(hour)){ showToast('Aynı ders saati iki kez yazılmış.','warning'); return; }
    if((start&&!end)||(!start&&end)){ showToast(`${hour}. ders için başlangıç ve bitiş birlikte girilmeli.`, 'warning'); return; }
    if(start&&end&&timeToMinutes(start)>=timeToMinutes(end)){ showToast(`${hour}. derste bitiş saati başlangıçtan sonra olmalı.`, 'warning'); return; }
    hourKeys.add(hour);
    times.push({hour,start,end});
  }
  if(!times.length){ showToast('En az bir ders saati tanımlı olmalı.','warning'); return; }
  times.sort((a,b)=>a.hour-b.hour);
  // Kaldırılan gün/saatlerdeki dersler hiçbir ekranda görünmez; sessizce yetim bırakmak yerine sor ve sil
  const oldDays=schoolDays(), oldHours=schoolHours().map(Number);
  const removedDays=oldDays.filter(d=>!dayKeys.has(plainKey(d))&&!dayMap.has(d));
  const removedHours=oldHours.filter(h=>!hourKeys.has(h));
  const orphanLessons=DB.schedules.filter(sc=>removedDays.includes(sc.day)||removedHours.includes(Number(sc.hour)));
  const affectedTeachers=DB.teachers.filter(t=>removedDays.includes(t.dutyDay)||removedDays.includes(t.freeDay));
  if(orphanLessons.length||affectedTeachers.length){
    const parts=[];
    if(removedDays.length) parts.push(`Kaldırılan günler: ${removedDays.join(', ')}`);
    if(removedHours.length) parts.push(`Kaldırılan ders saatleri: ${removedHours.join(', ')}`);
    const msg=`${parts.join('\n')}\n\n${orphanLessons.length} ders kaydı silinecek`+(affectedTeachers.length?`, ${affectedTeachers.length} öğretmenin nöbet/boş gün bilgisi temizlenecek`:'')+`.\nÖnce mevcut verinin yedeği indirilecek. Devam edilsin mi?\n\n(Bir saati yalnızca yeniden numaralandırmak istiyorsanız iptal edip önce o saatteki dersleri taşıyın.)`;
    if(!confirm(msg)) return;
    downloadAutoBackup('gun-saat-silme-oncesi');
    const orphanIds=new Set(orphanLessons.map(x=>x.id));
    DB.schedules=DB.schedules.filter(sc=>!orphanIds.has(sc.id));
    affectedTeachers.forEach(t=>{
      if(removedDays.includes(t.dutyDay)){ t.dutyDay=''; t.dutyPlace=''; }
      if(removedDays.includes(t.freeDay)) t.freeDay='';
    });
  }
  dayMap.forEach((newDay,oldDay)=>{
    DB.schedules.forEach(s=>{ if(s.day===oldDay) s.day=newDay; });
    DB.teachers.forEach(t=>{ if(t.dutyDay===oldDay) t.dutyDay=newDay; if(t.freeDay===oldDay) t.freeDay=newDay; });
  });
  DB.settings.days=days;
  DB.settings.hours=times.map(t=>t.hour);
  DB.settings.lessonTimes=times;
  saveDB();
  hydrateStaticSelects();
  renderAll();
  showToast('Gün ve ders saatleri kaydedildi.','success');
}

function buildDutySettings(){
  const days=schoolDays();
  const assignments={};
  DB.teachers.forEach(t=>{ if(t.dutyDay&&t.dutyPlace) assignments[`${t.dutyPlace}__${t.dutyDay}`]=t.id; });
  const rows=getDutyPlaces().map((place,i)=>dutyPlaceRow(place,i,assignments)).join('');
  return `<div class="settings-editor"><div class="settings-editor-toolbar no-print"><button class="btn btn-sm btn-outline-secondary" onclick="addDutyPlaceRow()">Satır Ekle</button><button class="btn btn-sm btn-primary" onclick="saveDutyMatrix()">Kaydet</button></div><div class="settings-editor-body"><div class="settings-scroll-hint no-print"><i class="fas fa-arrows-left-right"></i> Yana kaydırın</div><p class="text-muted small">Sütunlar günleri, satırlar nöbet yerlerini gösterir. Nöbet yeri adını değiştirip kaydedebilir veya yeni satır ekleyebilirsiniz. Bir öğretmene yalnızca <strong>bir</strong> nöbet günü atanabilir.</p><div class="settings-table-scroll settings-table-scroll-wide"><table class="table settings-matrix mb-0 duty-settings-table"><thead><tr><th>Nöbet Yeri</th>${days.map(d=>`<th>${d}</th>`).join('')}<th class="no-print">İşlem</th></tr></thead><tbody id="dutyMatrixBody">${rows}</tbody></table></div></div></div>`;
}

function dutyPlaceRow(place,index,assignments={}){
  const cells=schoolDays().map(day=>`<td><select class="form-select form-select-sm duty-teacher-select" data-day="${escapeHtml(day)}">${teacherSelectOptions(assignments[`${place}__${day}`]||'', 'Boş')}</select></td>`).join('');
  return `<tr class="duty-place-row" data-row="${index}"><td class="place-cell"><input class="form-control form-control-sm duty-place-input" value="${escapeHtml(place)}" placeholder="Nöbet yeri"></td>${cells}<td class="no-print duty-row-actions"><div class="btn-group btn-group-sm" role="group"><button class="btn btn-outline-secondary" title="Bu satırın üstüne yeni satır ekle" onclick="insertDutyPlaceRow(this,'before')"><i class="fas fa-arrow-up me-1"></i>Ekle</button><button class="btn btn-outline-secondary" title="Bu satırın altına yeni satır ekle" onclick="insertDutyPlaceRow(this,'after')"><i class="fas fa-arrow-down me-1"></i>Ekle</button><button class="btn btn-outline-danger" onclick="removeSettingsRow(this)">Sil</button></div></td></tr>`;
}

// Seçili satırın üstüne/altına boş nöbet yeri satırı ekler (mevcut satırlara dokunmaz).
// Kayıtta nöbet yerlerinin sırası tablodaki sıradır; araya eklenen satır o sırayla kaydedilir.
function insertDutyPlaceRow(btn,where){
  if(!requireSettingsAdmin()) return;
  const row=btn.closest('tr');
  if(!row) return;
  row.insertAdjacentHTML(where==='before'?'beforebegin':'afterend',dutyPlaceRow('',Date.now(),{}));
  const added=where==='before'?row.previousElementSibling:row.nextElementSibling;
  const input=added&&added.querySelector('.duty-place-input');
  if(input) input.focus();
}

function addDutyPlaceRow(){
  if(!requireSettingsAdmin()) return;
  getEl('dutyMatrixBody').insertAdjacentHTML('beforeend',dutyPlaceRow('',Date.now(),{}));
}

function saveDutyMatrix(){
  if(!requireSettingsAdmin()) return;
  const rows=[...document.querySelectorAll('#dutyMatrixBody .duty-place-row')];
  const places=[], placeKeys=new Set(), assignments=[], usedTeachers=new Set();
  for(const row of rows){
    const place=row.querySelector('.duty-place-input').value.trim();
    if(!place) continue;
    const key=normalizeText(place);
    if(placeKeys.has(key)){ showToast('Aynı nöbet yeri iki kez yazılmış.','warning'); return; }
    placeKeys.add(key);
    places.push(place);
    for(const day of schoolDays()){
      const teacherId=[...row.querySelectorAll('.duty-teacher-select')].find(select=>select.dataset.day===day)?.value||'';
      if(!teacherId) continue;
      if(usedTeachers.has(teacherId)){ showToast('Bir öğretmen aynı nöbet çizelgesinde yalnızca bir kez seçilebilir.','warning',5000); return; }
      usedTeachers.add(teacherId);
      assignments.push({teacherId,day,place});
    }
  }
  DB.teachers.forEach(t=>{ t.dutyDay=''; t.dutyPlace=''; });
  assignments.forEach(a=>{ const t=teacherById(a.teacherId); if(t){ t.dutyDay=a.day; t.dutyPlace=a.place; } });
  DB.settings=DB.settings||{};
  DB.settings.dutyPlaces=places;
  saveDB();
  renderAll();
  showToast('Nöbet düzeni kaydedildi.','success');
}

function getDutyPlaces(){
  return dutyPlaceList();
}

/* ── Ders Programı Hızlı Düzenleme ─────────────────────────────
   Seçili günün tüm sınıf × ders saati tablosu. Her hücrede öğretmen + ders; aynı sınıfta aynı saatte
   ortak işlenen ders varsa hücredeki "＋ Ortak" ile ikinci öğretmen/ders eklenir. */
function setClassProgramDay(day){ window.settingsProgramDay=day; renderSettings(); }

function buildClassProgramSettings(dayValue){
  const days=schoolDays(), hours=schoolHours();
  const dayOptions=days.map(d=>`<option value="${escapeHtml(d)}" ${d===dayValue?'selected':''}>${escapeHtml(d)}</option>`).join('');
  const dayBtns=days.map(d=>`<button type="button" class="class-seg-btn seg-grade${d===dayValue?' is-active':''}" onclick="setClassProgramDay('${escapeInlineJsString(d)}')">${escapeHtml(d)}</button>`).join('');
  const classes=sortedClassList(DB.settings.classes||CLASS_LIST);
  const activeClass=classes.includes(window.settingsProgramClass)?window.settingsProgramClass:(classes[0]||'');
  window.settingsProgramClass=activeClass;
  const rows=classes.map((cls,i)=>classProgramRow(cls,cls,dayValue,i,activeClass)).join('');
  return `<div class="settings-editor"><div class="settings-editor-toolbar no-print"><button class="btn btn-sm btn-outline-secondary" onclick="addClassProgramRow()"><i class="fas fa-plus me-1"></i>Sınıf Ekle</button><button class="btn btn-sm btn-primary" onclick="saveClassProgramMatrix()"><i class="fas fa-floppy-disk me-1"></i>Kaydet</button></div>
    <div class="settings-editor-body">
      <select id="classProgramDay" class="d-none">${dayOptions}</select>
      <div class="class-program-daybar"><div class="class-seg-group"><span class="class-seg-label">Gün</span><div class="class-seg">${dayBtns}</div></div>
        <p class="text-muted small mb-0">Bu tablo seçili günü düzenler. Her hücrede önce öğretmen, sonra dersi seçilir. Aynı sınıfta aynı saatte iki ders birlikte işleniyorsa <strong>＋ Ortak</strong> düğmesiyle ikinci dersi ekleyin. Gün değiştirmeden önce <strong>Kaydet</strong>'e basın.</p></div>
      <div id="classProgramMobilePicker" class="class-program-mobile-picker no-print">${classProgramMobilePickerHtml(classes,activeClass)}</div>
      <div id="classProgramConflictWarning" class="class-program-conflict mt-3"></div>
      <div class="settings-scroll-hint no-print"><i class="fas fa-arrows-left-right"></i> Yana kaydırın</div>
      <div class="settings-table-scroll settings-table-scroll-wide mt-2"><table class="table settings-matrix mb-0 class-program-settings-table"><thead><tr><th>Sınıf</th>${hours.map(h=>`<th class="text-center">${h}.<br><small>${escapeHtml(lessonTimeByHour(h)?.start||'')}</small></th>`).join('')}<th class="no-print">İşlem</th></tr></thead><tbody id="classProgramBody">${rows}</tbody></table></div>
    </div></div>`;
}

function classProgramSlotItems(className,day,hour){
  return DB.schedules.filter(s=>s.className===className&&s.day===day&&Number(s.hour)===Number(hour));
}

function classProgramEntryHtml(item,slot,hour,preserve){
  return `<div class="class-program-entry"><select class="form-select form-select-sm class-program-teacher" data-role="teacher" data-slot="${slot}" data-hour="${hour}" onchange="updateClassProgramSubjectSelect(this); updateClassProgramConflictWarnings()"${preserve?' disabled':''}>${teacherSelectOptions(item?.teacherId||'', slot?'Ortak öğretmen':'Boş')}</select><select class="form-select form-select-sm class-program-subject" data-role="subject" data-slot="${slot}" data-hour="${hour}" onchange="updateClassProgramConflictWarnings()" ${(item?.teacherId&&!preserve)?'':'disabled'}>${classProgramSubjectOptions(item?.teacherId||'', item?.subject||'')}</select></div>`;
}

function classProgramRow(className,originalClass,day,index,activeClass=''){
  const hours=schoolHours();
  const cells=hours.map(hour=>{
    const items=classProgramSlotItems(className,day,hour);
    const preserveMulti=items.length>2;      // ikiden fazla kayıt: ayrıntılı ekrandan düzenlenir
    const second=items[1]||null;
    const note=preserveMulti?`<small class="text-muted">${items.length} kayıt - ayrıntılı düzenleyin</small>`:'';
    const time=lessonTimeByHour(hour);
    return `<td class="class-program-slot" data-hour-label="${escapeHtml(hour+'. Ders'+(time?.start?' · '+time.start+(time.end?'–'+time.end:''):''))}"><div class="class-program-cell${preserveMulti?' class-program-cell-multi':''}" data-preserve-multi="${preserveMulti?'1':'0'}" ${preserveMulti?'title="Bu saatte ikiden fazla kayıt var; ayrıntılı ders programı ekranından düzenleyin."':''}>${classProgramEntryHtml(items[0]||null,0,hour,preserveMulti)}<div class="class-program-extra${second?'':' d-none'}">${second?classProgramEntryHtml(second,1,hour,preserveMulti):''}</div>${preserveMulti?note:`<button type="button" class="class-program-pair-btn no-print" onclick="toggleClassProgramPair(this)">${second?'− Ortak':'＋ Ortak'}</button>`}</div></td>`;
  }).join('');
  return `<tr class="class-program-row${className&&className===activeClass?' mobile-active':''}" data-original-class="${escapeHtml(originalClass||'')}" data-row="${index}"><td class="place-cell" data-hour-label="Sınıf"><input class="form-control form-control-sm class-name-input" value="${escapeHtml(className||'')}" placeholder="Örn: 9A"></td>${cells}<td class="no-print class-program-delete"><button class="btn btn-sm btn-outline-danger" onclick="removeClassProgramRow(this)"><i class="fas fa-trash me-1"></i>Sınıfı Sil</button></td></tr>`;
}

// Mobil: tablo yerine her seferinde tek sınıf kartı gösterilir; sınıf Sınıf + Şube düğmeleriyle seçilir
function classProgramMobilePickerHtml(classes,active){
  const grade=classGrade(active), grades=[...new Set(classes.map(c=>classGrade(c)).filter(Boolean))];
  const gradeBtns=grades.map(g=>`<button type="button" class="class-seg-btn seg-grade${g===grade?' is-active':''}" onclick="selectClassProgramMobileGrade('${escapeInlineJsString(g)}')">${escapeHtml(g)}</button>`).join('');
  const sectionBtns=classes.filter(c=>classGrade(c)===grade).map(c=>`<button type="button" class="class-seg-btn seg-section${c===active?' is-active':''}" onclick="selectClassProgramMobile('${escapeInlineJsString(c)}')">${escapeHtml(c.slice(String(grade).length)||c)}</button>`).join('');
  return `<div class="class-seg-group"><span class="class-seg-label">Sınıf</span><div class="class-seg">${gradeBtns}</div></div><div class="class-seg-group"><span class="class-seg-label">Şube</span><div class="class-seg">${sectionBtns}</div></div>`;
}

function selectClassProgramMobile(cls){
  window.settingsProgramClass=cls;
  document.querySelectorAll('#classProgramBody .class-program-row').forEach(row=>{
    const name=cleanClassName(row.querySelector('.class-name-input')?.value||'');
    row.classList.toggle('mobile-active',name===cls);
  });
  const picker=getEl('classProgramMobilePicker');
  if(picker) picker.innerHTML=classProgramMobilePickerHtml(sortedClassList(DB.settings.classes||CLASS_LIST),cls);
}
function selectClassProgramMobileGrade(grade){
  const list=sortedClassList(DB.settings.classes||CLASS_LIST).filter(c=>classGrade(c)===String(grade));
  if(!list.length) return;
  const cur=window.settingsProgramClass||'', suffix=cur.slice(String(classGrade(cur)||'').length);
  selectClassProgramMobile(list.find(c=>c.slice(String(grade).length)===suffix)||list[0]);
}

// Sınıf satırını kaldır: kaydedilince tüm günlerdeki dersleri silineceği için bunu açıkça söyle
function removeClassProgramRow(btn){
  if(!requireSettingsAdmin()) return;
  const row=btn.closest('tr');
  const original=row?.dataset.originalClass||'';
  const lessons=original?DB.schedules.filter(sc=>sc.className===original).length:0;
  const msg=original?`"${original}" sınıfı listeden kaldırılacak. Kaydet'e bastığınızda bu sınıfın tüm günlerdeki ${lessons} ders kaydı silinir. Devam edilsin mi?`:'Bu yeni sınıf satırı kaldırılacak.';
  if(row&&confirm(msg)){ const wasActive=row.classList.contains('mobile-active'); row.remove(); if(wasActive) document.querySelector('#classProgramBody .class-program-row')?.classList.add('mobile-active'); updateClassProgramConflictWarnings(); }
}

function toggleClassProgramPair(btn){
  const cell=btn.closest('.class-program-cell');
  const extra=cell?.querySelector('.class-program-extra');
  if(!extra) return;
  const willShow=extra.classList.contains('d-none');
  if(willShow&&!extra.firstElementChild){          // ikinci öğretmen/ders seçimleri ilk kullanımda üretilir (sayfayı hafif tutar)
    const hour=cell.querySelector('[data-role="teacher"]')?.dataset.hour||'';
    extra.innerHTML=classProgramEntryHtml(null,1,hour,false);
  }
  extra.classList.toggle('d-none',!willShow);
  btn.textContent=willShow?'− Ortak':'＋ Ortak';
  if(!willShow){
    const t=extra.querySelector('[data-role="teacher"]');
    if(t){ t.value=''; updateClassProgramSubjectSelect(t); }
  }
  updateClassProgramConflictWarnings();
}

function classProgramSubjectChoices(teacherId='', selectedSubject=''){
  const t=teacherById(teacherId);
  if(!t) return [];
  const preferred=[
    ...(Array.isArray(t.subjects)?t.subjects:[]),
    ...DB.schedules.filter(s=>s.teacherId===teacherId).map(s=>s.subject),
    t.branch
  ].filter(Boolean).map(s=>normalizeSubjectName(s, teacherId));
  const all=subjectSettings().map(s=>s.name).sort((a,b)=>a.localeCompare(b,'tr'));
  const list=[], seen=new Set();
  [...preferred, selectedSubject, ...all].filter(Boolean).forEach(subject=>{
    const normalized=normalizeSubjectName(subject, teacherId);
    const key=plainKey(normalized);
    if(!key||seen.has(key)) return;
    seen.add(key);
    list.push(normalized);
  });
  return list;
}

function classProgramSubjectOptions(teacherId='', selectedSubject=''){
  if(!teacherId) return '<option value="">Ders</option>';
  const choices=classProgramSubjectChoices(teacherId, selectedSubject);
  if(!choices.length) return '<option value="">Ders bulunamadı</option>';
  const selectedKey=plainKey(selectedSubject||choices[0]);
  return choices.slice().sort((a,b)=>String(a).localeCompare(String(b),'tr')).map(subject=>`<option value="${escapeHtml(subject)}" ${plainKey(subject)===selectedKey?'selected':''}>${escapeHtml(subject)}</option>`).join('');
}

function updateClassProgramSubjectSelect(teacherSelect){
  const cell=teacherSelect?.closest('.class-program-cell');
  if(cell?.dataset.preserveMulti==='1') return;
  const subjectSelect=teacherSelect.closest('.class-program-entry')?.querySelector('[data-role="subject"]');
  if(!subjectSelect) return;
  const teacherId=teacherSelect.value||'';
  subjectSelect.innerHTML=classProgramSubjectOptions(teacherId, subjectSelect.value||'');
  subjectSelect.disabled=!teacherId;
}

// Bir satırdaki (sınıf) bir ders saatinin girişleri: [{teacherId,subject}] — korunan (2'den fazla kayıt) hücre için null
function classProgramCellEntries(row,hour){
  const first=row.querySelector(`.class-program-teacher[data-hour="${hour}"][data-slot="0"]`);
  const cell=first?.closest('.class-program-cell');
  if(!cell||cell.dataset.preserveMulti==='1') return null;
  const out=[];
  [0,1].forEach(slot=>{
    if(slot===1&&cell.querySelector('.class-program-extra')?.classList.contains('d-none')) return;
    const teacherId=cell.querySelector(`[data-role="teacher"][data-slot="${slot}"]`)?.value||'';
    if(!teacherId) return;
    out.push({teacherId,subject:cell.querySelector(`[data-role="subject"][data-slot="${slot}"]`)?.value||'',cell});
  });
  return out;
}

function updateClassProgramConflictWarnings(){
  const panel=getEl('classProgramConflictWarning');
  if(!panel) return;
  document.querySelectorAll('.class-program-cell.has-conflict').forEach(cell=>cell.classList.remove('has-conflict'));
  const day=getEl('classProgramDay')?.value||window.settingsProgramDay||schoolDays()[0]||'';
  const issues=[];
  const rows=[...document.querySelectorAll('#classProgramBody .class-program-row')];
  for(const hour of schoolHours()){
    const used=new Map();
    rows.forEach(row=>{
      const className=cleanClassName(row.querySelector('.class-name-input')?.value||'');
      const entries=classProgramCellEntries(row,hour);
      if(!className||!entries) return;
      entries.forEach(e=>{
        if(used.has(e.teacherId)){
          const previous=used.get(e.teacherId);
          previous.cell?.classList.add('has-conflict');
          e.cell?.classList.add('has-conflict');
          issues.push(`${teacherName(teacherById(e.teacherId))}: ${day} ${hour}. saat ${previous.className}${previous.className===className?' (aynı hücrede iki kez)':' ve '+className}`);
        }else used.set(e.teacherId,{className,cell:e.cell});
      });
    });
  }
  const unique=[...new Set(issues)].slice(0,6);
  panel.innerHTML=unique.length
    ? `<div class="alert alert-warning mb-0"><strong>Canlı çakışma uyarısı</strong><ul class="mb-0 mt-1">${unique.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul></div>`
    : '';
}

function addClassProgramRow(){
  if(!requireSettingsAdmin()) return;
  const day=getEl('classProgramDay')?.value||window.settingsProgramDay||schoolDays()[0]||'Pazartesi';
  document.querySelectorAll('#classProgramBody .class-program-row.mobile-active').forEach(r=>r.classList.remove('mobile-active'));
  getEl('classProgramBody').insertAdjacentHTML('beforeend',classProgramRow('', '', day, Date.now(), ''));
  const added=getEl('classProgramBody').lastElementChild;
  added?.classList.add('mobile-active');            // mobilde yeni sınıf kartı hemen görünsün
  added?.querySelector('.class-name-input')?.focus();
}

function removeSettingsRow(btn){
  if(!requireSettingsAdmin()) return;
  const row=btn.closest('tr, .settings-row');
  if(row&&confirm('Bu satır kaldırılacak. Kaydetmeden kesinleşmez.')) row.remove();
}

function saveClassProgramMatrix(){
  if(!requireSettingsAdmin()) return;
  const day=getEl('classProgramDay')?.value||window.settingsProgramDay||schoolDays()[0];
  const rows=[...document.querySelectorAll('#classProgramBody .class-program-row')];
  const oldClasses=DB.settings.classes||CLASS_LIST, classNames=[], classKeys=new Set(), maps=[];
  for(const row of rows){
    const oldName=row.dataset.originalClass||'';
    const className=cleanClassName(row.querySelector('.class-name-input').value);
    if(!className) continue;
    const key=normalizeText(className);
    if(classKeys.has(key)){ showToast('Aynı sınıf iki kez yazılmış.','warning'); return; }
    classKeys.add(key);
    classNames.push(className);
    maps.push({oldName,className,row});
  }
  // Doğrulama: aynı öğretmen aynı saatte iki yerde olamaz; ders seçilmeli; ikili hücreler ortak çift olmalı
  const missingPairs=new Map();
  for(const hour of schoolHours()){
    const used=new Map();
    for(const item of maps){
      const entries=classProgramCellEntries(item.row,hour);
      if(!entries) continue;
      for(const e of entries){
        if(used.has(e.teacherId)){
          showToast(`${day} ${hour}. derste ${teacherName(teacherById(e.teacherId))} birden fazla yere seçilmiş.`, 'warning', 6000);
          return;
        }
        used.set(e.teacherId,item.className);
        if(!e.subject){ showToast(`${item.className} ${hour}. derste ders seçilmemiş.`, 'warning', 5000); return; }
      }
      if(entries.length===2){
        const a=normalizeSubjectName(entries[0].subject,entries[0].teacherId), b=normalizeSubjectName(entries[1].subject,entries[1].teacherId);
        if(plainKey(a)===plainKey(b)){ showToast(`${item.className} ${hour}. derste ortak ders için iki farklı ders seçin.`, 'warning', 5000); return; }
        if(!isSharedPairDefined(a,b)) missingPairs.set([plainKey(a),plainKey(b)].sort().join('__'),[a,b]);
      }
    }
  }
  if(missingPairs.size){
    const list=[...missingPairs.values()].map(p=>`${p[0]} + ${p[1]}`).join('\n');
    if(!confirm(`Şu ders çiftleri "Ortak Ders Çiftleri" listesinde tanımlı değil:\n\n${list}\n\nOrtak ders olarak eklensin mi?`)) return;
    DB.settings.sharedLessonPairs=normalizeSharedLessonPairs([...(DB.settings.sharedLessonPairs||[]),...missingPairs.values()]);
  }
  const allowed=new Set(classNames), oldSet=new Set(oldClasses);
  // Kaldırılan sınıflar: tüm günlerdeki dersleri silinir, rehber öğretmen ataması temizlenir (önce onay + yedek)
  const renamedFrom=new Set(maps.filter(m=>m.oldName).map(m=>m.oldName));
  const removedClasses=oldClasses.filter(c=>!allowed.has(c)&&!renamedFrom.has(c));
  if(removedClasses.length){
    const lessons=DB.schedules.filter(sc=>removedClasses.includes(sc.className)).length;
    const advisors=DB.teachers.filter(t=>removedClasses.includes(cleanClassName(t.classAdvisor))).length;
    if(!confirm(`Kaldırılan sınıflar: ${removedClasses.join(', ')}\n\nBu sınıfların TÜM günlerdeki ${lessons} ders kaydı silinecek`+(advisors?`, ${advisors} öğretmenin sınıf rehberliği ataması kaldırılacak`:'')+`.\nÖnce mevcut verinin yedeği indirilecek. Devam edilsin mi?`)) return;
    downloadAutoBackup('sinif-silme-oncesi');
    DB.teachers.forEach(t=>{ if(removedClasses.includes(cleanClassName(t.classAdvisor))) t.classAdvisor=''; });
  }
  maps.forEach(m=>{
    if(m.oldName&&m.oldName!==m.className){
      DB.schedules.forEach(sc=>{ if(sc.className===m.oldName) sc.className=m.className; });
      DB.teachers.forEach(t=>{ if(cleanClassName(t.classAdvisor)===m.oldName) t.classAdvisor=m.className; });   // yeniden adlandırılan sınıfın rehberi de taşınır
    }
  });
  const preservedSchedules=[];
  maps.forEach(m=>{
    schoolHours().forEach(hour=>{
      if(classProgramCellEntries(m.row,hour)!==null) return;
      classProgramSlotItems(m.className,day,hour).forEach(s=>preservedSchedules.push({...s}));
    });
  });
  DB.schedules=DB.schedules.filter(s=>!(oldSet.has(s.className)&&!allowed.has(s.className)));
  // Yönetilen sınıfların seçili gündeki kayıtları yeniden yazılır
  DB.schedules=DB.schedules.filter(s=>!(allowed.has(s.className)&&s.day===day));
  maps.forEach(m=>{
    schoolHours().forEach(hour=>{
      const entries=classProgramCellEntries(m.row,hour);
      if(!entries) return;
      const time=lessonTimeByHour(hour);
      entries.forEach(e=>DB.schedules.push({id:uid('s'),teacherId:e.teacherId,className:m.className,subject:normalizeSubjectName(e.subject, e.teacherId),day,hour,startTime:time?.start||'',endTime:time?.end||'',note:''}));
    });
  });
  DB.schedules.push(...preservedSchedules);
  DB.settings.classes=sortedClassList(classNames);
  saveDB();
  renderAll();
  showToast('Ders programı hızlı düzenleme kaydedildi.','success');
}

/* ── Dersler ve Kısaltmalar ───────────────────────────────────
   Liste ders programından ve öğretmenlerin "verdiği dersler" alanından otomatik çıkarılır.
   Sistemde kullanılmayan dersler listede gösterilmez ve Kaydet ile kalıcı olarak kaldırılır.
   Kısaltmalar birbirinden ayırt edilebilir (benzersiz) olmalıdır. */
function usedSubjectCounts(){
  const map=new Map();
  const add=(raw,teacherId,hours)=>{
    const name=normalizeSubjectName(raw,teacherId), key=plainKey(name);
    if(!key) return;
    const item=map.get(key)||{name,hours:0};
    item.hours+=hours;
    map.set(key,item);
  };
  DB.schedules.forEach(sc=>add(sc.subject,sc.teacherId,1));
  DB.teachers.forEach(t=>(t.subjects||[]).forEach(x=>add(x,t.id,0)));
  return map;
}
function usedSubjectNames(){ return [...usedSubjectCounts().values()].map(x=>x.name); }

function buildSubjectSettings(){
  const stored=new Map(subjectSettings().map(x=>[x.key||plainKey(x.name),x]));
  const used=usedSubjectCounts();
  const usedCodes=new Set();
  const items=[...used.entries()].sort((a,b)=>a[1].name.localeCompare(b[1].name,'tr')).map(([key,u])=>{
    const saved=stored.get(key);
    const code=uniqueSubjectCode(u.name,usedCodes,saved?.code||'');
    usedCodes.add(code);
    return {name:u.name,code,hours:u.hours};
  });
  const unused=[...stored.keys()].filter(k=>!used.has(k)).length;
  const rows=items.map((item,i)=>subjectSettingsRow(item,i)).join('');
  return `<div class="settings-editor settings-centered"><div class="settings-editor-toolbar no-print"><button class="btn btn-sm btn-outline-secondary" onclick="addSubjectSettingsRow()"><i class="fas fa-plus me-1"></i>Ders Ekle</button><button class="btn btn-sm btn-outline-secondary" onclick="autoFixSubjectCodes()"><i class="fas fa-wand-magic-sparkles me-1"></i>Kısaltmaları Düzenle</button><button class="btn btn-sm btn-primary" onclick="saveSubjectSettings()"><i class="fas fa-floppy-disk me-1"></i>Kaydet</button></div>
    <div class="settings-editor-body"><p class="text-muted small">Ders listesi <strong>ders programından otomatik</strong> alınır; çarşaf ve özetlerde görünen kısaltmalar burada belirlenir. Her kısaltma benzersiz olmalıdır.${unused?` <span class="settings-note-warn"><i class="fas fa-broom me-1"></i>Sistemde kullanılmayan ${unused} ders listede yok; <strong>Kaydet</strong> ile kalıcı olarak kaldırılır.</span>`:''}</p>
    <div id="subjectSettingsBody" class="settings-rows">${rows||'<div class="empty-state"><span>Ders programında ders bulunmuyor. "Ders Ekle" ile elle ekleyebilirsiniz.</span></div>'}</div></div></div>`;
}

function subjectSettingsRow(item,index){
  return `<div class="settings-row subject-settings-row" data-row="${index}" data-original="${escapeHtml(item.name||'')}"><div class="settings-row-field settings-row-grow"><label class="settings-row-label">Ders</label><input class="form-control form-control-sm subject-name-input" value="${escapeHtml(item.name||'')}" placeholder="Ders adı"></div><div class="settings-row-field settings-row-code"><label class="settings-row-label">Kısaltma</label><input class="form-control form-control-sm subject-code-input" value="${escapeHtml(item.code||'')}" placeholder="Kod" maxlength="10" oninput="markDuplicateSubjectCodes()"></div>${item.hours!=null?`<span class="settings-row-meta" title="Haftalık ders saati">${item.hours} saat</span>`:''}<button class="btn btn-sm btn-outline-danger settings-row-del no-print" onclick="removeSubjectRow(this)" aria-label="Sil"><i class="fas fa-trash"></i><span class="d-none d-sm-inline ms-1">Sil</span></button></div>`;
}

// Programda kullanılan ders silinemez (silinse bile bir sonraki açılışta programdan geri gelirdi);
// adı değiştirilerek başka bir derse çevrilebilir. Yalnızca öğretmen kartında yazılı dersler silinebilir.
function removeSubjectRow(btn){
  if(!requireSettingsAdmin()) return;
  const row=btn.closest('.settings-row');
  const name=(row.querySelector('.subject-name-input').value||row.dataset.original||'').trim();
  const info=usedSubjectCounts().get(plainKey(row.dataset.original||name));
  if(info&&info.hours>0){
    showToast(`"${info.name}" dersi programda ${info.hours} saat kullanılıyor, silinemez. Adını değiştirerek başka bir derse çevirebilir veya önce programdan kaldırabilirsiniz.`,'warning',8000);
    return;
  }
  const teachers=info?DB.teachers.filter(t=>(t.subjects||[]).some(x=>plainKey(normalizeSubjectName(x,t.id))===plainKey(info.name))).length:0;
  const msg=teachers?`"${name}" ${teachers} öğretmenin "verdiği dersler" listesinde de var; Kaydet ile oradan da kaldırılır. Devam edilsin mi?`:'Bu ders kaldırılacak. Kaydetmeden kesinleşmez.';
  if(confirm(msg)) row.remove();
}

function addSubjectSettingsRow(){
  if(!requireSettingsAdmin()) return;
  const body=getEl('subjectSettingsBody');
  body.querySelector('.empty-state')?.remove();
  body.insertAdjacentHTML('beforeend',subjectSettingsRow({name:'',code:'',hours:null},Date.now()));
  body.lastElementChild?.querySelector('input')?.focus();
}

function markDuplicateSubjectCodes(){
  const inputs=[...document.querySelectorAll('#subjectSettingsBody .subject-code-input')];
  const count=new Map();
  inputs.forEach(i=>{ const k=i.value.trim().toLocaleUpperCase('tr-TR'); if(k) count.set(k,(count.get(k)||0)+1); });
  inputs.forEach(i=>{ const k=i.value.trim().toLocaleUpperCase('tr-TR'); i.classList.toggle('is-invalid',!!k&&count.get(k)>1); });
}

// Tüm kısaltmaları benzersiz ve anlaşılır olacak şekilde yeniden üretir (çakışanlar uzatılır)
function autoFixSubjectCodes(){
  if(!requireSettingsAdmin()) return;
  const rows=[...document.querySelectorAll('#subjectSettingsBody .subject-settings-row')];
  const used=new Set();
  rows.forEach(row=>{
    const name=row.querySelector('.subject-name-input').value.trim();
    const input=row.querySelector('.subject-code-input');
    if(!name) return;
    const cur=input.value.trim().toLocaleUpperCase('tr-TR');
    const code=uniqueSubjectCode(name,used,cur);
    input.value=code; used.add(code);
  });
  markDuplicateSubjectCodes();
  showToast('Kısaltmalar benzersiz olacak şekilde düzenlendi. Kaydetmeyi unutmayın.','info',4000);
}

function saveSubjectSettings(){
  if(!requireSettingsAdmin()) return;
  const rows=[...document.querySelectorAll('#subjectSettingsBody .subject-settings-row')];
  const subjects=[], keys=new Set(), codes=new Map();
  for(const row of rows){
    const name=row.querySelector('.subject-name-input').value.replace(/\s+/g,' ').trim();
    const code=row.querySelector('.subject-code-input').value.replace(/\s+/g,' ').trim().toLocaleUpperCase('tr-TR');
    if(!name) continue;
    const key=plainKey(name);
    if(keys.has(key)){ showToast(`"${name}" iki kez yazılmış.`,'warning'); return; }
    keys.add(key);
    const finalCode=code||subjectCode(name);
    if(codes.has(finalCode)){ showToast(`"${finalCode}" kısaltması hem "${codes.get(finalCode)}" hem "${name}" için kullanılmış. "Kısaltmaları Düzenle" ile düzeltin.`,'warning',6000); markDuplicateSubjectCodes(); return; }
    codes.set(finalCode,name);
    subjects.push({name,code:finalCode});
  }
  if(!subjects.length){ showToast('En az bir ders tanımlı olmalı.','warning'); return; }
  // Yeniden adlandırılan dersler program, öğretmen kartı ve ortak çiftlere yansıtılır
  const renames=new Map(), keepKeys=new Set(subjects.map(x=>plainKey(x.name)));
  rows.forEach(row=>{
    const original=(row.dataset.original||'').trim(), name=row.querySelector('.subject-name-input').value.replace(/\s+/g,' ').trim();
    if(original&&name&&plainKey(original)!==plainKey(name)) renames.set(plainKey(original),name);
    else if(original&&name&&original!==name) renames.set(plainKey(original),name);   // yalnızca büyük/küçük harf farkı
  });
  const used=usedSubjectCounts();
  const rowKeys=new Set(rows.map(r=>plainKey(r.dataset.original||'')).filter(Boolean));
  const dropped=[...used.keys()].filter(k=>!keepKeys.has(k)&&!rowKeys.has(k)&&!renames.has(k));
  const mapSubject=(raw,teacherId)=>{ const key=plainKey(normalizeSubjectName(raw,teacherId)); return renames.get(key)||raw; };
  const stillUsed=dropped.filter(k=>(used.get(k)?.hours||0)>0);
  if(stillUsed.length){ showToast(`"${used.get(stillUsed[0]).name}" dersi programda kullanılıyor, listeden çıkarılamaz. Adını değiştirerek başka bir derse çevirebilirsiniz.`,'warning',7000); return; }
  if(renames.size){
    DB.schedules.forEach(sc=>{ sc.subject=mapSubject(sc.subject,sc.teacherId); });
    DB.teachers.forEach(t=>{ t.subjects=(t.subjects||[]).map(x=>mapSubject(x,t.id)); });
    DB.settings.sharedLessonPairs=(DB.settings.sharedLessonPairs||[]).map(pair=>pair.map(x=>renames.get(plainKey(x))||x));
  }
  if(dropped.length) DB.teachers.forEach(t=>{ t.subjects=(t.subjects||[]).filter(x=>!dropped.includes(plainKey(normalizeSubjectName(x,t.id)))); });
  DB.settings.subjects=subjects;
  SUBJECT_SETTINGS_RUNTIME=normalizeSubjectSettings(subjects).map(s=>({...s,key:plainKey(s.name)}));
  saveDB();
  renderAll();
  showToast('Ders ve kısaltma listesi kaydedildi.','success');
}

/* ── Ortak Ders Çiftleri ──────────────────────────────────────
   Aynı sınıfta aynı saatte birlikte işlenen ders çiftleri (ör. Müzik + Resim). Çakışma uyarısı üretmez.
   Ders Programı Hızlı Düzenleme'de bir hücreye "Ortak" ekleyerek bu çiftler yerleştirilir. */
function sharedSubjectOptions(selected=''){
  const subjects=subjectSettings().sort((a,b)=>a.name.localeCompare(b.name,'tr'));
  const key=plainKey(selected);
  // Çifte kayıtlı olup ders listesinde (henüz) bulunmayan ders de seçili kalsın; aksi halde Kaydet o satırı boş sayardı
  const extra=selected&&!subjects.some(x=>plainKey(x.name)===key)?`<option value="${escapeHtml(selected)}" selected>${escapeHtml(selected)} (derslerde yok)</option>`:'';
  return '<option value="">— Ders seçin —</option>'+extra+subjects.map(x=>`<option value="${escapeHtml(x.name)}"${plainKey(x.name)===key?' selected':''}>${escapeHtml(x.name)}</option>`).join('');
}

function buildSharedLessonSettings(){
  const pairs=(DB.settings.sharedLessonPairs||[]);
  const rows=pairs.map((pair,i)=>sharedLessonRow(pair,i)).join('');
  return `<div class="settings-editor settings-centered"><div class="settings-editor-toolbar no-print"><button class="btn btn-sm btn-outline-secondary" onclick="addSharedLessonRow()"><i class="fas fa-plus me-1"></i>Çift Ekle</button><button class="btn btn-sm btn-primary" onclick="saveSharedLessonSettings()"><i class="fas fa-floppy-disk me-1"></i>Kaydet</button></div>
    <div class="settings-editor-body"><p class="text-muted small">Aynı sınıfta aynı saatte birlikte işlenen ders çiftleri. Bu çiftler çakışma uyarısı üretmez. Satırı silip <strong>Kaydet</strong>'e bastığınızda kalıcı olarak kaldırılır.</p>
    <div id="sharedLessonBody" class="settings-rows">${rows||'<div id="sharedLessonEmpty" class="empty-state"><span>Henüz ortak ders çifti yok.</span></div>'}</div></div></div>`;
}

function sharedLessonRow(pair,index){
  return `<div class="settings-row shared-lesson-row" data-row="${index}"><div class="settings-row-field settings-row-grow"><select class="form-select form-select-sm shared-subject-1">${sharedSubjectOptions(pair[0]||'')}</select></div><span class="settings-row-plus">+</span><div class="settings-row-field settings-row-grow"><select class="form-select form-select-sm shared-subject-2">${sharedSubjectOptions(pair[1]||'')}</select></div><button class="btn btn-sm btn-outline-danger settings-row-del no-print" onclick="removeSettingsRow(this)" aria-label="Sil"><i class="fas fa-trash"></i><span class="d-none d-sm-inline ms-1">Sil</span></button></div>`;
}

function addSharedLessonRow(){
  if(!requireSettingsAdmin()) return;
  const body=getEl('sharedLessonBody');
  getEl('sharedLessonEmpty')?.remove();
  body.insertAdjacentHTML('beforeend',sharedLessonRow(['',''],Date.now()));
}

function saveSharedLessonSettings(){
  if(!requireSettingsAdmin()) return;
  const rows=[...document.querySelectorAll('#sharedLessonBody .shared-lesson-row')];
  const pairs=[], seen=new Set();
  for(const row of rows){
    const a=row.querySelector('.shared-subject-1').value.trim();
    const b=row.querySelector('.shared-subject-2').value.trim();
    if(!a||!b){ showToast('Her çiftin iki dersi de dolu olmalı.','warning'); return; }
    if(plainKey(a)===plainKey(b)){ showToast('Aynı ders iki kez yazılamaz.','warning'); return; }
    const key=[plainKey(a),plainKey(b)].sort().join('__');
    if(seen.has(key)){ showToast(`"${a} + ${b}" çifti iki kez yazılmış.`,'warning'); return; }
    seen.add(key);
    pairs.push([a,b]);
  }
  DB.settings.sharedLessonPairs=pairs;
  saveDB();
  renderSettings();
  showToast(`Ortak ders çiftleri kaydedildi (${DB.settings.sharedLessonPairs.length} çift).`,'success');
}

// Bir ders çifti ortak ders olarak tanımlı mı?
function isSharedPairDefined(a,b){
  const key=[plainKey(a),plainKey(b)].sort().join('__');
  return (DB.settings.sharedLessonPairs||[]).some(p=>[plainKey(p[0]),plainKey(p[1])].sort().join('__')===key);
}

function teacherSelectOptions(selected='', emptyLabel='Seçiniz'){
  const teachers=sortedTeachers();
  return `<option value="">${emptyLabel}</option>`+teachers.map(t=>`<option value="${t.id}" ${t.id===selected?'selected':''}>${escapeHtml(teacherName(t))}</option>`).join('');
}

/* ─────────────────────────────────────────────────
   Öğretmen İçe Aktarma Sihirbazı
───────────────────────────────────────────────── */

let _tiExcelData  = [];   // parse edilen satırlar
let _tiHeaders    = [];   // Excel başlıkları
let _tiWizardStep = 0;    // 0 = zorunlu alanlar, 1 = ek alanlar
let _tiPendingData = null; // önizleme verisi

// Sistem alanı map: key → { label, header (tahmin için), fieldKey (teacher objesindeki alan adı) }
const TI_SYSTEM_FIELDS = [
  { key:'classAdvisor', label:'Sınıf Rehber Öğretmenliği', header:'SINIFI',        fieldKey:'classAdvisor' },
  { key:'club',         label:'Kulüp',         header:'KULÜP',         fieldKey:'club' },
  { key:'project',      label:'Proje',         header:'PROJE',         fieldKey:'project' },
  { key:'freeDay',      label:'Boş Gün',       header:'BOŞ GÜN',       fieldKey:'freeDay' },
  { key:'dutyDay',      label:'Nöbet Günü',    header:'NÖBET GÜNÜ',    fieldKey:'dutyDay' },
  { key:'dutyPlace',    label:'Nöbet Yeri',    header:'NÖBET YERİ',    fieldKey:'dutyPlace' },
];

function importTeacherFile(e){
  if(!requireSettingsAdmin()){ e.target.value=''; return; }
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  if(!window.XLSX){
    showToast('Excel içe aktarma için XLSX kütüphanesi gerekir.','warning',6000);
    e.target.value = ''; return;
  }
  if(!/\.(xlsx|xls|xlsm|csv)$/i.test(f.name)){
    showToast('Sadece Excel/CSV dosyaları yüklenebilir.','error');
    e.target.value = ''; return;
  }
  showBusyState('Öğretmen dosyası okunuyor','Başlıklar ve kayıtlar hazırlanıyor.');
  const r = new FileReader();
  r.onerror = () => { hideBusyState(); showImportResult('Dosya okunamadı',['Öğretmen dosyasını yeniden seçin.'],'danger'); e.target.value = ''; };
  r.onload = ev => {
    try {
      const wb = XLSX.read(new Uint8Array(ev.target.result), {type:'array', raw:false});
      let sheet = null;
      for(const sn of wb.SheetNames){ const s = wb.Sheets[sn]; if(s && s['!ref']){ sheet = s; break; } }
      if(!sheet) throw new Error('Dosyada dolu sayfa bulunamadı.');
      _tiExcelData = XLSX.utils.sheet_to_json(sheet, {defval:'', raw:false});
      if(!_tiExcelData.length) throw new Error('Sayfada veri satırı bulunamadı.');
      const range = XLSX.utils.decode_range(sheet['!ref']);
      _tiHeaders = [];
      for(let C = range.s.c; C <= range.e.c; C++){
        const cell = sheet[XLSX.utils.encode_cell({c:C, r:range.s.r})];
        if(cell && cell.v !== undefined && String(cell.v).trim() !== '')
          _tiHeaders.push(String(cell.v).trim());
      }
      if(!_tiHeaders.length) throw new Error('Başlık satırı okunamadı.');
      _tiWizardStep = 0;
      _tiRenderWizardStep();
      hideBusyState();
      bootstrap.Modal.getOrCreateInstance(getEl('teacherImportWizardModal')).show();
    } catch(err){
      hideBusyState();
      showImportResult('Öğretmen dosyası okunamadı',[err.message || 'Bilinmeyen hata'],'danger');
    }
    e.target.value = '';
  };
  r.readAsArrayBuffer(f);
}

// Ortak yardımcı: başlık tahmin eder
/* ── Sütun eşleştirme (üç içe aktarma sihirbazı için ortak) ───────────
   1) Başlık adı eşanlamlılardan biriyle BİREBİR eşleşirse o sütun seçilir (büyük/küçük harf ve boşluk önemsiz)
   2) Bulunamazsa yalnızca uzun adlar (5+ karakter) için "içerir" araması yapılır;
      kısa adlar ("DERS", "AD") yanlışlıkla "Ders Saati" gibi başka sütuna bağlanmaz. */
const IMPORT_GUESS_ALIASES={
  'ÖĞRETMEN NO':['ÖĞRETMEN NO','ÖĞRETMEN NUMARASI','NO'],
  'SINIFI':['SINIFI','SINIF','SINIF REHBER ÖĞRETMENLİĞİ','SINIF ÖĞRETMENLİĞİ'],
  'KULÜP':['KULÜP','KULÜBÜ'],
  'PROJE':['PROJE','PROJESİ'],
  'ADI':['ADI','AD'],
  'SOYADI':['SOYADI','SOYAD'],
  'BRANŞI':['BRANŞI','BRANŞ'],
  'ROLÜ':['ROLÜ','ROL'],
  'SINIF':['SINIF'],
  'GÜN':['GÜN'],
  'DERS':['DERS','DERS ADI'],
  'DERS SAATİ':['DERS SAATİ','SAAT','DERS SAAT'],
  'BAŞLANGIÇ':['BAŞLANGIÇ','BAŞLANGIÇ SAATİ','BAŞLANGIÇ TARİHİ'],
  'BİTİŞ':['BİTİŞ','BİTİŞ SAATİ','BİTİŞ TARİHİ'],
  'NOT':['NOT','AÇIKLAMA']
};
function guessImportColumn(headers,...labels){
  const norm=x=>String(x).toLocaleLowerCase('tr-TR').replace(/[\s\.\:\-_]+/g,'');
  const wanted=labels.flatMap(l=>IMPORT_GUESS_ALIASES[l]||[l]).map(norm);
  for(const w of wanted){ const hit=headers.find(col=>norm(col)===w); if(hit) return hit; }
  for(const w of wanted){ if(w.length>5){ const hit=headers.find(col=>norm(col).includes(w)); if(hit) return hit; } }
  return '';
}
// Aynı sütun iki alana seçilmişse uyarı metni döndürür
function duplicateColumnMessage(pairs){
  const used=new Map();
  for(const [label,col] of pairs.filter(x=>x[1])){
    if(used.has(col)) return `"${col}" sütunu hem "${used.get(col)}" hem "${label}" için seçilmiş. Her alan için ayrı sütun seçin.`;
    used.set(col,label);
  }
  return '';
}
function importMappingHtml(pairs){
  const chips=pairs.filter(x=>x[1]).map(([label,col])=>`<span class="soft-chip"><strong>${escapeHtml(label)}</strong> ← ${escapeHtml(col)}</span>`).join('');
  return `<div class="mt-3"><div class="small text-muted mb-1">Sütun eşleştirmesi</div><div class="chip-wrap">${chips}</div></div>`;
}

function _tiGuess(label){ return guessImportColumn(_tiHeaders,label); }

function _tiColOpts(selected='', allowEmpty=false){
  let html = allowEmpty ? '<option value="">— Boş Geç —</option>' : '<option value="">— Sütun Seçin —</option>';
  _tiHeaders.forEach(col => {
    const sel = selected && col.toLocaleLowerCase('tr-TR') === selected.toLocaleLowerCase('tr-TR');
    html += `<option value="${escapeHtml(col)}" ${sel?'selected':''}>${escapeHtml(col)}</option>`;
  });
  return html;
}

// Adım geçişlerinde zorunlu alan seçimlerini sakla
let _tiStep1Saved = {};
function _tiSaveStep1(){
  _tiStep1Saved = {
    no:     getEl('tiColNo')?.value     || '',
    first:  getEl('tiColFirst')?.value  || '',
    last:   getEl('tiColLast')?.value   || '',
    branch: getEl('tiColBranch')?.value || '',
    role:   getEl('tiColRole')?.value   || '',
  };
}

const TI_WIZ_STEPS = [
  { title:'1. Zorunlu Alanlar' },
  { title:'2. Ek Alanlar' },
];

function _tiRenderWizardStep(){
  const step = _tiWizardStep;
  const progHtml = `<div class="ti-wizard-progress">
    <div class="ti-wizard-step-row">
      ${TI_WIZ_STEPS.map((s,i)=>`<div class="ti-wizard-step-label ${i===step?'is-active':i<step?'is-complete':''}">${i<step?'✓ ':''}${s.title}</div>`).join('')}
    </div>
    <div class="progress ti-prog-bar-wrap"><div class="progress-bar ti-prog-bar" style="width:${Math.round(((step+1)/TI_WIZ_STEPS.length)*100)}%"></div></div>
  </div>`;

  let stepHtml = '';

  if(step === 0){
    // ── Adım 1: Zorunlu Alanlar ──
    const s = _tiStep1Saved;
    stepHtml = `
      <div class="ti-section">
        <div class="ti-section-head"><i class="fas fa-lock me-1"></i> Zorunlu Alanlar</div>
        <div class="ti-field-row">
          <label class="ti-field-label">Öğretmen No <span class="text-muted small">(isteğe bağlı)</span></label>
          <select id="tiColNo" class="form-select form-select-sm">${_tiColOpts(s.no||_tiGuess('ÖĞRETMEN NO'), true)}</select>
        </div>
        <p class="text-muted small mb-2">Numara doluysa o numaralı öğretmen güncellenir. Boşsa yeni öğretmen eklenir ve sıradaki numarayı alır.</p>
        <div class="ti-field-row">
          <label class="ti-field-label">Adı <span class="text-danger">*</span></label>
          <select id="tiColFirst" class="form-select form-select-sm">${_tiColOpts(s.first||_tiGuess('ADI'))}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Soyadı <span class="text-danger">*</span></label>
          <select id="tiColLast" class="form-select form-select-sm">${_tiColOpts(s.last||_tiGuess('SOYADI'))}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Branşı <span class="text-danger">*</span></label>
          <select id="tiColBranch" class="form-select form-select-sm">${_tiColOpts(s.branch||_tiGuess('BRANŞI'))}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Rolü <span class="text-muted small">(isteğe bağlı)</span></label>
          <select id="tiColRole" class="form-select form-select-sm">${_tiColOpts(s.role||_tiGuess('ROLÜ'), true)}</select>
        </div>
      </div>`;
  } else {
    // ── Adım 2: Ek Alanlar ──
    stepHtml = `
      <div class="ti-section">
        <div class="ti-section-head d-flex align-items-center justify-content-between">
          <span><i class="fas fa-sliders-h me-1"></i> Ek Alanlar <span class="ti-section-sub">İsteğe bağlı — profil kartına eklenir</span></span>
          <button class="btn btn-sm btn-outline-primary" onclick="tiAddExtraRow()"><i class="fas fa-plus me-1"></i>Alan Ekle</button>
        </div>
        <div id="tiExtraContainer"></div>
        <p class="text-muted small ti-extra-hint">Her satırda soldan Excel sütununu seçin, sağa profilde görünecek adı yazın.</p>
      </div>`;
  }

  getEl('teacherImportWizardBody').innerHTML = progHtml + stepHtml;

  // Adım 2'deyse önceki satırları geri yükle
  if(step === 1){
    (_tiExtraRows || []).forEach(r => tiAddExtraRow(r.col, r.label));
    if(!(_tiExtraRows||[]).length){
      // Sistem alanlarından tahmin ederek başlangıç satırları ekle
      TI_SYSTEM_FIELDS.forEach(def => {
        const col = _tiGuess(def.header);
        if(col) tiAddExtraRow(col, def.label);
      });
    }
  }

  // Footer
  const btnBack = step > 0
    ? `<button type="button" class="btn btn-outline-secondary" onclick="tiWizardNav(-1)"><i class="fas fa-arrow-left me-1"></i>Geri</button>`
    : `<button type="button" class="btn btn-outline-secondary" onclick="cancelTeacherImport()">İptal</button>`;
  const btnNext = step < TI_WIZ_STEPS.length - 1
    ? `<button type="button" class="btn btn-primary ms-auto" onclick="tiWizardNav(1)">İleri <i class="fas fa-arrow-right ms-1"></i></button>`
    : `<button type="button" class="btn btn-primary ms-auto" onclick="processTeacherImport()">Önizle <i class="fas fa-eye ms-1"></i></button>`;

  getEl('teacherImportWizardFooter').innerHTML = btnBack + btnNext;
}

// Sihirbaz gezinme
let _tiExtraRows = []; // { col, label } — adım 2 satırları bellekte
function tiWizardNav(dir){
  if(_tiWizardStep === 0 && dir === 1){
    // Zorunlu alan kontrolü
    if(!getEl('tiColFirst')?.value)  { showToast('Adı sütununu seçin.','warning'); return; }
    if(!getEl('tiColLast')?.value)   { showToast('Soyadı sütununu seçin.','warning'); return; }
    if(!getEl('tiColBranch')?.value) { showToast('Branşı sütununu seçin.','warning'); return; }
    const dup=duplicateColumnMessage([['Öğretmen No',getEl('tiColNo')?.value],['Adı',getEl('tiColFirst').value],['Soyadı',getEl('tiColLast').value],['Branşı',getEl('tiColBranch').value],['Rolü',getEl('tiColRole')?.value]]);
    if(dup){ showToast(dup,'warning',8000); return; }
    _tiSaveStep1();
  }
  if(_tiWizardStep === 1 && dir === -1){
    // Adım 2'den geri gelirken mevcut satırları kaydet
    _tiSaveExtraRows();
  }
  _tiWizardStep = Math.max(0, Math.min(TI_WIZ_STEPS.length - 1, _tiWizardStep + dir));
  _tiRenderWizardStep();
}

function _tiSaveExtraRows(){
  _tiExtraRows = [];
  document.querySelectorAll('.ti-extra-row').forEach(row => {
    const col   = row.querySelector('.ti-extra-col')?.value  || '';
    const label = row.querySelector('.ti-extra-label-in')?.value.trim() || '';
    if(col || label) _tiExtraRows.push({col, label});
  });
}

// Satır ekle: sol = sütun dropdown, sağ = etiket text input
function tiAddExtraRow(selectedCol='', typedLabel=''){
  const container = getEl('tiExtraContainer');
  if(!container) return;
  const div = document.createElement('div');
  div.className = 'ti-extra-row';
  div.innerHTML = `
    <select class="form-select form-select-sm ti-extra-col">
      ${_tiColOpts(selectedCol, true)}
    </select>
    <i class="fas fa-arrow-right ti-extra-arrow"></i>
    <input type="text" class="form-control form-control-sm ti-extra-label-in" placeholder="Profilde görünecek ad (örn: Görev)" value="${escapeHtml(typedLabel)}">
    <button class="btn btn-sm btn-outline-danger ti-extra-remove" onclick="this.closest('.ti-extra-row').remove()" title="Kaldır"><i class="fas fa-times"></i></button>`;
  container.appendChild(div);
}

function processTeacherImport(){
  _tiSaveExtraRows();

  const colNo     = _tiStep1Saved.no;
  const colFirst  = _tiStep1Saved.first;
  const colLast   = _tiStep1Saved.last;
  const colBranch = _tiStep1Saved.branch;
  const colRole   = _tiStep1Saved.role;

  // Ek alan eşlemeleri: { col, label, fieldKey (sistem alanı varsa), isExtra (serbest ise) }
  const extraMappings = _tiExtraRows.filter(r => r.col && r.label).map(r => {
    const sys = TI_SYSTEM_FIELDS.find(f => f.label === r.label || f.header === r.label.toLocaleUpperCase('tr-TR'));
    return { col: r.col, label: r.label, fieldKey: sys ? sys.fieldKey : null };
  });

  const toAdd = [], toUpdate = [], updateOldIds = [], errRows = [];
  const noSeen = new Set(), nameSeen = new Set();
  // Numarası verilmeyen yeni öğretmenler: dosyadaki ve sistemdeki en büyük numaradan sonraki sıra
  let nextNo = nextTeacherNo() - 1;
  if(colNo) _tiExcelData.forEach(row => { nextNo = Math.max(nextNo, teacherNoValue(row[colNo])); });
  nextNo++;

  _tiExcelData.forEach((row, idx) => {
    const rowNum = idx + 2;
    const rawNo     = colNo ? String(row[colNo] || '').trim() : '';
    const firstName = String(row[colFirst] || '').trim();
    const lastName  = String(row[colLast]  || '').trim();
    const branch    = String(row[colBranch]|| '').trim();

    if(!firstName)           { errRows.push({rowNum, reason:'Adı boş'}); return; }
    if(!lastName)            { errRows.push({rowNum, reason:'Soyadı boş'}); return; }
    if(!branch)              { errRows.push({rowNum, reason:'Branşı boş'}); return; }

    let no = 0;
    if(rawNo){
      no = teacherNoValue(rawNo);
      if(!no)                { errRows.push({rowNum, reason:`Öğretmen No geçersiz (${rawNo}) — pozitif tam sayı olmalı`}); return; }
      if(noSeen.has(no))     { errRows.push({rowNum, reason:'Aynı Öğretmen No iki kez'}); return; }
      noSeen.add(no);
    }
    const existing = no ? teacherByNo(no) : null;
    if(!no){
      // Numarasız satır = yeni öğretmen. Aynı adlı kayıt varsa mükerrer eklemeyi önle.
      const nameKey = plainKey(`${firstName} ${lastName}`);
      if(nameSeen.has(nameKey)) { errRows.push({rowNum, reason:'Aynı ad soyad dosyada iki kez (numara yazın)'}); return; }
      if(DB.teachers.some(t => plainKey(teacherName(t)) === nameKey)) { errRows.push({rowNum, reason:'Bu adlı öğretmen zaten kayıtlı — güncellemek için Öğretmen No yazın'}); return; }
      nameSeen.add(nameKey);
      no = nextNo++;
    }

    const rec = {
      classAdvisor:'', club:'', project:'',
      freeDay:'', dutyDay:'', dutyPlace:'', scheduleNote:'',
      ...(existing || {}),
      id: existing ? existing.id : teacherIdForNo(no), no, firstName, lastName,
      branch: typeof normalizeBranchName === 'function' ? normalizeBranchName(branch) : branch,
      extraFields: { ...(existing?.extraFields || {}) },
    };

    // Rol: Excel sütunundan oku; boşsa mevcut kaydı koru, o da yoksa varsayılan
    if(colRole){
      const rawRole = String(row[colRole] || '').trim();
      if(rawRole) rec.role = rawRole;
    }
    if(!rec.role) rec.role = 'Öğretmen';

    // Ek alanları uygula
    extraMappings.forEach(m => {
      const val = String(row[m.col] || '').trim();
      if(!val) return;
      if(m.fieldKey === 'classAdvisor') rec.classAdvisor = cleanClassName(val);
      else if(m.fieldKey)               rec[m.fieldKey]  = val;
      else                              rec.extraFields[m.label] = val; // serbest alan
    });

    if(existing){
      toUpdate.push(rec);
      updateOldIds.push(existing.id);
    }else toAdd.push(rec);
  });

  _tiPendingData = { toAdd, toUpdate, updateOldIds, errRows, extraMappings };

  // ── Önizleme ──
  let html = `<div class="ti-preview-summary">
    <div class="ti-preview-box ti-preview-add"><strong>${toAdd.length}</strong><span>Yeni Kayıt</span></div>
    <div class="ti-preview-box ti-preview-upd"><strong>${toUpdate.length}</strong><span>Güncellenecek</span></div>
    <div class="ti-preview-box ti-preview-err"><strong>${errRows.length}</strong><span>Hatalı Satır</span></div>
  </div>`;

  if(toAdd.length + toUpdate.length === 0){
    html += `<div class="alert alert-warning mt-3">İçe aktarılacak geçerli kayıt bulunamadı.</div>`;
  } else {
    const preview = [...toAdd, ...toUpdate].slice(0, 10);
    const extraHeads = extraMappings.map(m => `<th>${escapeHtml(m.label)}</th>`).join('');
    const rows = preview.map(t => {
      const isUpd = toUpdate.includes(t);
      const badge = isUpd ? '<span class="ti-badge-upd">Güncelle</span>' : '<span class="ti-badge-add">Yeni</span>';
      const extras = extraMappings.map(m => {
        const val = m.fieldKey ? (t[m.fieldKey]||'') : (t.extraFields?.[m.label]||'');
        return `<td>${escapeHtml(String(val))}</td>`;
      }).join('');
      return `<tr><td>${badge}</td><td>${escapeHtml(String(t.no))}</td><td>${escapeHtml(t.firstName)} ${escapeHtml(t.lastName)}</td><td>${escapeHtml(t.branch)}</td><td>${escapeHtml(t.role||'Öğretmen')}</td>${extras}</tr>`;
    }).join('');
    html += `<div class="table-responsive mt-3"><table class="table table-sm table-hover mb-0">
      <thead><tr><th>Durum</th><th>No</th><th>Ad Soyad</th><th>Branş</th><th>Rolü</th>${extraHeads}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
    if(toAdd.length + toUpdate.length > 10)
      html += `<p class="text-muted small mt-2">İlk 10 kayıt gösteriliyor; toplamda ${toAdd.length + toUpdate.length} kayıt işlenecek.</p>`;
  }

  if(errRows.length){
    html += `<div class="table-responsive mt-3"><table class="table table-sm mb-0">
      <thead><tr><th>Satır</th><th>Hata</th></tr></thead>
      <tbody>${errRows.map(e=>`<tr><td><strong>${escapeHtml(String(e.rowNum))}</strong></td><td class="text-danger">${escapeHtml(e.reason)}</td></tr>`).join('')}</tbody>
    </table></div>`;
  }

  html += importMappingHtml([['Öğretmen No',colNo],['Adı',colFirst],['Soyadı',colLast],['Branşı',colBranch],['Rolü',colRole],...extraMappings.map(m=>[m.label,m.col])]);
  getEl('teacherImportPreviewBody').innerHTML = html;
  bootstrap.Modal.getOrCreateInstance(getEl('teacherImportWizardModal')).hide();
  bootstrap.Modal.getOrCreateInstance(getEl('teacherImportPreviewModal')).show();
}

function confirmTeacherImport(){
  if(!requireSettingsAdmin()) return;
  if(!_tiPendingData){ cancelTeacherImport(); return; }
  const { toAdd, toUpdate, updateOldIds=[] } = _tiPendingData;
  showBusyState('Öğretmen kayıtları işleniyor','Yeni ve güncellenecek kayıtlar kaydediliyor.');

  toUpdate.forEach((rec,index) => {
    const oldId=updateOldIds[index]||'';
    if(oldId&&oldId!==rec.id){
      DB.schedules.forEach(s=>{ if(s.teacherId===oldId) s.teacherId=rec.id; });
      (DB.tasks||[]).forEach(task=>{ if(task.teacherId===oldId) task.teacherId=rec.id; });
      if(typeof selectedTeacherId!=='undefined'&&selectedTeacherId===oldId) selectedTeacherId=rec.id;
    }
    const idx = DB.teachers.findIndex(t => t.id === oldId || t.id === rec.id);
    if(idx >= 0) DB.teachers[idx] = rec;
    else DB.teachers.push(rec);
  });
  toAdd.forEach(rec => DB.teachers.push(rec));

  saveDB();
  renderAll();
  cancelTeacherImport();
  showImportResult('Öğretmen içe aktarma tamamlandı',[`${toAdd.length} yeni kayıt`, `${toUpdate.length} güncelleme`], 'success');
}

function cancelTeacherImport(){
  _tiPendingData  = null;
  _tiExcelData    = [];
  _tiHeaders      = [];
  _tiExtraRows    = [];
  _tiStep1Saved   = {};
  _tiWizardStep   = 0;
  bootstrap.Modal.getOrCreateInstance(getEl('teacherImportWizardModal')).hide();
  bootstrap.Modal.getOrCreateInstance(getEl('teacherImportPreviewModal')).hide();
}

function backToTeacherImportWizard(){
  bootstrap.Modal.getOrCreateInstance(getEl('teacherImportPreviewModal')).hide();
  _tiWizardStep = 1;
  _tiRenderWizardStep();
  bootstrap.Modal.getOrCreateInstance(getEl('teacherImportWizardModal')).show();
}
function downloadTeacherTemplate(){
  if(!window.XLSX){ showToast('Şablon üretmek için XLSX kütüphanesi gerekir.','warning'); return; }
  const header=['ÖĞRETMEN NO','ADI','SOYADI','BRANŞI','SINIF REHBER ÖĞRETMENLİĞİ','KULÜP','PROJE','BOŞ GÜN','NÖBET GÜNÜ','NÖBET YERİ'];
  const rows=[
    [1,'Ayşe','YILMAZ','Matematik','9A','Satranç','','Cuma','Salı','Bahçe'],
    ['','Mehmet','DEMİR','Fizik','','','TÜBİTAK 4006','','','']
  ];
  const ws=XLSX.utils.aoa_to_sheet([header,...rows]);
  ws['!cols']=[13,14,14,18,8,18,18,10,12,14].map(w=>({wch:w}));
  const help=XLSX.utils.aoa_to_sheet([
    ['Alan','Açıklama'],
    ['ÖĞRETMEN NO','İsteğe bağlı. Doluysa o numaralı öğretmen güncellenir; boşsa yeni öğretmen eklenir ve sıradaki numara verilir.'],
    ['ADI / SOYADI / BRANŞI','Zorunlu.'],
    ['SINIF REHBER ÖĞRETMENLİĞİ','Rehber öğretmen olduğu sınıf (örn. 10B).'],
    ['KULÜP / PROJE','Birden fazlaysa virgülle ayırın.'],
    ['BOŞ GÜN / NÖBET GÜNÜ','Ayarlar > Günler bölümündeki gün adlarından biri.']
  ]);
  help['!cols']=[{wch:24},{wch:100}];
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,'Öğretmenler');
  XLSX.utils.book_append_sheet(wb,help,'Açıklama');
  XLSX.writeFile(wb,'ogretmen-aktarim-sablonu.xlsx');
}

function downloadScheduleTemplate(){
  if(!window.XLSX){ showToast('Şablon üretmek için XLSX kütüphanesi gerekir.','warning'); return; }
  const example=[{
    'SINIF':'9A',
    'GÜN':'Pazartesi',
    'DERS SAATİ':1,
    'ÖĞRETMEN NO':'',
    'ÖĞRETMEN':'Öğretmen Adı SOYADI',
    'DERS':'Matematik',
    'BAŞLANGIÇ':'08:15',
    'BİTİŞ':'08:55',
    'NOT':''
  }];
  const wb=XLSX.utils.book_new(), ws=XLSX.utils.json_to_sheet(example,{header:SCHEDULE_IMPORT_FIELDS});
  XLSX.utils.book_append_sheet(wb,ws,'Ders Programı');
  XLSX.writeFile(wb,'ders-programi-sablonu.xlsx');
}
function scheduleImportConflicts(items){
  const issues=[], byTeacher=new Map(), byClass=new Map();
  items.forEach(s=>{
    const teacherKey=`${s.teacherId}__${s.day}__${s.hour}`, classKey=`${s.className}__${s.day}__${s.hour}`;
    if(!byTeacher.has(teacherKey)) byTeacher.set(teacherKey,[]);
    if(!byClass.has(classKey)) byClass.set(classKey,[]);
    byTeacher.get(teacherKey).push(s);
    byClass.get(classKey).push(s);
  });
  [...byTeacher.values()].filter(group=>group.length>1).slice(0,6).forEach(group=>{
    const s=group[0], t=teacherById(s.teacherId);
    issues.push(`${teacherName(t)} için ${s.day} ${lessonHourLabel(s.hour)} çakışıyor.`);
  });
  [...byClass.values()].filter(group=>group.length>1&&!isAllowedSharedClassSlot(group)).slice(0,6).forEach(group=>{
    const s=group[0];
    issues.push(`${s.className} için ${s.day} ${lessonHourLabel(s.hour)} çakışıyor.`);
  });
  return issues;
}
function applyImportedSchedule(parsed,mode){
  if(!requireSettingsAdmin()) return;
  if(mode==='replace') DB.schedules=parsed.items;
  else DB.schedules.push(...parsed.items);
  DB.settings.subjects=DB.settings.subjects||subjectSettings().map(s=>({name:s.name,code:s.code}));
  const classKeys=new Set((DB.settings.classes||[]).map(plainKey));
  parsed.classes.forEach(cls=>{ if(!classKeys.has(plainKey(cls))){ DB.settings.classes.push(cls); classKeys.add(plainKey(cls)); } });
  DB.settings.classes=sortedClassList(DB.settings.classes);
  const subjectKeys=new Set((DB.settings.subjects||subjectSettings()).map(s=>plainKey(s.name)));
  parsed.subjects.forEach(subject=>{
    const key=plainKey(subject);
    if(!subjectKeys.has(key)){ DB.settings.subjects.push({name:subject,code:subjectCode(subject)}); subjectKeys.add(key); }
  });
  const timeMap=new Map((DB.settings.lessonTimes||LESSON_TIMES).map(t=>[Number(t.hour),{...t}]));
  parsed.lessonTimes.forEach(item=>timeMap.set(Number(item.hour),item));
  DB.settings.lessonTimes=[...timeMap.values()].sort((a,b)=>a.hour-b.hour);
  DB.settings.hours=[...new Set([...(DB.settings.hours||[]),...DB.settings.lessonTimes.map(t=>Number(t.hour))])].sort((a,b)=>a-b);
  saveDB();
  hydrateStaticSelects();
  renderAll();
}
function backupFileName(tag='yedek'){
  const stamp=new Date().toISOString().slice(0,16).replace(/[:T]/g,'-'), version=window.OBS_APP_VERSION||'yerel';
  return `ogretmen-bilgi-${tag}-${version}-${stamp}.json`;
}
function downloadJson(data,fileName){
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function exportBackup(){
  downloadJson(dbForStorage(DB),backupFileName('yedek'));
  showToast('Yedek indirildi.','success');
}
// Veri silen/değiştiren işlemlerden önce otomatik yedek indirir (veri varsa)
function downloadAutoBackup(reason){
  if(!DB.teachers.length&&!DB.schedules.length&&!(DB.tasks||[]).length) return false;
  try{ downloadJson(dbForStorage(DB),backupFileName('otomatik-'+reason)); showToast('İşlemden önce mevcut verinin yedeği indirildi.','info',5000); return true; }
  catch(e){ return false; }
}

/* ── Excel'e Aktar: sayfa kaydı ──────────────────────────────
   Her sayfa kendi içeriğini üretir; kullanıcı Ayarlar'da hangilerinin indirileceğini işaretler (Tümü seçeneği ile). */
function exportSheetDefs(){
  const days=schoolDays();
  return [
    {key:'general',label:'Genel',icon:'fas fa-circle-info',count:()=>'',build:()=>({name:'Genel',cols:[24,36],rows:[
      ['Alan','Değer'],
      ['Okul',DB.settings?.schoolName||'Okul'],
      ['Dışa aktarma tarihi',new Date().toLocaleString('tr-TR')],
      ['Sürüm',window.OBS_APP_VERSION||''],
      ['Öğretmen sayısı',DB.teachers.length],
      ['Ders kaydı sayısı',DB.schedules.length],
      ['Görev sayısı',allTaskRows().length],
      ['Sınıf sayısı',(DB.settings.classes||[]).length]]})},
    {key:'teachers',label:'Öğretmenler',icon:'fas fa-user-tie',count:()=>`${DB.teachers.length} öğretmen`,build:()=>({name:'Öğretmenler',cols:[13,14,14,18,12,24,24,22,14,16,12,24,30],rows:[
      ['Öğretmen No','Adı','Soyadı','Branşı','Rolü','Sınıf Rehber Öğretmenliği','Kulüp','Proje','Nöbet Günü','Nöbet Yeri','Boş Gün','Program Notu','Verdiği Dersler'],
      ...sortedTeachers().map(t=>[t.no||'',t.firstName||'',t.lastName||'',t.branch||'',t.role||'',t.classAdvisor||'',t.club||'',t.project||'',t.dutyDay||'',t.dutyPlace||'',t.freeDay||'',t.scheduleNote||'',(t.subjects||[]).join(', ')])]})},
    {key:'schedule',label:'Ders Programı',icon:'fas fa-calendar-days',count:()=>`${DB.schedules.length} kayıt`,build:()=>{
      const order=schoolDays();
      const sorted=[...DB.schedules].sort((a,b)=>teacherName(teacherById(a.teacherId)).localeCompare(teacherName(teacherById(b.teacherId)),'tr')||order.indexOf(a.day)-order.indexOf(b.day)||Number(a.hour)-Number(b.hour));
      return {name:'Ders Programı',cols:[20,14,16,12,10,10,10,8,22,24],rows:[
        ['Ad Soyad','Öğretmen No','Branş','Gün','Ders Saati','Başlangıç','Bitiş','Sınıf','Ders','Not'],
        ...sorted.map(sc=>{ const t=teacherById(sc.teacherId), lt=lessonTimeByHour(sc.hour); return [t?teacherName(t):'',t?.no||'',t?.branch||'',sc.day||'',sc.hour!=null?Number(sc.hour):'',lt?.start||'',lt?.end||'',sc.className||'',sc.subject||'',sc.note||'']; })]}; }},
    {key:'tasks',label:'Görevler',icon:'fas fa-list-check',count:()=>`${allTaskRows().length} görev`,build:()=>({name:'Görevler',cols:[22,13,18,26,30,14,12,12,32],rows:[
      ['Ad Soyad','Öğretmen No','Branş','Görev Türü','Görev','Rol / Üyelik','Başlangıç','Bitiş','Açıklama'],
      ...allTaskRows().sort(taskRowsCompare).map(row=>{ const t=teacherById(row.teacherId); return [t?teacherName(t):'',t?.no||'',t?.branch||'',row.kind||'',row.title||'',row.role||'',row.startDate||'',row.endDate||'',row.description||'']; })]})},
    {key:'duty',label:'Nöbet Çizelgesi',icon:'fas fa-clipboard-check',count:()=>`${DB.teachers.filter(t=>t.dutyDay&&t.dutyPlace).length} nöbet`,build:()=>({name:'Nöbet Çizelgesi',cols:[24,...days.map(()=>22)],rows:[
      ['Nöbet Yeri',...days],
      ...dutyPlaceList().map(place=>[place,...days.map(day=>{ const t=DB.teachers.find(x=>x.dutyDay===day&&dutyPlaceKey(x.dutyPlace)===dutyPlaceKey(place)); return t?teacherName(t):''; })])]})},
    {key:'classes',label:'Sınıflar',icon:'fas fa-users',count:()=>`${(DB.settings.classes||[]).length} sınıf`,build:()=>({name:'Sınıflar',cols:[10,10,28,14,18],rows:[
      ['Sınıf','Seviye','Sınıf Rehber Öğretmeni','Öğretmen No','Haftalık Ders Kaydı'],
      ...sortedClassList(DB.settings.classes||CLASS_LIST).map(cls=>{ const adv=DB.teachers.find(t=>cleanClassName(t.classAdvisor)===cls); return [cls,classGrade(cls)||'',adv?teacherName(adv):'',adv?.no||'',DB.schedules.filter(sc=>sc.className===cls).length]; })]})},
    {key:'calendar',label:'Günler ve Saatler',icon:'fas fa-clock',count:()=>`${days.length} gün · ${schoolHours().length} saat`,build:()=>({name:'Günler ve Saatler',cols:[16,12,12],rows:[
      ['Gün'],...days.map(d=>[d]),[],['Ders Saati','Başlangıç','Bitiş'],
      ...schoolHours().map(h=>{ const t=lessonTimeByHour(h); return [Number(h),t?.start||'',t?.end||'']; })]})},
    {key:'subjects',label:'Dersler ve Kısaltmalar',icon:'fas fa-book-open',count:()=>`${subjectSettings().length} ders`,build:()=>{
      const counts=usedSubjectCounts();
      return {name:'Dersler ve Kısaltmalar',cols:[30,12,18],rows:[['Ders','Kısaltma','Haftalık Ders Saati'],
        ...subjectSettings().sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(x=>[x.name,x.code,counts.get(x.key||plainKey(x.name))?.hours||0])]}; }},
    {key:'shared',label:'Ortak Ders Çiftleri',icon:'fas fa-link',count:()=>`${(DB.settings.sharedLessonPairs||[]).length} çift`,build:()=>({name:'Ortak Ders Çiftleri',cols:[28,28],rows:[['Ders 1','Ders 2'],...(DB.settings.sharedLessonPairs||[]).map(p=>[p[0],p[1]])]})}
  ];
}

// İşaretli sayfaların anahtarları (ekran yoksa hepsi)
function selectedExportKeys(){
  const boxes=[...document.querySelectorAll('.export-sheet-check')];
  return boxes.length?boxes.filter(b=>b.checked).map(b=>b.value):exportSheetDefs().map(d=>d.key);
}
function syncExportSelection(){
  const boxes=[...document.querySelectorAll('.export-sheet-check')];
  window.exportSelection=boxes.filter(b=>b.checked).map(b=>b.value);
  const all=document.getElementById('exportAll');
  if(all){ all.checked=boxes.length>0&&boxes.every(b=>b.checked); all.indeterminate=!all.checked&&boxes.some(b=>b.checked); }
  const btn=document.getElementById('exportDownloadBtn');
  if(btn){ btn.disabled=!window.exportSelection.length; btn.querySelector('.export-btn-count').textContent=window.exportSelection.length?` (${window.exportSelection.length} sayfa)`:''; }
}
function toggleExportAll(master){
  document.querySelectorAll('.export-sheet-check').forEach(b=>{ b.checked=master.checked; });
  syncExportSelection();
}

function exportToExcel(){
  if(!window.XLSX){ showToast('Excel kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edin.','warning',6000); return; }
  const keys=new Set(selectedExportKeys());
  const defs=exportSheetDefs().filter(d=>keys.has(d.key));
  if(!defs.length){ showToast('Aktarılacak en az bir sayfa seçin.','warning'); return; }
  const wb=XLSX.utils.book_new();
  defs.forEach(def=>{
    const sheet=def.build();
    const ws=XLSX.utils.aoa_to_sheet(sheet.rows);
    if(sheet.cols) ws['!cols']=sheet.cols.map(w=>({wch:w}));
    XLSX.utils.book_append_sheet(wb,ws,sheet.name);
  });
  XLSX.writeFile(wb,`ogretmen-${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast(`Excel indirildi: ${defs.map(d=>d.label).join(', ')}`,'success',5000);
}

function importBackup(e){
  if(!requireSettingsAdmin()){ e.target.value=''; return; }
  const f=e.target.files&&e.target.files[0];
  if(!f) return;
  showBusyState('Yedek dosyası okunuyor','Veri yapısı kontrol ediliyor.');
  const r=new FileReader();
  r.onerror=()=>{ showImportResult('Yedek okunamadı',['Dosyayı yeniden seçip deneyin.'],'danger'); e.target.value=''; };
  r.onload=ev=>{
    try{
      const d=JSON.parse(ev.target.result);
      if(!Array.isArray(d.teachers)||!Array.isArray(d.schedules)) throw Error();
      hideBusyState();
      if(!confirm(`Yedek dosyasında ${d.teachers.length} öğretmen, ${d.schedules.length} ders kaydı ve ${(d.tasks||[]).length} görev var.\n\nMevcut tüm veri (${DB.teachers.length} öğretmen, ${DB.schedules.length} ders kaydı) bu yedekle DEĞİŞTİRİLECEK. Önce mevcut verinin yedeği indirilecek. Devam edilsin mi?`)){ e.target.value=''; return; }
      downloadAutoBackup('geri-yukleme-oncesi');
      DB=normalizeDB(d);
      saveDB();
      renderAll();
      showImportResult('Yedek geri yüklendi',[`${DB.teachers.length} öğretmen`, `${DB.schedules.length} ders kaydı`, `${(DB.tasks||[]).length} görev`],'success');
    }catch(err){
      showImportResult('Yedek dosyası uygun değil',['JSON yapısı öğretmen ve ders programı verisi içermeli.'],'danger');
    }
    e.target.value='';
  };
  r.readAsText(f,'utf-8');
}
function resetAllData(){
  if(!requireSettingsAdmin()) return;
  const text=`Tüm veriler (${DB.teachers.length} öğretmen, ${DB.schedules.length} ders kaydı, ${allTaskRows().length} görev ve ayarlar) bulut dahil silinecek. Bu işlem geri alınamaz.\n\nÖnce mevcut verinin yedeği indirilecek.\nDevam etmek için SİL yazın:`;
  const answer=prompt(text);
  if(answer===null||plainKey(answer)!=='sil'){ if(answer!==null) showToast('Onay metni "SİL" yazılmadığı için işlem iptal edildi.','info'); return; }
  downloadAutoBackup('sifirlama-oncesi');
  showBusyState('Veriler sıfırlanıyor','Yerel ve bulut kayıtları güncelleniyor.');
  DB=makeEmptyDB(); saveDB(); renderAll();
  showImportResult('Veriler sıfırlandı',['Sistem boş başlangıç durumuna döndü.'],'success');
}

/* ─────────────────────────────────────────────────
   Ders Programı İçe Aktarma Sihirbazı
───────────────────────────────────────────────── */

let _siExcelData  = [];
let _siHeaders    = [];
let _siWizardStep = 0;
let _siStep1Saved = {};
let _siStep2Saved = {};
let _siPendingData = null;

const SI_WIZ_STEPS = [
  { title:'1. Zorunlu Alanlar' },
  { title:'2. İsteğe Bağlı Alanlar' },
  { title:'3. İçe Aktarma Seçeneği' },
];

function importScheduleFileWizard(e){
  if(!requireSettingsAdmin()){ e.target.value=''; return; }
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  if(!window.XLSX){ showToast('Excel içe aktarma için XLSX kütüphanesi gerekir.','warning',6000); e.target.value=''; return; }
  if(!/\.(xlsx|xls|xlsm|csv)$/i.test(f.name)){ showToast('Sadece Excel/CSV dosyaları yüklenebilir.','warning'); e.target.value=''; return; }
  showBusyState('Ders programı dosyası okunuyor','Sihirbaz için başlıklar hazırlanıyor.');
  const r = new FileReader();
  r.onerror = () => { showImportResult('Ders programı dosyası okunamadı',['Dosyayı yeniden seçip deneyin.'],'danger'); e.target.value=''; };
  r.onload = ev => {
    try {
      const wb = XLSX.read(new Uint8Array(ev.target.result), {type:'array', raw:false});
      let sheet = null;
      for(const sn of wb.SheetNames){ const s = wb.Sheets[sn]; if(s && s['!ref']){ sheet = s; break; } }
      if(!sheet) throw new Error('Dosyada dolu sayfa bulunamadı.');
      _siExcelData = XLSX.utils.sheet_to_json(sheet, {defval:'', raw:false});
      if(!_siExcelData.length) throw new Error('Sayfada veri satırı bulunamadı.');
      const range = XLSX.utils.decode_range(sheet['!ref']);
      _siHeaders = [];
      for(let C = range.s.c; C <= range.e.c; C++){
        const cell = sheet[XLSX.utils.encode_cell({c:C, r:range.s.r})];
        if(cell && cell.v !== undefined && String(cell.v).trim() !== '')
          _siHeaders.push(String(cell.v).trim());
      }
      if(!_siHeaders.length) throw new Error('Başlık satırı okunamadı.');
      _siWizardStep = 0;
      _siStep1Saved = {};
      _siStep2Saved = {};
      _siPendingData = null;
      _siRenderWizardStep();
      hideBusyState();
      bootstrap.Modal.getOrCreateInstance(getEl('scheduleImportWizardModal')).show();
    } catch(err){
      showImportResult('Ders programı dosyası okunamadı',[err.message || 'Bilinmeyen hata'],'danger');
    }
    e.target.value = '';
  };
  r.readAsArrayBuffer(f);
}

function _siGuess(label){ return guessImportColumn(_siHeaders,label); }

function _siColOpts(selected='', allowEmpty=false){
  let html = allowEmpty ? '<option value="">— Boş Geç —</option>' : '<option value="">— Sütun Seçin —</option>';
  _siHeaders.forEach(col => {
    const sel = selected && col.toLocaleLowerCase('tr-TR') === selected.toLocaleLowerCase('tr-TR');
    html += `<option value="${escapeHtml(col)}" ${sel?'selected':''}>${escapeHtml(col)}</option>`;
  });
  return html;
}

function _siRenderWizardStep(){
  const step = _siWizardStep;
  const progHtml = `<div class="ti-wizard-progress">
    <div class="ti-wizard-step-row">
      ${SI_WIZ_STEPS.map((s,i)=>`<div class="ti-wizard-step-label ${i===step?'is-active':i<step?'is-complete':''}">${i<step?'✓ ':''}${s.title}</div>`).join('')}
    </div>
    <div class="progress ti-prog-bar-wrap"><div class="progress-bar ti-prog-bar" style="width:${Math.round(((step+1)/SI_WIZ_STEPS.length)*100)}%"></div></div>
  </div>`;

  let stepHtml = '';

  if(step === 0){
    const s = _siStep1Saved;
    stepHtml = `<div class="ti-section">
      <div class="ti-section-head"><i class="fas fa-lock me-1"></i> Zorunlu Alanlar</div>
      <div class="ti-field-row">
        <label class="ti-field-label">Öğretmen No <span class="text-danger">*</span></label>
        <select id="siColNo" class="form-select form-select-sm">${_siColOpts(s.no||_siGuess('ÖĞRETMEN NO'))}</select>
      </div>
      <div class="ti-field-row">
        <label class="ti-field-label">Sınıf <span class="text-danger">*</span></label>
        <select id="siColClass" class="form-select form-select-sm">${_siColOpts(s.cls||_siGuess('SINIF'))}</select>
      </div>
      <div class="ti-field-row">
        <label class="ti-field-label">Gün <span class="text-danger">*</span></label>
        <select id="siColDay" class="form-select form-select-sm">${_siColOpts(s.day||_siGuess('GÜN'))}</select>
      </div>
      <div class="ti-field-row">
        <label class="ti-field-label">Ders <span class="text-danger">*</span></label>
        <select id="siColSubject" class="form-select form-select-sm">${_siColOpts(s.subject||_siGuess('DERS'))}</select>
      </div>
      <div class="ti-field-row">
        <label class="ti-field-label">Ders Saati <span class="text-danger">*</span></label>
        <select id="siColHour" class="form-select form-select-sm">${_siColOpts(s.hour||_siGuess('DERS SAATİ'))}</select>
      </div>
    </div>`;
  } else if(step === 1){
    const s = _siStep2Saved;
    stepHtml = `<div class="ti-section">
      <div class="ti-section-head"><i class="fas fa-sliders-h me-1"></i> İsteğe Bağlı Alanlar</div>
      <div class="ti-field-row">
        <label class="ti-field-label">Başlangıç Saati</label>
        <select id="siColStart" class="form-select form-select-sm">${_siColOpts(s.start||_siGuess('BAŞLANGIÇ'), true)}</select>
      </div>
      <div class="ti-field-row">
        <label class="ti-field-label">Bitiş Saati</label>
        <select id="siColEnd" class="form-select form-select-sm">${_siColOpts(s.end||_siGuess('BİTİŞ'), true)}</select>
      </div>
      <div class="ti-field-row">
        <label class="ti-field-label">Not / Derslik</label>
        <select id="siColNote" class="form-select form-select-sm">${_siColOpts(s.note||_siGuess('NOT'), true)}</select>
      </div>
    </div>`;
  } else if(step === 2){
    const mode = _siStep2Saved.mode || 'replace';
    stepHtml = `<div class="ti-section">
      <div class="ti-section-head"><i class="fas fa-database me-1"></i> İçe Aktarma Seçeneği</div>
      <div class="ti-field-row" style="flex-direction:column;gap:10px;align-items:flex-start">
        <label class="d-flex align-items-start gap-2 cursor-pointer">
          <input type="radio" name="siImportMode" value="replace" ${mode==='replace'?'checked':''} style="margin-top:3px">
          <span><strong>Mevcut programı değiştir</strong><br><small class="text-muted">Sistemdeki tüm ders kayıtları silinir, yeni kayıtlar eklenir.</small></span>
        </label>
        <label class="d-flex align-items-start gap-2 cursor-pointer">
          <input type="radio" name="siImportMode" value="append" ${mode==='append'?'checked':''} style="margin-top:3px">
          <span><strong>Mevcut programa ekle</strong><br><small class="text-muted">Mevcut kayıtlar korunur, yeni kayıtlar üstüne eklenir.</small></span>
        </label>
      </div>
    </div>`;
  }

  getEl('scheduleImportWizardBody').innerHTML = progHtml + stepHtml;

  const btnBack = step > 0
    ? `<button type="button" class="btn btn-outline-secondary" onclick="siWizardNav(-1)"><i class="fas fa-arrow-left me-1"></i>Geri</button>`
    : `<button type="button" class="btn btn-outline-secondary" onclick="cancelScheduleImport()">İptal</button>`;
  const btnNext = step < SI_WIZ_STEPS.length - 1
    ? `<button type="button" class="btn btn-primary ms-auto" onclick="siWizardNav(1)">İleri <i class="fas fa-arrow-right ms-1"></i></button>`
    : `<button type="button" class="btn btn-primary ms-auto" onclick="processScheduleImport()">Önizle <i class="fas fa-eye ms-1"></i></button>`;

  getEl('scheduleImportWizardFooter').innerHTML = btnBack + btnNext;
}

function siWizardNav(dir){
  if(_siWizardStep === 0 && dir === 1){
    if(!getEl('siColNo')?.value)      { showToast('Öğretmen No sütununu seçin.','warning'); return; }
    if(!getEl('siColClass')?.value)   { showToast('Sınıf sütununu seçin.','warning'); return; }
    if(!getEl('siColDay')?.value)     { showToast('Gün sütununu seçin.','warning'); return; }
    if(!getEl('siColSubject')?.value) { showToast('Ders sütununu seçin.','warning'); return; }
    if(!getEl('siColHour')?.value)    { showToast('Ders Saati sütununu seçin.','warning'); return; }
    const dup=duplicateColumnMessage([['Öğretmen No',getEl('siColNo').value],['Sınıf',getEl('siColClass').value],['Gün',getEl('siColDay').value],['Ders',getEl('siColSubject').value],['Ders Saati',getEl('siColHour').value]]);
    if(dup){ showToast(dup,'warning',8000); return; }
    _siStep1Saved = {
      no:      getEl('siColNo')?.value      || '',
      cls:     getEl('siColClass')?.value   || '',
      day:     getEl('siColDay')?.value     || '',
      subject: getEl('siColSubject')?.value || '',
      hour:    getEl('siColHour')?.value    || '',
    };
  }
  if(_siWizardStep === 1 && dir === 1){
    const dup2=duplicateColumnMessage([['Öğretmen No',_siStep1Saved.no],['Sınıf',_siStep1Saved.cls],['Gün',_siStep1Saved.day],['Ders',_siStep1Saved.subject],['Ders Saati',_siStep1Saved.hour],['Başlangıç',getEl('siColStart')?.value],['Bitiş',getEl('siColEnd')?.value],['Not',getEl('siColNote')?.value]]);
    if(dup2){ showToast(dup2,'warning',8000); return; }
    _siStep2Saved = {
      ..._siStep2Saved,
      start: getEl('siColStart')?.value || '',
      end:   getEl('siColEnd')?.value   || '',
      note:  getEl('siColNote')?.value  || '',
    };
  }
  if(_siWizardStep === 2 && dir === -1){
    _siStep2Saved.mode = document.querySelector('input[name="siImportMode"]:checked')?.value || 'replace';
  }
  _siWizardStep = Math.max(0, Math.min(SI_WIZ_STEPS.length - 1, _siWizardStep + dir));
  _siRenderWizardStep();
}

function processScheduleImport(){
  const mode = document.querySelector('input[name="siImportMode"]:checked')?.value || 'replace';
  const { no, cls, day, subject, hour } = _siStep1Saved;
  const { start, end, note } = _siStep2Saved;

  const items=[], errors=[], classes=new Map(), subjects=new Map(), lessonTimes=new Map();

  _siExcelData.forEach((row, idx) => {
    const line = idx + 2;
    const rawNo     = String(row[no]     || '').trim();
    const rawClass  = String(row[cls]    || '').trim();
    const rawDay    = String(row[day]    || '').trim();
    const rawHour   = Number(row[hour]   || 0);
    const rawSubject= String(row[subject]|| '').trim();
    const rawStart  = start ? String(row[start]  || '').trim() : '';
    const rawEnd    = end   ? String(row[end]    || '').trim() : '';
    const rawNote   = note  ? String(row[note]   || '').trim() : '';

    if(!rawNo)              { errors.push(`${line}. satır: Öğretmen No boş.`); return; }
    const teacherNo = teacherNoValue(rawNo);
    if(!teacherNo)          { errors.push(`${line}. satır: Öğretmen No geçersiz (${rawNo}).`); return; }

    const teacher = teacherByNo(teacherNo);
    if(!teacher)            { errors.push(`${line}. satır: ${teacherNo} numaralı öğretmen sistemde bulunamadı.`); return; }

    const className = cleanClassName(rawClass);
    if(!className)          { errors.push(`${line}. satır: sınıf boş.`); return; }

    const resolvedDay = schoolDays().find(d => plainKey(d) === plainKey(rawDay)) || '';
    if(!resolvedDay)        { errors.push(`${line}. satır: gün tanınmadı (${rawDay||'boş'}).`); return; }

    if(!Number.isFinite(rawHour)||rawHour<=0) { errors.push(`${line}. satır: ders saati geçersiz.`); return; }

    if(!rawSubject)         { errors.push(`${line}. satır: ders boş.`); return; }
    const resolvedSubject = normalizeSubjectName(rawSubject, teacher.id);

    if((rawStart&&!rawEnd)||(!rawStart&&rawEnd)) { errors.push(`${line}. satır: başlangıç ve bitiş birlikte girilmeli.`); return; }
    if(rawStart&&rawEnd&&timeToMinutes(rawStart)>=timeToMinutes(rawEnd)) { errors.push(`${line}. satır: bitiş saati başlangıçtan sonra olmalı.`); return; }
    if(!schoolHours().includes(rawHour) && !(rawStart&&rawEnd)) { errors.push(`${line}. satır: ${rawHour}. ders sistemde yok; yeni saat için başlangıç ve bitiş girilmeli.`); return; }

    if(rawStart&&rawEnd){
      const existing = lessonTimes.get(rawHour);
      const pair = `${rawStart}-${rawEnd}`;
      if(existing&&existing!==pair){ errors.push(`${line}. satır: ${rawHour}. ders için farklı saat aralıkları var.`); return; }
      lessonTimes.set(rawHour, pair);
    }

    classes.set(className, className);
    subjects.set(plainKey(resolvedSubject), resolvedSubject);
    const time = lessonTimeByHour(rawHour);
    items.push({
      id: uid('s'),
      teacherId: teacher.id,
      className,
      subject: resolvedSubject,
      day: resolvedDay,
      hour: rawHour,
      startTime: rawStart || time?.start || '',
      endTime:   rawEnd   || time?.end   || '',
      note: rawNote,
    });
  });

  if(!_siExcelData.length) errors.push('Dosyada okunabilir satır bulunamadı.');

  _siPendingData = {
    items, errors, mode,
    classes:    [...classes.values()],
    subjects:   [...subjects.values()],
    lessonTimes:[...lessonTimes.entries()].map(([h,pair])=>{ const [s,e]=pair.split('-'); return {hour:Number(h),start:s,end:e}; }),
  };

  // Çakışma kontrolü
  const nextSchedules = mode==='append' ? [...DB.schedules, ...items] : items;
  const conflicts = scheduleImportConflicts(nextSchedules);

  // Önizleme HTML
  let html = `<div class="ti-preview-summary">
    <div class="ti-preview-box ti-preview-add"><strong>${items.length}</strong><span>Eklenecek Kayıt</span></div>
    <div class="ti-preview-box ti-preview-err"><strong>${errors.length}</strong><span>Hatalı Satır</span></div>
    <div class="ti-preview-box ${conflicts.length?'ti-preview-err':'ti-preview-upd'}"><strong>${conflicts.length}</strong><span>Çakışma</span></div>
  </div>`;

  if(items.length){
    const preview = items.slice(0, 10);
    const rows = preview.map(s => {
      const t = teacherById(s.teacherId);
      return `<tr><td>${escapeHtml(teacherName(t))}</td><td>${escapeHtml(s.className)}</td><td>${escapeHtml(s.day)}</td><td>${escapeHtml(String(s.hour))}</td><td>${escapeHtml(displaySubjectName(s.subject))}</td><td>${escapeHtml(s.startTime||'—')}</td><td>${escapeHtml(s.note||'—')}</td></tr>`;
    }).join('');
    html += `<div class="table-responsive mt-3"><table class="table table-sm table-hover mb-0">
      <thead><tr><th>Öğretmen</th><th>Sınıf</th><th>Gün</th><th>Saat</th><th>Ders</th><th>Başlangıç</th><th>Not</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
    if(items.length > 10)
      html += `<p class="text-muted small mt-2">İlk 10 kayıt gösteriliyor; toplamda ${items.length} kayıt işlenecek.</p>`;
  }

  if(errors.length){
    html += `<div class="table-responsive mt-3"><table class="table table-sm mb-0">
      <thead><tr><th>Satır</th><th>Hata</th></tr></thead>
      <tbody>${errors.slice(0,10).map(e=>`<tr><td class="text-danger">${escapeHtml(e)}</td></tr>`).join('')}</tbody>
    </table></div>`;
    if(errors.length > 10) html += `<p class="text-muted small mt-1">İlk 10 hata gösteriliyor.</p>`;
  }

  if(conflicts.length){
    html += `<div class="alert alert-warning mt-3"><strong>Çakışmalar:</strong><ul class="mb-0 mt-1">${conflicts.map(c=>`<li>${escapeHtml(c)}</li>`).join('')}</ul></div>`;
  }

  html += importMappingHtml([['Öğretmen No',no],['Sınıf',cls],['Gün',day],['Ders',subject],['Ders Saati',hour],['Başlangıç',start],['Bitiş',end],['Not',note]]);
  getEl('scheduleImportPreviewBody').innerHTML = html;
  bootstrap.Modal.getOrCreateInstance(getEl('scheduleImportWizardModal')).hide();
  bootstrap.Modal.getOrCreateInstance(getEl('scheduleImportPreviewModal')).show();
}

function confirmScheduleImport(){
  if(!requireSettingsAdmin()) return;
  if(!_siPendingData){ cancelScheduleImport(); return; }
  const { items, errors, mode, classes, subjects, lessonTimes } = _siPendingData;
  if(errors.length && !confirm(`${errors.length} hatalı satır var. Hatasız ${items.length} kayıt yine de aktarılsın mı?`)) return;
  const conflicts = scheduleImportConflicts(mode==='append' ? [...DB.schedules,...items] : items);
  if(conflicts.length && !confirm(`${conflicts.length} çakışma var. Yine de devam edilsin mi?`)) return;
  if(mode!=='append') downloadAutoBackup('program-degistirme-oncesi');
  showBusyState('Ders programı kaydediliyor','Program kayıtları ve ilgili listeler güncelleniyor.');
  applyImportedSchedule({ items, classes, subjects, lessonTimes }, mode);
  cancelScheduleImport();
  showImportResult('Ders programı içe aktarma tamamlandı',[`${items.length} ders kaydı`, `${classes.length} sınıf`, `${subjects.length} ders`], 'success');
}

function cancelScheduleImport(){
  _siPendingData = null;
  _siExcelData   = [];
  _siHeaders     = [];
  _siStep1Saved  = {};
  _siStep2Saved  = {};
  _siWizardStep  = 0;
  bootstrap.Modal.getOrCreateInstance(getEl('scheduleImportWizardModal')).hide();
  bootstrap.Modal.getOrCreateInstance(getEl('scheduleImportPreviewModal')).hide();
}

function backToScheduleImportWizard(){
  bootstrap.Modal.getOrCreateInstance(getEl('scheduleImportPreviewModal')).hide();
  _siWizardStep = 2;
  _siRenderWizardStep();
  bootstrap.Modal.getOrCreateInstance(getEl('scheduleImportWizardModal')).show();
}

/* ─────────────────────────────────────────────────
   Görev İçe Aktarma Sihirbazı (Task Import Wizard)
───────────────────────────────────────────────── */

let _taskIExcelData  = [];
let _taskIHeaders    = [];
let _taskIWizardStep = 0;
let _taskIPendingData = null;
let _taskIStep1Saved  = {};

const TASK_WIZ_STEPS = [
  { title: '1. Zorunlu Alanlar' },
  { title: '2. İsteğe Bağlı Alanlar' },
];

function importTaskFileWizard(e) {
  if(!requireSettingsAdmin()){ e.target.value=''; return; }
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  if (!window.XLSX) {
    showToast('Excel içe aktarma için XLSX kütüphanesi gerekir.', 'warning', 6000);
    e.target.value = ''; return;
  }
  if (!/\.(xlsx|xls|xlsm|csv)$/i.test(f.name)) {
    showToast('Sadece Excel/CSV dosyaları yüklenebilir.', 'error');
    e.target.value = ''; return;
  }
  showBusyState('Görev dosyası okunuyor','Görev başlıkları ve satırları hazırlanıyor.');
  const r = new FileReader();
  r.onerror = () => { showImportResult('Görev dosyası okunamadı',['Dosyayı yeniden seçip deneyin.'],'danger'); e.target.value = ''; };
  r.onload = ev => {
    try {
      const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array', raw: false, cellDates: true, dateNF: 'yyyy-mm-dd' });
      let sheet = null;
      for (const sn of wb.SheetNames) { const s = wb.Sheets[sn]; if (s && s['!ref']) { sheet = s; break; } }
      if (!sheet) throw new Error('Dosyada dolu sayfa bulunamadı.');
      _taskIExcelData = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false, dateNF: 'yyyy-mm-dd' });
      if (!_taskIExcelData.length) throw new Error('Sayfada veri satırı bulunamadı.');
      const range = XLSX.utils.decode_range(sheet['!ref']);
      _taskIHeaders = [];
      for (let C = range.s.c; C <= range.e.c; C++) {
        const cell = sheet[XLSX.utils.encode_cell({ c: C, r: range.s.r })];
        if (cell && cell.v !== undefined && String(cell.v).trim() !== '')
          _taskIHeaders.push(String(cell.v).trim());
      }
      if (!_taskIHeaders.length) throw new Error('Başlık satırı okunamadı.');
      _taskIWizardStep = 0;
      _taskIStep1Saved = {};
      _taskIRenderWizardStep();
      hideBusyState();
      bootstrap.Modal.getOrCreateInstance(getEl('taskImportWizardModal')).show();
    } catch (err) {
      showImportResult('Görev dosyası okunamadı',[err.message || 'Bilinmeyen hata'],'danger');
    }
    e.target.value = '';
  };
  r.readAsArrayBuffer(f);
}

function _taskIGuess(...labels) { return guessImportColumn(_taskIHeaders, ...labels); }

function _taskIColOpts(selected = '', allowEmpty = false) {
  let html = allowEmpty ? '<option value="">— Boş Geç —</option>' : '<option value="">— Sütun Seçin —</option>';
  _taskIHeaders.forEach(col => {
    const sel = selected && col.toLocaleLowerCase('tr-TR') === selected.toLocaleLowerCase('tr-TR');
    html += `<option value="${escapeHtml(col)}" ${sel ? 'selected' : ''}>${escapeHtml(col)}</option>`;
  });
  return html;
}

function _taskISaveStep1() {
  _taskIStep1Saved = {
    no:    getEl('taskIColNo')?.value    || '',
    kind:  getEl('taskIColKind')?.value  || '',
    title: getEl('taskIColTitle')?.value || '',
    _role:  _taskIStep1Saved._role  || '',
    _desc:  _taskIStep1Saved._desc  || '',
    _start: _taskIStep1Saved._start || '',
    _end:   _taskIStep1Saved._end   || '',
  };
}

function _taskIRenderWizardStep() {
  const step = _taskIWizardStep;
  const progHtml = `<div class="ti-wizard-progress">
    <div class="ti-wizard-step-row">
      ${TASK_WIZ_STEPS.map((s, i) => `<div class="ti-wizard-step-label ${i === step ? 'is-active' : i < step ? 'is-complete' : ''}">${i < step ? '✓ ' : ''}${s.title}</div>`).join('')}
    </div>
    <div class="progress ti-prog-bar-wrap"><div class="progress-bar ti-prog-bar" style="width:${Math.round(((step + 1) / TASK_WIZ_STEPS.length) * 100)}%"></div></div>
  </div>`;

  let stepHtml = '';

  if (step === 0) {
    const s = _taskIStep1Saved;
    stepHtml = `
      <div class="ti-section">
        <div class="ti-section-head"><i class="fas fa-lock me-1"></i> Zorunlu Alanlar</div>
        <p class="text-muted small">Öğretmen No ile öğretmen eşleştirilir (numaralar Ayarlar &gt; Öğretmen Numaraları bölümünde).</p>
        <div class="ti-field-row">
          <label class="ti-field-label">Öğretmen No <span class="text-danger">*</span></label>
          <select id="taskIColNo" class="form-select form-select-sm">${_taskIColOpts(s.no || _taskIGuess('ÖĞRETMEN NO'))}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Görev Türü <span class="text-danger">*</span></label>
          <select id="taskIColKind" class="form-select form-select-sm">${_taskIColOpts(s.kind || _taskIGuess('GÖREV TÜRÜ', 'TÜR'))}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Görev <span class="text-danger">*</span></label>
          <select id="taskIColTitle" class="form-select form-select-sm">${_taskIColOpts(s.title || _taskIGuess('GÖREV', 'GÖREV TANIMI', 'GÖREV ADI', 'GÖREV BAŞLIĞI'))}</select>
        </div>
        <p class="text-muted small mb-0">Görev Türü: <em>Sınıf Rehber Öğretmenliği, Kulüp, Kurul Komisyon Üyelikleri</em> veya <em>Belirli Gün ve Haftalar</em>. "Görev" sütunu sınıf rehberliğinde sınıfı (örn. 10B), kulüpte kulüp adını, kurul/komisyonda kurul adını, belirli gün ve haftalarda gün/hafta adını içerir.</p>
      </div>`;
  } else {
    const s2 = _taskIStep1Saved;
    stepHtml = `
      <div class="ti-section">
        <div class="ti-section-head"><i class="fas fa-sliders-h me-1"></i> İsteğe Bağlı Alanlar <span class="ti-section-sub">Boş bırakılanlar atlanır</span></div>
        <div class="ti-field-row">
          <label class="ti-field-label">Üyelik <span class="text-muted small">(Kurul/Komisyon: Başkan, Asıl Üye, Yedek Üye)</span></label>
          <select id="taskIColRole" class="form-select form-select-sm">${_taskIColOpts(_taskIStep1Saved._role || _taskIGuess('ÜYELİK', 'ÜYELİK TÜRÜ', 'ROL'), true)}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Başlangıç Tarihi <span class="text-muted small">(Belirli Gün ve Haftalar)</span></label>
          <select id="taskIColStart" class="form-select form-select-sm">${_taskIColOpts(_taskIStep1Saved._start || _taskIGuess('BAŞLANGIÇ', 'BAŞLANGIÇ TARİHİ', 'TARİH'), true)}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Bitiş Tarihi <span class="text-muted small">(Belirli Gün ve Haftalar)</span></label>
          <select id="taskIColEnd" class="form-select form-select-sm">${_taskIColOpts(_taskIStep1Saved._end || _taskIGuess('BİTİŞ', 'BİTİŞ TARİHİ'), true)}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">Açıklama</label>
          <select id="taskIColDesc" class="form-select form-select-sm">${_taskIColOpts(_taskIStep1Saved._desc || _taskIGuess('AÇIKLAMA', 'AÇIKLAMALAR'), true)}</select>
        </div>
        <div class="ti-field-row">
          <label class="ti-field-label">İçe Aktarma Modu</label>
          <select id="taskIMode" class="form-select form-select-sm">
            <option value="append">Ekle / güncelle (mevcutlar korunur)</option>
            <option value="replace">Tüm görevleri sil, yalnızca bu dosyadakileri yükle</option>
          </select>
        </div>
      </div>`;
  }

  getEl('taskImportWizardBody').innerHTML = progHtml + stepHtml;

  const btnBack = step > 0
    ? `<button type="button" class="btn btn-outline-secondary" onclick="taskIWizardNav(-1)"><i class="fas fa-arrow-left me-1"></i>Geri</button>`
    : `<button type="button" class="btn btn-outline-secondary" onclick="cancelTaskImport()">İptal</button>`;
  const btnNext = step < TASK_WIZ_STEPS.length - 1
    ? `<button type="button" class="btn btn-primary ms-auto" onclick="taskIWizardNav(1)">İleri <i class="fas fa-arrow-right ms-1"></i></button>`
    : `<button type="button" class="btn btn-primary ms-auto" onclick="processTaskImport()">Önizle <i class="fas fa-eye ms-1"></i></button>`;

  getEl('taskImportWizardFooter').innerHTML = btnBack + btnNext;
}

function taskIWizardNav(dir) {
  if (_taskIWizardStep === 0 && dir === 1) {
    if (!getEl('taskIColNo')?.value)    { showToast('Öğretmen No sütununu seçin.', 'warning'); return; }
    if (!getEl('taskIColKind')?.value)  { showToast('Görev Türü sütununu seçin.', 'warning'); return; }
    if (!getEl('taskIColTitle')?.value) { showToast('Görev sütununu seçin.', 'warning'); return; }
    _taskISaveStep1();
  }
  if (_taskIWizardStep === 1 && dir === -1) {
    // Adım 2 değerlerini sakla (geri dönüldüğünde kaybolmasın)
    _taskIStep1Saved._role    = getEl('taskIColRole')?.value    || '';
    _taskIStep1Saved._desc    = getEl('taskIColDesc')?.value    || '';
    _taskIStep1Saved._start   = getEl('taskIColStart')?.value   || '';
    _taskIStep1Saved._end     = getEl('taskIColEnd')?.value     || '';
  }
  _taskIWizardStep = Math.max(0, Math.min(TASK_WIZ_STEPS.length - 1, _taskIWizardStep + dir));
  _taskIRenderWizardStep();
}

// Dosyadaki türler: önce standart türler, sonra diğerleri (alfabetik)
function taskKindsOf(items) {
  const kinds = [...new Set(items.map(i => i.kind))];
  return kinds.sort(taskKindCompare);
}

// Tüm görevleri siler: kayıtlı görevler + öğretmen kartlarındaki sınıf rehberliği, kulüp ve proje alanları
function clearAllTasks() {
  DB.tasks = [];
  DB.teachers.forEach(t => { t.classAdvisor = ''; t.club = ''; t.project = ''; });
}
function deleteAllTasks() {
  if (!requireSettingsAdmin()) return;
  const n = allTaskRows().length;
  if (!n) { showToast('Silinecek görev yok.', 'info'); return; }
  if (!confirm(`${n} görevin tamamı silinecek (sınıf rehberlikleri, kulüp ve projeler dahil). Bu işlem geri alınamaz. Devam edilsin mi?`)) return;
  clearAllTasks();
  saveDB();
  renderAll();
  showToast(`${n} görev silindi.`, 'success');
}

function processTaskImport() {
  const colNo    = _taskIStep1Saved.no;
  const colKind  = _taskIStep1Saved.kind;
  const colTitle = _taskIStep1Saved.title;
  const colRole  = getEl('taskIColRole')?.value  || '';
  const colStart = getEl('taskIColStart')?.value || '';
  const colEnd   = getEl('taskIColEnd')?.value   || '';
  const colDesc  = getEl('taskIColDesc')?.value  || '';
  const mode     = getEl('taskIMode')?.value     || 'append';

  // Karışıklığı önle: her alan ayrı bir sütundan okunmalı (ör. Görev Türü ile Üyelik aynı sütun olamaz)
  const fieldCols = [['Öğretmen No', colNo], ['Görev Türü', colKind], ['Görev', colTitle], ['Üyelik', colRole], ['Başlangıç', colStart], ['Bitiş', colEnd], ['Açıklama', colDesc]].filter(x => x[1]);
  const dupMsg = duplicateColumnMessage(fieldCols);
  if (dupMsg) { showToast(dupMsg, 'warning', 8000); return; }

  const cell = (row, col) => col ? String(row[col] ?? '').trim() : '';
  // Tarih: YYYY-MM-DD, GG.AA.YYYY, GG/AA/YYYY veya Excel seri numarası → YYYY-MM-DD
  const ymd = (y, m, d) => {
    y = Number(y); m = Number(m); d = Number(d);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d)
      ? { ok: true, value: `${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}` } : { ok: false };
  };
  const parseDate = raw => {
    const v = String(raw ?? '').trim();
    if (!v) return { ok: true, value: '' };
    let m = v.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
    if (m) return ymd(m[3], m[2], m[1]);
    m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return ymd(m[1], m[2], m[3]);
    if (/^\d{5}$/.test(v)) { const dt = new Date(Math.round((Number(v) - 25569) * 86400000)); return ymd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()); }
    return { ok: false };
  };

  const items = [], errors = [];
  const advisorClass = new Map(), advisorTeacher = new Set();
  let roleKindRows = 0;

  _taskIExcelData.forEach((row, idx) => {
    const line = idx + 2;
    const rawNo   = cell(row, colNo);
    const rawKind = cell(row, colKind);
    const title   = cell(row, colTitle);
    if (!rawNo && !rawKind && !title) return;               // tamamen boş satır
    if (!rawNo)    { errors.push(`${line}. satır: Öğretmen No boş.`); return; }
    const teacherNo = teacherNoValue(rawNo);
    if (!teacherNo) { errors.push(`${line}. satır: Öğretmen No geçersiz (${rawNo}).`); return; }
    const teacher = teacherByNo(teacherNo);
    if (!teacher)   { errors.push(`${line}. satır: ${teacherNo} numaralı öğretmen sistemde bulunamadı.`); return; }
    if (!rawKind)   { errors.push(`${line}. satır: Görev Türü boş.`); return; }
    // "Başkan / Asıl Üye / Yedek Üye" bir görev türü değil üyelik rolüdür (sütunlar karışmış olabilir):
    // bu satırlar Kurul Komisyon Üyelikleri olarak aktarılır ve önizlemede uyarı gösterilir
    const roleAsKind = !taskKindFromText(rawKind) && /^(baskan|asil uye|asli uye|yedek uye|uye)$/.test(plainKey(rawKind));
    if (roleAsKind) roleKindRows++;
    const kind = roleAsKind ? TASK_KIND_COMMITTEE : resolveTaskKind(rawKind);   // standart türler tanınır; başka her tür olduğu gibi kabul edilir
    if (!title)     { errors.push(`${line}. satır: Görev boş.`); return; }

    const spec = { teacherId: teacher.id, kind, title, role: '', description: cell(row, colDesc), startDate: '', endDate: '' };
    if (kind === TASK_KIND_COMMITTEE) {
      const rawRole = roleAsKind ? rawKind : cell(row, colRole);
      spec.role = rawRole ? taskRoleFromText(rawRole) : 'Asıl Üye';
      if (!spec.role) { errors.push(`${line}. satır: Üyelik anlaşılamadı (${rawRole}). Beklenen: ${TASK_ROLES.join(', ')}.`); return; }
    } else if (!isTeacherFieldKind(kind)) {
      spec.role = cell(row, colRole);
    }
    if (!isTeacherFieldKind(kind)) {
      const a = parseDate(colStart ? row[colStart] : ''), b = parseDate(colEnd ? row[colEnd] : '');
      if (!a.ok) { errors.push(`${line}. satır: Başlangıç tarihi geçersiz (${cell(row, colStart)}).`); return; }
      if (!b.ok) { errors.push(`${line}. satır: Bitiş tarihi geçersiz (${cell(row, colEnd)}).`); return; }
      spec.startDate = a.value; spec.endDate = b.value;
    }
    if (kind === TASK_KIND_ADVISOR) {
      const cls = cleanClassName(title);
      if (advisorClass.has(cls))       { errors.push(`${line}. satır: ${cls} sınıfı için dosyada ikinci bir rehber öğretmen var.`); return; }
      if (advisorTeacher.has(teacher.id)) { errors.push(`${line}. satır: ${teacherName(teacher)} dosyada birden fazla sınıfın rehberi görünüyor.`); return; }
      advisorClass.set(cls, teacher.id); advisorTeacher.add(teacher.id);
    }
    const problem = validateTaskSpec(spec, { takeOver: true });
    if (problem) { errors.push(`${line}. satır: ${problem}`); return; }
    items.push(spec);
  });

  _taskIPendingData = { items, errors, mode };

  const kindsInFile = taskKindsOf(items);
  let html = `<div class="ti-preview-summary">
    <div class="ti-preview-box ti-preview-add"><strong>${items.length}</strong><span>Aktarılacak Görev</span></div>
    <div class="ti-preview-box ti-preview-err"><strong>${errors.length}</strong><span>Hatalı Satır</span></div>
    ${mode === 'replace' && kindsInFile.length ? `<div class="ti-preview-box" style="background:#fef3c7;color:#92400e"><strong>!</strong><span>Önce silinecek: ${escapeHtml(kindsInFile.join(', '))}</span></div>` : ''}
  </div>`;
  html += importMappingHtml(fieldCols);
  if (roleKindRows) {
    html += `<div class="alert alert-warning mt-3 mb-0"><i class="fas fa-triangle-exclamation me-1"></i><strong>${roleKindRows} satırda</strong> Görev Türü olarak üyelik adı (Başkan / Asıl Üye / Yedek Üye) yazılmış. Bu satırlar "${escapeHtml(TASK_KIND_COMMITTEE)}" olarak aktarılacak. Sütunları karıştırmış olabilirsiniz; Geri dönüp eşleştirmeyi kontrol edin.</div>`;
  }
  if (kindsInFile.length) {
    html += `<div class="chip-wrap mt-2">${kindsInFile.map(k => `<span class="soft-chip"><i class="${taskKindIcon(k)} me-1"></i>${escapeHtml(k)}: ${items.filter(i => i.kind === k).length}</span>`).join('')}</div>`;
  }
  if (items.length) {
    const rows = items.slice(0, 10).map(task => {
      const t = teacherById(task.teacherId);
      return `<tr><td>${escapeHtml(teacherName(t))}</td><td>${escapeHtml(task.kind)}</td><td>${escapeHtml(task.title)}</td><td>${escapeHtml(task.role || '—')}</td><td>${escapeHtml(taskDateText(task.startDate, task.endDate) || '—')}</td><td>${escapeHtml(task.description || '—')}</td></tr>`;
    }).join('');
    html += `<div class="table-responsive mt-3"><table class="table table-sm table-hover mb-0">
      <thead><tr><th>Öğretmen</th><th>Görev Türü</th><th>Görev</th><th>Rol / Üyelik</th><th>Tarih</th><th>Açıklama</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
    if (items.length > 10) html += `<p class="text-muted small mt-2">İlk 10 kayıt gösteriliyor; toplamda ${items.length} görev işlenecek.</p>`;
  }
  if (errors.length) {
    html += `<div class="table-responsive mt-3"><table class="table table-sm mb-0">
      <thead><tr><th>Hata</th></tr></thead>
      <tbody>${errors.slice(0, 10).map(e => `<tr><td class="text-danger">${escapeHtml(e)}</td></tr>`).join('')}</tbody>
    </table></div>`;
    if (errors.length > 10) html += `<p class="text-muted small mt-1">İlk 10 hata gösteriliyor.</p>`;
  }

  getEl('taskImportPreviewBody').innerHTML = html;
  bootstrap.Modal.getOrCreateInstance(getEl('taskImportWizardModal')).hide();
  bootstrap.Modal.getOrCreateInstance(getEl('taskImportPreviewModal')).show();
}

function confirmTaskImport() {
  if(!requireSettingsAdmin()) return;
  if (!_taskIPendingData) { cancelTaskImport(); return; }
  const { items, errors, mode } = _taskIPendingData;
  if (errors.length && !confirm(`${errors.length} hatalı satır var. Hatasız ${items.length} görev yine de aktarılsın mı?`)) return;
  const kindsInFile = taskKindsOf(items);
  if (mode === 'replace') {
    const existing = allTaskRows().length;
    if (!confirm(`Sistemdeki ${existing} görevin tamamı (sınıf rehberlikleri, kulüp ve projeler dahil) silinip yalnızca dosyadaki ${items.length} görev yüklenecek. Devam edilsin mi?`)) return;
    downloadAutoBackup('gorev-degistirme-oncesi');
    clearAllTasks();
  }
  showBusyState('Görevler kaydediliyor','Görev listesi güncelleniyor.');
  const count = { added: 0, updated: 0, unchanged: 0 };
  items.forEach(spec => { const r = applyTaskSpec(spec, { takeOver: true }); if (r.ok) count[r.status]++; });
  saveDB();
  renderAll();
  cancelTaskImport();
  showImportResult('Görev içe aktarma tamamlandı',[
    `${count.added} yeni görev`,
    count.updated ? `${count.updated} görev güncellendi` : '',
    count.unchanged ? `${count.unchanged} kayıt zaten aynıydı` : '',
    ...kindsInFile.map(k => `${k}: ${items.filter(i => i.kind === k).length}`)
  ].filter(Boolean), 'success');
}

function cancelTaskImport() {
  _taskIPendingData = null;
  _taskIExcelData   = [];
  _taskIHeaders     = [];
  _taskIStep1Saved  = {};
  _taskIWizardStep  = 0;
  bootstrap.Modal.getOrCreateInstance(getEl('taskImportWizardModal')).hide();
  bootstrap.Modal.getOrCreateInstance(getEl('taskImportPreviewModal')).hide();
}

function backToTaskImportWizard() {
  bootstrap.Modal.getOrCreateInstance(getEl('taskImportPreviewModal')).hide();
  _taskIWizardStep = 1;
  _taskIRenderWizardStep();
  bootstrap.Modal.getOrCreateInstance(getEl('taskImportWizardModal')).show();
}

function downloadTaskTemplate() {
  if (!window.XLSX) { showToast('Şablon üretmek için XLSX kütüphanesi gerekir.', 'warning'); return; }
  const header = ['ÖĞRETMEN NO', 'GÖREV TÜRÜ', 'GÖREV', 'ÜYELİK', 'BAŞLANGIÇ', 'BİTİŞ', 'AÇIKLAMA'];
  const rows = [
    [1, TASK_KIND_ADVISOR,  '10B',                        '',          '',           '',           ''],
    [2, TASK_KIND_CLUB,     'Satranç Kulübü',             '',          '',           '',           ''],
    [3, TASK_KIND_COMMITTEE,'Okul Disiplin Kurulu',       'Başkan',    '',           '',           ''],
    [4, TASK_KIND_COMMITTEE,'Okul Disiplin Kurulu',       'Asıl Üye',  '',           '',           ''],
    [5, TASK_KIND_COMMITTEE,'Satın Alma Komisyonu',       'Yedek Üye', '',           '',           ''],
    [6, TASK_KIND_DAYS,     'Öğretmenler Günü',           '',          '2026-11-24', '2026-11-24', 'Kutlama programı'],
    [7, TASK_KIND_DAYS,     'Kütüphane Haftası',          '',          '2027-03-22', '2027-03-28', ''],
    [8, TASK_KIND_PROJECT,  'TÜBİTAK 4006 Bilim Fuarı',   '',          '',           '',           ''],
    [9, TASK_KIND_ZUMRE,    'Matematik Zümresi',          'Başkan',    '',           '',           ''],
    [10,'Sınav Görevi',     'LGS Deneme Sınavı',          'Gözetmen',  '2027-01-16', '2027-01-16', 'Kendi türünüzü yazabilirsiniz']
  ];
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  ws['!cols'] = [{wch:13},{wch:28},{wch:28},{wch:12},{wch:12},{wch:12},{wch:30}];
  const help = XLSX.utils.aoa_to_sheet([
    ['Alan', 'Açıklama'],
    ['ÖĞRETMEN NO', 'Ayarlar > Öğretmen Numaraları bölümündeki numara (zorunlu).'],
    ['GÖREV TÜRÜ', TASK_KINDS.join(' | ') + ' — bunların dışında istediğiniz bir tür adı da yazabilirsiniz (örn. Sınav Görevi, Zümre Başkanlığı).'],
    ['GÖREV', 'Sınıf Rehber Öğretmenliği: sınıf (örn. 10B) · Kulüp: kulüp adı · Proje: proje adı · Zümre Başkanlığı: zümre adı · Kurul Komisyon Üyelikleri: kurul/komisyon adı · Belirli Gün ve Haftalar: gün/hafta adı · diğer türler: görev adı'],
    ['ÜYELİK', 'Kurul Komisyon Üyelikleri için: ' + TASK_ROLES.join(' | ') + ' (boşsa Asıl Üye). Diğer türlerde serbest metin (rol/görevi), isteğe bağlı. Rehberlik, Kulüp ve Proje için kullanılmaz.'],
    ['BAŞLANGIÇ / BİTİŞ', 'Belirli Gün ve Haftalar ile diğer türlerde isteğe bağlı: GG.AA.YYYY veya YYYY-AA-GG. Tek günlük görevde ikisine de aynı tarih yazılır.'],
    ['AÇIKLAMA', 'İsteğe bağlı. Rehberlik, Kulüp ve Proje için kullanılmaz (öğretmen kartına yazılır).']
  ]);
  help['!cols'] = [{wch:20},{wch:110}];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Görevler');
  XLSX.utils.book_append_sheet(wb, help, 'Açıklama');
  XLSX.writeFile(wb, 'gorev-aktarim-sablonu.xlsx');
}
