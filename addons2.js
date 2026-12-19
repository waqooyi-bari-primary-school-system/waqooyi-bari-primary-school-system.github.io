// Add-ons part 2: announcements, parent messages, exams, mark sheet, lesson plans, forgot password
(function(){
if(typeof V==='undefined'||typeof TABS==='undefined'||typeof SB==='undefined'||typeof loadSet==='undefined')return;
/* ---------- Announcements ---------- */
V.News=async function(){
  const r=(await SB.from('announcements').select('*').order('created_at',{ascending:false}).limit(50)).data||[];
  const form=me.role==='admin'?`<div class="card"><h2>New announcement</h2><div class="row"><input id="nt" placeholder="Title"><select id="nk" aria-label="Class">${clsAll('')}</select></div><div class="row"><textarea id="nb" rows="3" placeholder="Message" style="${TA}"></textarea></div><button class="b" onclick="postNews()">Post</button></div>`:'';
  const items=r.map(a=>`<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>${esc(a.title)}</b>${a.class_id?` <span class="tag ok">${esc(cname(a.class_id))}</span>`:''}${me.role==='admin'?` <button class="x" aria-label="Delete" onclick="delNews('${a.id}')">×</button>`:''}<br>${esc(a.body||'').replace(/\n/g,'<br>')}<br><small style="color:var(--mute)">${esc(a.author||'')} · ${fmt(a.created_at)}</small></div>`).join('');
  return form+'<div class="card"><h2>Announcements</h2>'+(items||'<div class="empty">No announcements yet.</div>')+'</div>'};
window.postNews=async function(){const t=$('#nt').value.trim();if(!t)return alert('Write a title.');if(await run(SB.from('announcements').insert({title:t,body:$('#nb').value.trim(),class_id:$('#nk').value||null,author:me.full_name||''})))show()};
window.delNews=async function(id){if(confirm('Delete this announcement?')&&await run(SB.from('announcements').delete().eq('id',id)))show()};

/* ---------- Parent messages (WhatsApp / SMS links) ---------- */
window.MM={m:'absent',e:'',t:'',y:YEAR,day:today,month:today.slice(0,7)};
window.mmSet=function(k,v){MM[k]=v;show()};
const tel=s=>(s.parent_phone||'').replace(/\D/g,'');
const links=(s,m)=>{const t=tel(s),text='Dear parent, '+m+' - Waqooyi Bari Primary School';return t?'<a style="'+BTN+'" target="_blank" rel="noopener" href="https://wa.me/'+t+'?text='+encodeURIComponent(text)+'">WhatsApp</a><a style="'+BTN+'" href="sms:+'+t+'?body='+encodeURIComponent(text)+'">SMS</a>':'<span class="tag no">No phone</span>'};
V.Messages=async function(){
  const L=list();if(!L.length)return need();await loadSet();
  let items=[],extra='';
  const types=[['absent','Absent'],['fees','Fee unpaid'],['results','Results'],['custom','Custom message']];
  if(MM.m==='absent'){
    extra=`<div class="row"><input type="date" value="${MM.day}" max="${today}" onchange="mmSet('day',this.value||MM.day)"></div>`;
    const a=(await SB.from('attendance').select('*').eq('day',MM.day)).data||[];
    const ab=new Set(a.filter(x=>x.status==='absent').map(x=>x.student_id));
    items=L.filter(s=>ab.has(s.id)).map(s=>[s,s.name+' was absent from school on '+MM.day+'.']);
  }else if(MM.m==='fees'){
    extra=`<div class="row"><input type="month" value="${MM.month}" onchange="mmSet('month',this.value||MM.month)"></div>`;
    const f=(await SB.from('fees').select('*').eq('month',MM.month)).data||[];
    const paid=new Set(f.map(x=>x.student_id));
    items=L.filter(s=>!paid.has(s.id)).map(s=>[s,'the school fee of $'+SET.fee+' for '+MM.month+' for '+s.name+' has not been paid yet.']);
  }else if(MM.m==='results'){
    const R=await allRes(L.map(s=>s.id));
    const exams=[...new Set(R.map(r=>r.exam).filter(Boolean))].sort();
    extra=`<div class="row"><select onchange="mmSet('e',this.value)"><option value="">All exams</option>${opts(exams.map(x=>[x,x]),MM.e)}</select><input value="${esc(MM.y)}" inputmode="numeric" aria-label="Year" onchange="mmSet('y',this.value.trim()||YEAR)"></div>`;
    items=L.map(s=>{const rs=R.filter(r=>r.student_id===s.id&&r.year===MM.y&&(!MM.e||r.exam===MM.e));if(!rs.length)return null;const av=avg(rs.map(r=>r.score));return [s,'results for '+s.name+(MM.e?' ('+MM.e+')':'')+' '+MM.y+': '+rs.map(r=>r.subject+' '+r.score).join(', ')+'. Average: '+f1(av)+' (grade '+grade(av)+').']}).filter(Boolean);
  }else{
    extra=`<div class="row"><textarea rows="3" placeholder="Write your message" style="${TA}" oninput="MM.t=this.value">${esc(MM.t)}</textarea></div>`;
    items=L.map(s=>[s,MM.t||'(write a message above)']);
  }
  const rows=items.map(x=>'<tr><td>'+esc(x[0].name)+'</td><td>'+links(x[0],x[1])+'</td></tr>').join('');
  return bar()+`<div class="card"><h2>Message parents</h2><div class="row"><select onchange="mmSet('m',this.value)">${opts(types,MM.m)}</select></div>${extra}</div><div class="card">${rows?'<table>'+rows+'</table><p style="color:var(--mute);font-size:14px;margin:8px 0 0">Phone numbers need the country code (252...). Tap WhatsApp or SMS for each parent.</p>':'<div class="empty">No parents to message for this choice.</div>'}</div>`};

/* ---------- Exams + mark sheet ---------- */
let EX=[];
async function loadEx(){EX=(await SB.from('exams').select('*').order('created_at',{ascending:false})).data||[]}
window.MS={ex:''};let MSD={e:null,subs:[],rows:[]};
V.Exams=async function(){
  await loadEx();await loadSet();
  const rows=EX.map(e=>`<tr><td><b>${esc(e.name)}</b> ${esc(e.year)}</td><td>${e.class_id?esc(cname(e.class_id)):'All classes'}</td><td>${esc((e.subjects||[]).join(', '))}</td><td><button class="x" aria-label="Delete" onclick="delExam('${e.id}')">×</button></td></tr>`).join('');
  const subs=SET.subjects.map(s=>`<label style="margin-right:12px;display:inline-block"><input type="checkbox" class="xs" value="${esc(s)}" checked style="min-width:0;flex:none"> ${esc(s)}</label>`).join('');
  return `<div class="card"><h2>New exam</h2><div class="row"><input id="xn" placeholder="Exam name (e.g. Month 1)"><input id="xy" value="${YEAR}" inputmode="numeric" aria-label="Year"></div><div class="row"><select id="xc" aria-label="Class">${clsAll('')}</select></div><p style="margin:6px 0">Subjects in this exam:</p>${subs||'<p style="color:var(--mute)">Add the subjects above first.</p>'}<p style="margin:10px 0 0"><button class="b" onclick="addExam()">Create exam</button></p></div><div class="card"><h2>Exams</h2>${rows?`<div class="scroll"><table><tr><th>Exam</th><th>Class</th><th>Subjects</th><th></th></tr>${rows}</table></div>`:'<div class="empty">No exams yet.</div>'}</div>`};
window.addExam=async function(){const n=$('#xn').value.trim(),subs=[...document.querySelectorAll('.xs:checked')].map(x=>x.value);if(!n)return alert('Enter the exam name.');if(!subs.length)return alert('Choose at least one subject.');if(await run(SB.from('exams').insert({name:n,year:$('#xy').value.trim()||YEAR,class_id:$('#xc').value||null,subjects:subs})))show()};
window.delExam=async function(id){if(confirm('Delete this exam? Results already entered stay.')&&await run(SB.from('exams').delete().eq('id',id)))show()};
V['Mark sheet']=async function(){
  const L=list();if(!L.length)return need();await loadEx();
  const exs=EX.filter(e=>!e.class_id||!cls||e.class_id===cls);
  if(!exs.length)return bar()+'<div class="card empty">No exam for this class yet. The admin creates exams in Settings.</div>';
  const e=exs.find(x=>x.id===MS.ex)||exs[0];MS.ex=e.id;
  const subs=e.subjects||[];
  const stud=L.filter(s=>!e.class_id||s.class_id===e.class_id);
  const R=(await allRes(stud.map(s=>s.id))).filter(r=>r.exam===e.name&&r.year===e.year);
  const get=(sid,b)=>R.find(r=>r.student_id===sid&&r.subject===b);
  const rows=stud.map(s=>{const sc=subs.map(b=>{const r=get(s.id,b);return r?r.score:null});const have=sc.filter(v=>v!=null),tot=have.reduce((a,b)=>a+b,0);return {s:s,sc:sc,tot:tot,av:have.length?tot/have.length:null,n:have.length}});
  const ranked=rows.filter(x=>x.av!=null).sort((a,b)=>b.tot-a.tot);
  rows.forEach(x=>{x.rank=x.av==null?'':ranked.indexOf(x)+1});
  MSD={e:e,subs:subs,rows:rows};
  const tr=rows.map(x=>`<tr><td>${esc(x.s.name)}</td>${subs.map((b,i)=>{const r=get(x.s.id,b);const lock=r&&!(me.role==='admin'||r.entered_by===me.id);return `<td><input class="ms" data-s="${x.s.id}" data-b="${esc(b)}" data-r="${r?r.id:''}" data-o="${x.sc[i]??''}" value="${x.sc[i]??''}" type="number" min="0" max="100" inputmode="decimal" aria-label="${esc(b)}" style="min-width:58px;width:66px;padding:6px" ${lock?'disabled':''}></td>`}).join('')}<td>${x.n?x.tot:''}</td><td>${f1(x.av)}</td><td>${x.av==null?'':grade(x.av)}</td><td>${x.rank}</td></tr>`).join('');
  return bar()+`<div class="card"><h2>Mark sheet</h2><div class="row"><select onchange="MS.ex=this.value;show()" aria-label="Exam">${opts(exs.map(z=>[z.id,z.name+' '+z.year+(z.class_id?' · '+cname(z.class_id):'')]),e.id)}</select></div><p style="margin:0;color:var(--mute);font-size:14px">Type each student's score (0-100) for every subject, then press Save. Total, average, grade and rank update after saving.</p></div><div class="card"><div class="scroll"><table><tr><th>Student</th>${subs.map(b=>'<th>'+esc(b)+'</th>').join('')}<th>Total</th><th>Avg</th><th>Grade</th><th>Rank</th></tr>${tr}</table></div><p style="margin:10px 0 0"><button class="b" onclick="saveMarks()">Save marks</button> <button class="b" onclick="exMarks()">Excel</button> <button class="b" onclick="pdfMarks()">PDF</button></p></div>`};
window.saveMarks=async function(){
  const e=MSD.e,ins=[],ups=[];
  document.querySelectorAll('.ms').forEach(i=>{if(i.disabled)return;const v=i.value.trim();if(v===''||v===i.dataset.o)return;const n=parseFloat(v);if(isNaN(n)||n<0||n>100)return;
    if(i.dataset.r)ups.push([i.dataset.r,n]);else{const s=S.find(x=>x.id===i.dataset.s);ins.push({student_id:i.dataset.s,subject:i.dataset.b,exam:e.name,year:e.year,score:n,class_name:cname(s.class_id)})}});
  if(!ins.length&&!ups.length)return alert('Nothing new to save.');
  if(ins.length&&!await run(SB.from('results').insert(ins)))return;
  for(const u of ups){if(!await run(SB.from('results').update({score:u[1]}).eq('id',u[0])))return}
  show()};
window.exMarks=async function(){await lib('xlsx');const a=[['Rank','Student',...MSD.subs,'Total','Average','Grade']];MSD.rows.forEach(x=>a.push([x.rank,x.s.name,...x.sc.map(v=>v==null?'':v),x.n?x.tot:'',x.av==null?'':+x.av.toFixed(1),x.av==null?'':grade(x.av)]));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Marks');XLSX.writeFile(wb,'marks-'+MSD.e.name+'-'+MSD.e.year+'.xlsx')};
window.pdfMarks=async function(){await lib('pdf');const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'landscape'});doc.setFontSize(14);doc.text('Waqooyi Bari Primary School - '+MSD.e.name+' '+MSD.e.year,14,15);
  doc.autoTable({startY:22,head:[['#','Student',...MSD.subs,'Total','Avg','Grade']],body:MSD.rows.map(x=>[x.rank,x.s.name,...x.sc.map(v=>v==null?'':v),x.n?x.tot:'',f1(x.av),x.av==null?'':grade(x.av)])});doc.save('marks-'+MSD.e.name+'-'+MSD.e.year+'.pdf')};

/* ---------- Lesson plans ---------- */
window.LP={edit:null};let PLANS=[];
const sec=(t,x)=>x?`<p style="margin:6px 0"><b>${t}:</b><br>${esc(x).replace(/\n/g,'<br>')}</p>`:'';
V['Lesson plans']=async function(){
  await loadSet();
  PLANS=(await SB.from('lesson_plans').select('*').order('plan_date',{ascending:false}).limit(100)).data||[];
  const e=LP.edit?PLANS.find(x=>x.id===LP.edit):null;
  const v=k=>esc(e?(e[k]||''):'');
  const subj=SET.subjects.length?`<select id="lps" aria-label="Subject">${opts(SET.subjects.map(x=>[x,x]),e?e.subject:'')}</select>`:`<input id="lps" placeholder="Subject" value="${v('subject')}">`;
  const ta=(id,ph,k)=>`<div class="row"><textarea id="${id}" rows="3" placeholder="${ph}" style="${TA}">${v(k)}</textarea></div>`;
  const form=(me.role==='admin'&&!e)?'':`<div class="card"><h2>${e?'Edit lesson plan':'New lesson plan'}</h2><div class="row"><select id="lpc" aria-label="Class">${opts(C.map(c=>[c.id,c.name]),e?e.class_id:cls)}</select>${subj}</div><div class="row"><input id="lpd" type="date" value="${e?e.plan_date:today}"><input id="lpt" placeholder="Topic / lesson title" value="${v('topic')}"></div>${ta('lpo','Objectives (what students will learn)','objectives')}${ta('lpm','Materials / resources','materials')}${ta('lpa','Activities (steps of the lesson)','activities')}${ta('lpe','Assessment (how you will check learning)','assessment')}<button class="b" onclick="savePlan()">Save</button>${e?' <button class="b" style="background:var(--bad)" onclick="LP.edit=null;show()">Cancel</button>':''}</div>`;
  const items=PLANS.map(p=>{const own=p.teacher_id===me.id;return `<details style="padding:8px 0;border-bottom:1px solid var(--line)"><summary><b>${esc(p.topic)}</b> · ${esc(p.subject||'')} · ${esc(cname(p.class_id))} · ${p.plan_date} ${p.status==='approved'?'<span class="tag ok">Approved</span>':''}${me.role==='admin'?' · '+esc(p.teacher_name||''):''}</summary><div style="padding:8px 0">${sec('Objectives',p.objectives)}${sec('Materials',p.materials)}${sec('Activities',p.activities)}${sec('Assessment',p.assessment)}${p.feedback?`<p><b>Admin feedback:</b><br>${esc(p.feedback).replace(/\n/g,'<br>')}</p>`:''}${me.role==='admin'?`<div class="row"><textarea id="fb${p.id}" rows="2" placeholder="Feedback for the teacher" style="${TA}">${esc(p.feedback||'')}</textarea></div><button class="b" onclick="reviewPlan('${p.id}',true)">Approve</button> <button class="b" onclick="reviewPlan('${p.id}',false)">Save feedback</button> `:''}${own?`<button class="b" onclick="editPlan('${p.id}')">Edit</button> <button class="b" style="background:var(--bad)" onclick="delPlan('${p.id}')">Delete</button> `:''}<button class="b" onclick="printPlan('${p.id}')">Print</button></div></details>`}).join('');
  return form+`<div class="card"><h2>${me.role==='admin'?'All lesson plans':'My lesson plans'}</h2>${items||'<div class="empty">No lesson plans yet.</div>'}</div>`};
window.savePlan=async function(){const t=$('#lpt').value.trim();if(!t)return alert('Enter the lesson topic.');
  const o={class_id:$('#lpc').value||null,subject:$('#lps').value.trim(),plan_date:$('#lpd').value||today,topic:t,objectives:$('#lpo').value.trim(),materials:$('#lpm').value.trim(),activities:$('#lpa').value.trim(),assessment:$('#lpe').value.trim()};
  const q=LP.edit?SB.from('lesson_plans').update(o).eq('id',LP.edit):SB.from('lesson_plans').insert(Object.assign(o,{teacher_name:me.full_name||''}));
  if(await run(q)){LP.edit=null;show()}};
window.editPlan=function(id){LP.edit=id;show().then(()=>window.scrollTo(0,0))};
window.delPlan=async function(id){if(confirm('Delete this lesson plan?')&&await run(SB.from('lesson_plans').delete().eq('id',id)))show()};
window.reviewPlan=async function(id,ok){const f=$('#fb'+id).value.trim();const o={feedback:f};if(ok)o.status='approved';if(await run(SB.from('lesson_plans').update(o).eq('id',id)))show()};
window.printPlan=function(id){const p=PLANS.find(x=>x.id===id);if(!p)return;const w=window.open('','_blank');if(!w)return alert('Please allow pop-ups to print.');
  const row=(t,x)=>x?'<p><b>'+t+':</b><br>'+esc(x).replace(/\n/g,'<br>')+'</p>':'';
  w.document.write('<title>Lesson plan</title><body style="font:16px/1.5 Arial,sans-serif;padding:24px"><h2>Waqooyi Bari Primary School - Lesson plan</h2><p><b>Teacher:</b> '+esc(p.teacher_name||'')+'<br><b>Class:</b> '+esc(cname(p.class_id))+' &nbsp; <b>Subject:</b> '+esc(p.subject||'')+' &nbsp; <b>Date:</b> '+p.plan_date+'<br><b>Topic:</b> '+esc(p.topic)+'</p>'+row('Objectives',p.objectives)+row('Materials',p.materials)+row('Activities',p.activities)+row('Assessment',p.assessment)+row('Admin feedback',p.feedback));
  w.document.close();w.focus();w.print()};

/* ---------- Keep only the important tabs ---------- */
const _vs=V.Settings;
V.Settings=async function(){return (await _vs())+(await V.Exams())};
TABS.admin=['Students','Attendance','Monthly','Mark sheet','Records','Fees','Discipline','Messages','Lesson plans','News','People','Settings','Backup'];
TABS.teacher=['Attendance','Monthly','Mark sheet','Records','Lesson plans','News'];

/* ---------- Forgot password ---------- */
const base=location.origin+location.pathname;
let isReset=new URLSearchParams(location.search).get('reset')==='1';
const forgotHtml=()=>`<div class="card"><h2>Forgot your password?</h2><div class="row"><input id="fe" type="email" placeholder="Your email" autocomplete="username"><button class="b" onclick="forgot()">Send reset link</button></div></div>`;
const resetHtml=()=>`<div class="card"><h2>Set a new password</h2><div class="row"><input id="np" type="password" placeholder="New password (6+ characters)" autocomplete="new-password"><button class="b" onclick="setNewPw()">Save password</button></div></div>`;
window.forgot=async function(){const e=$('#fe').value.trim();if(!e)return alert('Enter your email.');const r=await SB.auth.resetPasswordForEmail(e,{redirectTo:base+'?reset=1'});if(r.error)return alert(r.error.message);alert('If this email has an account, a reset link was sent. Check your inbox and spam folder.')};
window.setNewPw=async function(){const p=$('#np').value;if(p.length<6)return alert('Password must be at least 6 characters.');const r=await SB.auth.updateUser({password:p});if(r.error)return alert(r.error.message);alert('Password changed.');isReset=false;history.replaceState(null,'',base);boot()};
const prevBoot=boot;
boot=async function(){
  if(isReset){const {data:{session}}=await SB.auth.getSession();if(session){$('#nav').innerHTML='';$('#who').textContent='School management system';$('#app').innerHTML=resetHtml();return}}
  await prevBoot();
  if(document.getElementById('e')&&!document.getElementById('fe'))$('#app').insertAdjacentHTML('beforeend',forgotHtml());
};
boot();
})();
