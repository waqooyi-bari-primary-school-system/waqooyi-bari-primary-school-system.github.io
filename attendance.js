// Better attendance screen: date arrows, summary, big tick/cross buttons, mark all present
(function(){
if(typeof V==='undefined'||typeof SB==='undefined')return;
let M={},AL=[];
const btn=(id,st,v)=>{const on=v===st,c=st==='present'?'var(--ok)':'var(--bad)';return `<button onclick="attSet('${id}','${st}')" aria-label="${st}" style="width:50px;height:44px;border-radius:10px;border:2px solid ${c};font-size:22px;font-weight:700;cursor:pointer;${on?'background:'+c+';color:#fff':'background:transparent;color:'+c}">${st==='present'?'✓':'✗'}</button>`};
const rowHtml=(s,i)=>{const v=M[s.id];return `<div style="display:flex;align-items:center;gap:10px;padding:10px 8px;border-bottom:1px solid var(--line);border-left:5px solid ${v==='present'?'var(--ok)':v==='absent'?'var(--bad)':'transparent'}"><span style="width:26px;color:var(--mute);text-align:right">${i+1}</span><span style="flex:1;font-weight:600">${esc(s.name)}</span>${btn(s.id,'present',v)}${btn(s.id,'absent',v)}</div>`};
const paint=()=>{
  const p=AL.filter(s=>M[s.id]==='present').length,a=AL.filter(s=>M[s.id]==='absent').length,n=AL.length-p-a;
  const box=document.getElementById('attbox');if(!box)return;
  box.innerHTML=`<div class="card"><div class="stat"><div><b style="color:var(--ok)">${p}</b>Present</div><div><b style="color:var(--bad)">${a}</b>Absent</div><div><b>${n}</b>Not marked</div></div><p style="margin:10px 0 0"><button class="b" onclick="attAll()">Mark all unmarked as present</button></p></div><div class="card" style="padding:0">${AL.map(rowHtml).join('')}</div>`;
};
V.Attendance=async function(){
  AL=list();if(!AL.length)return need();
  const a=(await SB.from('attendance').select('*').eq('day',day)).data||[];M={};a.forEach(x=>M[x.student_id]=x.status);
  const nice=new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short',year:'numeric'});
  return bar()+`<div class="card"><div class="row" style="align-items:center;flex-wrap:nowrap"><button class="b" onclick="attDay(-1)" aria-label="Previous day">◀</button><div style="flex:1;text-align:center"><b>${nice}</b><br><input type="date" value="${day}" max="${today}" onchange="day=this.value||day;show()" style="margin-top:6px;max-width:190px"></div><button class="b" onclick="attDay(1)" aria-label="Next day" ${day>=today?'disabled style="opacity:.4"':''}>▶</button></div></div><div id="attbox"></div>`;
};
const _show=show;
show=async function(){await _show();if(typeof tab!=='undefined'&&tab==='Attendance')paint()};
window.attDay=function(n){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);const s=d.toISOString().slice(0,10);if(s>today)return;day=s;show()};
window.attSet=async function(id,st){
  const prev=M[id];if(prev===st)return;
  M[id]=st;paint();
  if(!await run(SB.from('attendance').upsert({student_id:id,day:day,status:st}))){if(prev)M[id]=prev;else delete M[id];paint()}
};
window.attAll=async function(){
  const rows=AL.filter(s=>!M[s.id]).map(s=>({student_id:s.id,day:day,status:'present'}));
  if(!rows.length)return alert('Everyone is already marked.');
  rows.forEach(r=>M[r.student_id]='present');paint();
  if(!await run(SB.from('attendance').upsert(rows)))show();
};
})();
