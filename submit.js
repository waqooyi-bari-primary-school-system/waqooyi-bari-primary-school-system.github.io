// Exam submission: links per class, teachers enter only their subjects, progress overview
(function(){
if(typeof V==='undefined'||typeof TABS==='undefined'||typeof SB==='undefined'||typeof loadSet==='undefined')return;
if(!TABS.admin.includes('Progress'))TABS.admin.push('Progress');
if(!TABS.admin.includes('Teaching'))TABS.admin.push('Teaching');
const base=location.origin+location.pathname;
let TS=[],wantMarks=new URLSearchParams(location.search).get('go')==='marks',wantClass=new URLSearchParams(location.search).get('class')||'';

/* ---- Open the Mark sheet straight from a link ---- */
const prevBoot=boot;
boot=async function(){
  await prevBoot();
  if(wantMarks&&me&&TABS[me.role]&&TABS[me.role].includes('Mark sheet')){
    if(wantClass&&(me.role==='admin'||C.some(c=>c.id===wantClass)))cls=wantClass;
    tab='Mark sheet';wantMarks=false;history.replaceState(null,'',location.pathname);show();
  }
};

/* ---- Teachers: only their own subjects can be typed ---- */
async function loadTS(){TS=(me&&me.role==='teacher')?((await SB.from('teacher_subjects').select('*').eq('teacher_id',me.id)).data||[]):[]}
const _show=show;
show=async function(){
  await _show();
  if(me&&me.role==='teacher'&&tab==='Mark sheet'){
    await loadTS();
    const by={};TS.forEach(t=>{(by[t.class_id]=by[t.class_id]||new Set()).add(t.subject)});
    let locked=false;
    document.querySelectorAll('.ms').forEach(i=>{const s=S.find(x=>x.id===i.dataset.s),set=s&&by[s.class_id];if(set&&!set.has(i.dataset.b)){i.disabled=true;i.title='Not your subject';i.style.opacity='.45';locked=true}});
    if(locked)$('#app').insertAdjacentHTML('afterbegin','<div class="card" style="color:var(--mute)">You can type marks only for your own subjects. The other columns are locked.</div>');
  }
};

/* ---- Admin: which teacher teaches which subject ---- */
V.Teaching=async function(){
  await loadSet();
  const P=(await SB.from('profiles').select('*').eq('role','teacher').order('full_name')).data||[];
  const TC=(await SB.from('teacher_classes').select('*')).data||[];
  const A=(await SB.from('teacher_subjects').select('*')).data||[];
  if(!SET.subjects.length)return '<div class="card">Add the subjects in Settings first.</div>';
  const cards=P.map(p=>{const mine=TC.filter(t=>t.teacher_id===p.id);
    const body=mine.length?mine.map(t=>`<div style="margin:8px 0"><b>${esc(cname(t.class_id))}</b><br>${SET.subjects.map(sub=>`<label style="margin-right:12px;display:inline-block"><input type="checkbox" style="min-width:0;flex:none" ${A.some(a=>a.teacher_id===p.id&&a.class_id===t.class_id&&a.subject===sub)?'checked':''} onchange="tsSet('${p.id}','${t.class_id}','${esc(sub)}',this.checked)"> ${esc(sub)}</label>`).join('')}</div>`).join(''):'<p style="color:var(--mute);margin:0">No class assigned yet (People tab).</p>';
    return `<div class="card"><h2>${esc(p.full_name)}</h2>${body}</div>`}).join('');
  return `<div class="card"><p style="margin:0;color:var(--mute)">Tick the subjects each teacher teaches in each class. The teacher can type marks only for those subjects. If none is ticked for a class, the teacher can type every subject there.</p></div>${cards||'<div class="card empty">No teachers yet.</div>'}`};
window.tsSet=async function(t,c,sub,on){await run(on?SB.from('teacher_subjects').insert({teacher_id:t,class_id:c,subject:sub}):SB.from('teacher_subjects').delete().eq('teacher_id',t).eq('class_id',c).eq('subject',sub))};

/* ---- Admin: progress of each exam + links for teachers ---- */
window.PG={ex:''};
window.copyLink=function(u){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(()=>alert('Link copied.'),()=>prompt('Copy this link:',u))}else prompt('Copy this link:',u)};
V.Progress=async function(){
  const EXS=(await SB.from('exams').select('*').order('created_at',{ascending:false})).data||[];
  const links=`<div class="card"><h2>Links for teachers</h2><p style="margin-top:0;color:var(--mute);font-size:14px">A teacher opens the link, logs in, and lands on the Mark sheet of that class.</p><div class="row"><button class="b" onclick="copyLink('${base}?go=marks')">Copy link: all classes</button></div>${C.map(c=>`<div class="row" style="align-items:center;justify-content:space-between"><span>${esc(c.name)}</span><button class="b" onclick="copyLink('${base}?go=marks&class=${c.id}')">Copy link</button></div>`).join('')}</div>`;
  if(!EXS.length)return links+'<div class="card empty">No exams yet. Create one in Settings.</div>';
  const e=EXS.find(x=>x.id===PG.ex)||EXS[0];PG.ex=e.id;
  const subs=e.subjects||[],classes=e.class_id?C.filter(c=>c.id===e.class_id):C;
  const R=(await allRes(S.map(s=>s.id))).filter(r=>r.exam===e.name&&r.year===e.year);
  const names={};((await SB.from('profiles').select('id,full_name')).data||[]).forEach(p=>names[p.id]=p.full_name);
  const rows=classes.map(c=>{const st=S.filter(s=>s.class_id===c.id),ids=new Set(st.map(s=>s.id));
    const cells=subs.map(b=>{const rs=R.filter(r=>r.subject===b&&ids.has(r.student_id)),have=new Set(rs.map(r=>r.student_id)).size,by=[...new Set(rs.map(r=>names[r.entered_by]).filter(Boolean))];
      const full=st.length&&have>=st.length,none=!have;
      return `<td><span class="tag ${full?'ok':none?'no':''}" style="${!full&&!none?'background:color-mix(in srgb,var(--pencil) 35%,transparent)':''}">${have}/${st.length}</span>${by.length?'<br><small style="color:var(--mute)">'+esc(by.join(', '))+'</small>':''}</td>`}).join('');
    return `<tr><td><b>${esc(c.name)}</b></td>${cells}</tr>`}).join('');
  return links+`<div class="card"><h2>Exam progress</h2><div class="row"><select onchange="PG.ex=this.value;show()" aria-label="Exam">${opts(EXS.map(z=>[z.id,z.name+' '+z.year+(z.class_id?' · '+cname(z.class_id):'')]),e.id)}</select></div><p style="margin:0;color:var(--mute);font-size:14px">Students with a mark / students in the class. Green = complete, yellow = partly done, red = nothing entered.</p></div><div class="card"><div class="scroll"><table><tr><th>Class</th>${subs.map(b=>'<th>'+esc(b)+'</th>').join('')}</tr>${rows}</table></div></div>`};
if(typeof me!=='undefined'&&me)show();
})();
