function filterTasksByKind(kind){
  const el=getEl('taskReportKind');
  if(el){ el.value=(el.value===kind)?'':kind; }   // aynı özet kutusuna tekrar basınca filtre kalkar
  renderTasks();
}

function renderDuty(){
  const places=dutyPlaceList();
  const days=schoolDays();
  const rows=places.map(place=>`<tr><th class="duty-place-head">${escapeHtml(place)}</th>${days.map(day=>{
    const teacher=DB.teachers.find(t=>t.dutyDay===day&&dutyPlaceKey(t.dutyPlace)===dutyPlaceKey(place));
    return `<td class="${teacher?'duty-filled-cell':'duty-empty-cell'}">${teacher?`<div class="duty-cell"><strong>${teacherLink(teacher)}</strong><span>${escapeHtml(teacher.branch||'')}</span></div>`:'<span>—</span>'}</td>`;
  }).join('')}</tr>`).join('');
  const count=DB.teachers.filter(t=>t.dutyDay&&t.dutyPlace).length;
  getEl('dutyContent').innerHTML=`<div class="card obs-panel"><div class="card-header d-flex align-items-center justify-content-between"><h3 class="card-title"><i class="fas fa-clipboard-check me-2"></i>Haftalık Nöbet Çizelgesi</h3><span class="small text-muted">${count} nöbet</span></div><div class="card-body p-0"><div class="table-responsive"><table class="table duty-matrix mb-0"><thead><tr><th>Nöbet Yeri</th>${days.map(day=>`<th>${day}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div></div>`;
}

function taskKindIcon(kind){ return TASK_KIND_ICONS[kind]||'fas fa-folder-open'; }

// Görev Özeti: dört başlık, her biri tıklanınca listeyi o türe göre süzer
function buildTaskSummary(all,activeKind){
  const card=kind=>{
    const rows=all.filter(r=>r.kind===kind);
    const people=new Set(rows.map(r=>r.teacherId)).size;
    const distinct=new Set(rows.map(r=>plainKey(r.title))).size;
    let sub='';
    if(kind===TASK_KIND_ADVISOR) sub=`${rows.length} sınıf`;
    else if(kind===TASK_KIND_CLUB) sub=`${distinct} kulüp · ${people} öğretmen`;
    else if(kind===TASK_KIND_PROJECT) sub=`${distinct} proje · ${people} öğretmen`;
    else if(kind===TASK_KIND_ZUMRE) sub=`${distinct} zümre · ${people} öğretmen`;
    else if(kind===TASK_KIND_COMMITTEE){
      const n=role=>rows.filter(r=>r.role===role).length;
      sub=`Başkan ${n('Başkan')} · Asıl ${n('Asıl Üye')} · Yedek ${n('Yedek Üye')}`;
    } else sub=`${distinct} görev · ${people} öğretmen`;
    return `<button type="button" class="task-sum-card${activeKind===kind?' is-active':''}" onclick="filterTasksByKind('${escapeInlineJsString(kind)}')" aria-pressed="${activeKind===kind}"><span class="task-sum-icon"><i class="${taskKindIcon(kind)}"></i></span><span class="task-sum-body"><span class="task-sum-label">${escapeHtml(kind)}</span><strong>${rows.length}</strong><small>${escapeHtml(sub)}</small></span></button>`;
  };
  const custom=[...new Set(all.map(r=>r.kind))].filter(k=>!TASK_KINDS.includes(k)).sort((a,b)=>a.localeCompare(b,'tr'));
  return `<div class="task-sum-grid">${[...TASK_KINDS,...custom].map(card).join('')}</div>`;
}

function renderTasks(){
  const all=allTaskRows();
  const teacherFilter=getEl('taskReportTeacher')?.value||'';
  const kindFilter=getEl('taskReportKind')?.value||'';
  const searchRaw=getEl('taskReportSearch')?.value||'';
  const search=normalizeText(searchRaw);
  syncTaskToolbar(teacherFilter,kindFilter,searchRaw);
  // Görev Türü süzgeci: dört başlık (+ varsa eski kayıt türleri)
  const kindSelect=getEl('taskReportKind');
  if(kindSelect){
    const kinds=[...TASK_KINDS,...[...new Set(all.map(r=>r.kind))].filter(k=>!TASK_KINDS.includes(k)).sort((a,b)=>a.localeCompare(b,'tr'))];
    kindSelect.innerHTML='<option value="">Tüm Görev Türleri</option>'+kinds.map(kind=>`<option value="${escapeHtml(kind)}">${escapeHtml(kind)}</option>`).join('');
    if([...kindSelect.options].some(o=>o.value===kindFilter)) kindSelect.value=kindFilter;
  }
  const rows=all.filter(row=>{
    const t=teacherById(row.teacherId);
    const haystack=normalizeText(`${teacherName(t)} ${t?.branch||''} ${row.kind} ${row.title} ${row.role} ${row.description} ${taskDateText(row.startDate,row.endDate)}`);
    return (!teacherFilter||row.teacherId===teacherFilter)&&(!kindFilter||row.kind===kindFilter)&&(!search||haystack.includes(search));
  }).sort(taskRowsCompare);

  let currentKind=null, body='';
  rows.forEach(row=>{
    if(row.kind!==currentKind){
      currentKind=row.kind;
      body+=`<tr class="task-group-row"><th colspan="6"><i class="${taskKindIcon(row.kind)} me-2"></i>${escapeHtml(row.kind)}<span class="task-group-count">${rows.filter(r=>r.kind===row.kind).length}</span></th></tr>`;
    }
    const t=teacherById(row.teacherId);
    const date=taskDateText(row.startDate,row.endDate);
    const key=escapeInlineJsString(row.key);
    const hint=row.source==='teacher'?' title="Öğretmen kartındaki alanı günceller"':'';
    body+=`<tr><td>${teacherLink(t)}<br><small>${escapeHtml(t?.branch||'')}</small></td><td><strong>${escapeHtml(row.title||'—')}</strong></td><td>${row.role?`<span class="task-role task-role-${escapeHtml(plainKey(row.role).replace(/\s+/g,'-'))}">${escapeHtml(row.role)}</span>`:'<span class="text-muted">—</span>'}</td><td>${date?escapeHtml(date):'<span class="text-muted">—</span>'}</td><td>${row.description?escapeHtml(row.description):'<span class="text-muted">—</span>'}</td><td class="no-print table-actions"${hint}><button class="btn btn-sm btn-outline-primary" onclick="openTaskModal('${key}')"><i class="fas fa-pen"></i></button><button class="btn btn-sm btn-outline-danger" onclick="deleteTask('${key}')"><i class="fas fa-trash"></i></button></td></tr>`;
  });
  getEl('tasksContent').innerHTML=`<div class="card obs-panel mb-3 no-print"><div class="card-header"><h3 class="card-title"><i class="fas fa-list-check me-2"></i>Görev Özeti</h3></div><div class="card-body">${all.length?buildTaskSummary(all,kindFilter):'<span class="text-muted">Kayıt yok.</span>'}</div></div><div class="card obs-panel"><div class="card-header d-flex align-items-center justify-content-between"><h3 class="card-title"><i class="fas fa-sitemap me-2"></i>Görev Listesi</h3><span class="small text-muted">${rows.length} / ${all.length} görev</span></div><div class="card-body p-0">${rows.length?`<div class="table-responsive"><table class="table table-hover mb-0 task-table"><thead><tr><th>Öğretmen</th><th>Görev</th><th>Üyelik</th><th>Tarih</th><th>Açıklama</th><th class="no-print">İşlem</th></tr></thead><tbody>${body}</tbody></table></div>`:emptyState('Seçili filtrelere uygun görev kaydı yok.')}</div></div>`;
}

function filterTasksByTeacher(teacherId){
  const el=getEl('taskReportTeacher');
  if(el){ el.value=teacherId; }
  renderTasks();
}

function syncTaskToolbar(teacherId='',kind='',search=''){
  // Her aktif filtre chip-active ile vurgulanır, tıklayınca temizlenir
  const chips=[];
  if(teacherId){
    chips.push(`<span class="soft-chip chip-clickable chip-active" title="Filtreyi kaldır" onclick="filterTasksByTeacher('')"><i class="fas fa-times me-1" style="font-size:.7rem"></i>Öğretmen: ${escapeHtml(teacherName(teacherById(teacherId)))}</span>`);
  }
  if(kind){
    chips.push(`<span class="soft-chip chip-clickable chip-active" title="Filtreyi kaldır" onclick="filterTasksByKind('${escapeInlineJsString(kind)}')"><i class="fas fa-times me-1" style="font-size:.7rem"></i>Tür: ${escapeHtml(kind)}</span>`);
  }
  if(search){
    chips.push(`<span class="soft-chip chip-clickable chip-active" title="Filtreyi kaldır" onclick="(function(){const el=getEl('taskReportSearch');if(el)el.value='';renderTasks();})()"><i class="fas fa-times me-1" style="font-size:.7rem"></i>Arama: ${escapeHtml(search)}</span>`);
  }
  const summary=getEl('taskFilterSummary');
  if(summary) summary.innerHTML=chips.length
    ? chips.join('')
    : '<span class="text-muted">Tüm görevler</span>';
  const count=getEl('taskFilterCount');
  if(count) count.textContent=chips.length?`${chips.length} etkin`:'';
}

function clearTaskFilters(){
  ['taskReportTeacher','taskReportKind','taskReportSearch'].forEach(id=>{ const el=getEl(id); if(el) el.value=''; });
  renderTasks();
}

// Seçilen/yazılan görev türü (yeni tür: "__new__" + metin kutusu)
function taskModalKind(){
  const v=getEl('taskKind')?.value||'';
  return v==='__new__'?resolveTaskKind(getEl('taskKindNew')?.value||''):v;
}

// Görev türüne göre formda yalnızca ilgili alanlar görünür
function onTaskKindChange(){
  const sel=getEl('taskKind')?.value||'';
  const kind=taskModalKind();
  const stored=!!sel&&!isTeacherFieldKind(kind);
  const show=(id,on)=>{ const el=getEl(id); if(el) el.classList.toggle('d-none',!on); };
  show('taskGroupKindNew',sel==='__new__');
  show('taskGroupClass',kind===TASK_KIND_ADVISOR);
  show('taskGroupTitle',!!sel&&kind!==TASK_KIND_ADVISOR);
  show('taskGroupRole',kind===TASK_KIND_COMMITTEE);
  show('taskGroupRoleText',stored&&kind!==TASK_KIND_COMMITTEE);
  show('taskGroupStart',stored);
  show('taskGroupEnd',stored);
  show('taskGroupDesc',stored);
  const label=getEl('taskTitleLabel');
  if(label) label.textContent=kind===TASK_KIND_CLUB?'Kulüp Adı':kind===TASK_KIND_PROJECT?'Proje Adı':kind===TASK_KIND_COMMITTEE?'Kurul / Komisyon Adı':kind===TASK_KIND_DAYS?'Gün / Hafta Adı':'Görev Adı';
  const hint=getEl('taskKindHint');
  if(hint) hint.textContent=isTeacherFieldKind(kind)?'Bu bilgi öğretmen kartındaki '+(kind===TASK_KIND_ADVISOR?'"Sınıfı"':kind===TASK_KIND_CLUB?'"Kulüp"':'"Proje"')+' alanına yazılır.':'';
}

function openTaskModal(key='',teacherId=''){
  if(typeof isAdminUser==='function' && !isAdminUser()){
    showToast('Görev ekleme/düzenleme için admin yetkisi gerekir.','warning');
    return;
  }
  const row=key?allTaskRows().find(r=>r.key===key):null;
  fillDynamicSelects(row?.kind);
  const filterKind=getEl('taskReportKind')?.value||'';
  getEl('taskModalTitle').textContent=row?'Görev Düzenle':'Görev Ekle';
  getEl('taskId').value=row?.key||'';
  getEl('taskTeacher').value=row?.teacherId||teacherId||getEl('taskReportTeacher')?.value||sortedTeachers()[0]?.id||'';
  const kind=row?row.kind:(filterKind||TASK_KIND_COMMITTEE);
  getEl('taskKind').value=kind;
  if(getEl('taskKind').value!==kind) getEl('taskKind').value=TASK_KIND_COMMITTEE;
  getEl('taskKindNew').value='';
  getEl('taskClass').value=kind===TASK_KIND_ADVISOR?cleanClassName(row?.title):'';
  getEl('taskTitle').value=kind===TASK_KIND_ADVISOR?'':(row?.title||'');
  getEl('taskRole').value=(kind===TASK_KIND_COMMITTEE&&row?.role)||'Asıl Üye';
  getEl('taskRoleText').value=kind===TASK_KIND_COMMITTEE?'':(row?.role||'');
  getEl('taskDescription').value=row?.description||'';
  getEl('taskStartDate').value=row?.startDate||'';
  getEl('taskEndDate').value=row?.endDate||'';
  onTaskKindChange();
  bootstrap.Modal.getOrCreateInstance(getEl('taskModal')).show();
}

// Öğretmen sayfasından / öğretmen düzenleme ekranından o öğretmene görev ekle
function openTaskModalForTeacher(teacherId){ openTaskModal('',teacherId); }
function addTaskFromTeacherModal(teacherId){
  const modalEl=getEl('teacherModal');
  const open=()=>openTaskModal('',teacherId);
  if(modalEl&&bootstrap.Modal.getInstance(modalEl)){
    modalEl.addEventListener('hidden.bs.modal',open,{once:true});
    bootstrap.Modal.getInstance(modalEl).hide();
  } else open();
}

function saveTaskForm(){
  if(typeof isAdminUser==='function' && !isAdminUser()){
    showToast('Görev kaydetmek için admin yetkisi gerekir.','warning');
    return;
  }
  const kind=taskModalKind();
  const spec={
    teacherId:getEl('taskTeacher').value,
    kind,
    title:kind===TASK_KIND_ADVISOR?getEl('taskClass').value:getEl('taskTitle').value.trim(),
    role:kind===TASK_KIND_COMMITTEE?getEl('taskRole').value:(getEl('taskRoleText').value||'').trim(),
    description:getEl('taskDescription').value.trim(),
    startDate:getEl('taskStartDate').value,
    endDate:getEl('taskEndDate').value
  };
  const result=applyTaskSpec(spec,{oldKey:getEl('taskId').value});
  if(!result.ok){ showToast(result.message,'warning',5000); return; }
  saveDB();
  bootstrap.Modal.getInstance(getEl('taskModal')).hide();
  renderAll();
  showToast('Görev kaydedildi.','success');
}

function deleteTask(key){
  if(typeof isAdminUser==='function' && !isAdminUser()){
    showToast('Görev silmek için admin yetkisi gerekir.','warning');
    return;
  }
  const row=allTaskRows().find(r=>r.key===key);
  if(!row) return;
  const who=teacherName(teacherById(row.teacherId));
  const text=row.source==='teacher'
    ?`${who} için "${row.title}" ${row.kind===TASK_KIND_CLUB?'kulüp görevi':row.kind===TASK_KIND_PROJECT?'proje görevi':'sınıf rehberliği'} kaldırılsın mı? (Öğretmen kartındaki alan temizlenir.)`
    :'Bu görev kaydı silinsin mi?';
  if(!confirm(text)) return;
  removeTaskRow(key);
  saveDB();
  renderAll();
  showToast('Görev silindi.','success');
}
