// Laptop layout: side menu on the left and wider content (phones stay as they are)
(function(){
const st=document.createElement('style');
st.textContent=`@media (min-width:900px){
body{font-size:17px}
header{position:fixed;left:0;top:0;bottom:0;width:250px;padding:20px 12px;overflow-y:auto}
header p{margin-bottom:18px}
nav{flex-direction:column;overflow:visible}
nav button{width:100%;text-align:left;border-bottom:0;border-left:4px solid transparent;padding:12px 14px;border-radius:8px;opacity:.85}
nav button:hover{background:rgba(255,255,255,.08)}
nav button.on{opacity:1;border-left-color:var(--pencil);background:rgba(255,255,255,.12)}
main{margin-left:250px;max-width:1150px;padding:28px 36px}
.card{padding:18px}
table{font-size:16px}
}`;
document.head.appendChild(st);
})();
