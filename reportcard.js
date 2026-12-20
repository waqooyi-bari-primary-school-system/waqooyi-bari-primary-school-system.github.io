// Better report card (PDF): logo, photo, subjects by exam, average, grade, rank, attendance, comments, signatures
(function(){
if(typeof V==='undefined'||typeof SB==='undefined'||typeof loadSet==='undefined')return;
let BR={logo:'',head:''};
async function loadBrand(){const r=await SB.from('settings').select('*');(r.data||[]).forEach(x=>{if(x.key==='logo'&&typeof x.value==='string')BR.logo=x.value;if(x.key==='head'&&typeof x.value==='string')BR.head=x.value})}
const toLogo=f=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,240/Math.max(i.width,i.height));const c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/png'))};i.onerror=no;i.src=URL.createObjectURL(f)});
const _vs=V.Settings;
V.Settings=async function(){
  await loadBrand();
  return `<div class="card"><h2>School logo and head teacher</h2>${BR.logo?`<img src="${BR.logo}" alt="Logo" style="height:70px;display:block;margin-bottom:10px">`:''}<div class="row"><input id="lg" type="file" accept="image/*" aria-label="Logo"><button class="b" onclick="saveLogo()">Save logo</button></div><div class="row"><input id="hn" placeholder="Head teacher name" value="${esc(BR.head)}"><button class="b" onclick="saveHead()">Save name</button></div><p style="margin:0;color:var(--mute);font-size:14px">The logo and the head teacher's name appear on every report card.</p></div>`+await _vs();
};
window.saveLogo=async function(){const f=$('#lg').files[0];if(!f)return alert('Choose a logo image first.');try{const d=await toLogo(f);if(await run(SB.from('settings').upsert({key:'logo',value:d}))){BR.logo=d;alert('Logo saved.');show()}}catch(e){alert('Could not read the image.')}};
window.saveHead=async function(){const n=$('#hn').value.trim();if(await run(SB.from('settings').upsert({key:'head',value:n}))){BR.head=n;alert('Saved.')}};
const subAvg=rs=>{const subs=[...new Set(rs.map(r=>r.subject))];return avg(subs.map(b=>avg(rs.filter(r=>r.subject===b).map(r=>r.score))))};
const dataUrl=async u=>{const b=await (await fetch(u)).blob();return new Promise(o=>{const fr=new FileReader();fr.onload=()=>o(fr.result);fr.readAsDataURL(b)})};
card=async function(y){
  await lib('pdf');await loadBrand();
  const s=S.find(x=>x.id===prof),rs=R0.filter(x=>x.year===y);
  if(!s||!rs.length)return alert('No results for this year.');
  const mates=S.filter(x=>x.class_id===s.class_id);
  const all=(await allRes(mates.map(x=>x.id))).filter(r=>r.year===y);
  const avgs=mates.map(m=>subAvg(all.filter(r=>r.student_id===m.id))).filter(v=>v!=null);
  const mine=subAvg(rs),rank=1+avgs.filter(v=>v>mine).length;
  const att=(await SB.from('attendance').select('status').eq('student_id',s.id).gte('day',y+'-01-01').lte('day',y+'-12-31')).data||[];
  const pr=att.filter(a=>a.status==='present').length,ab=att.length-pr;
  const exams=[...new Set(rs.map(r=>r.exam||'-'))],subs=[...new Set(rs.map(r=>r.subject))];
  const body=subs.map(b=>{const row=[b],vals=[];exams.forEach(e=>{const r=rs.find(x=>x.subject===b&&(x.exam||'-')===e);row.push(r?r.score:'');if(r)vals.push(r.score)});const a=avg(vals);row.push(f1(a),a==null?'':grade(a),a==null?'':(a>=PASS?'Pass':'Fail'));return row});
  const {jsPDF}=window.jspdf,doc=new jsPDF();
  doc.setFillColor(31,77,58);doc.rect(0,0,210,32,'F');
  let tx=14;
  if(BR.logo){try{doc.addImage(BR.logo,'PNG',10,4,24,24);tx=40}catch(e){}}
  doc.setTextColor(255);doc.setFont(undefined,'bold');doc.setFontSize(17);doc.text('Waqooyi Bari Primary School',tx,16);
  doc.setFont(undefined,'normal');doc.setFontSize(11);doc.text('Student Report Card  -  '+y,tx,24);
  doc.setTextColor(0);
  if(PH[s.id]){try{doc.addImage(await dataUrl(PH[s.id]),'JPEG',164,38,32,32)}catch(e){}}
  doc.setFont(undefined,'bold');doc.setFontSize(14);doc.text(s.name,14,46);
  doc.setFont(undefined,'normal');doc.setFontSize(11);
  doc.text('Class: '+cname(s.class_id),14,54);doc.text('Gender: '+(s.gender||'-'),14,61);doc.text('Students in class: '+mates.length,14,68);
  doc.autoTable({startY:76,head:[['Subject',...exams,'Average','Grade','Result']],body:body,theme:'grid',headStyles:{fillColor:[31,77,58]},styles:{fontSize:10}});
  let yy=doc.lastAutoTable.finalY+8;
  const need=h=>{if(yy+h>285){doc.addPage();yy=20}};
  need(30);
  doc.setDrawColor(150);doc.roundedRect(14,yy,182,24,2,2);
  doc.setFont(undefined,'bold');doc.text('Overall average: '+f1(mine)+'   Grade: '+grade(mine)+'   '+(mine>=PASS?'PASS':'FAIL'),18,yy+9);
  doc.setFont(undefined,'normal');doc.text('Position in class: '+rank+' of '+avgs.length+'      Attendance: '+pr+' present, '+ab+' absent',18,yy+18);
  yy+=34;need(60);
  doc.text("Class teacher's comment:",14,yy);doc.line(14,yy+9,196,yy+9);doc.line(14,yy+18,196,yy+18);yy+=30;
  doc.text("Head teacher's comment:",14,yy);doc.line(14,yy+9,196,yy+9);doc.line(14,yy+18,196,yy+18);yy+=34;
  need(30);
  doc.line(14,yy,70,yy);doc.line(78,yy,134,yy);doc.line(142,yy,196,yy);
  doc.setFontSize(9);doc.text('Class teacher',14,yy+5);doc.text('Head teacher'+(BR.head?': '+BR.head:''),78,yy+5);doc.text('Parent',142,yy+5);
  doc.text('Date: '+new Date().toLocaleDateString(),14,yy+14);
  doc.save('report-card-'+s.name.replace(/\s+/g,'-')+'-'+y+'.pdf');
};
})();
