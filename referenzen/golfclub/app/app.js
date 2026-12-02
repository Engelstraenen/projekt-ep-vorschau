(()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const H=[[4,345],[3,152],[5,488],[4,362],[4,331],[3,168],[4,398],[5,472],[4,356],[4,370],[3,141],[5,505],[4,340],[4,385],[3,175],[4,352],[5,480],[4,360]];
const HCPI=[7,15,3,9,13,17,1,5,11,8,18,2,14,6,16,10,4,12];
const st=JSON.parse(localStorage.getItem('hw-app')||'{}');st.s=st.s||Array(18).fill(0);st.h=st.h||0;st.b=st.b||[];
const save=()=>localStorage.setItem('hw-app',JSON.stringify(st));
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2200)};
$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','page');$$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+b.dataset.v));scrollTo(0,0)});
/* Startzeiten */
let day=0,slot=null;const rnd=s=>{const x=Math.sin(s)*1e4;return x-Math.floor(x)};
const wd=['So','Mo','Di','Mi','Do','Fr','Sa'];
for(let k=0;k<14;k++){const d=new Date();d.setDate(d.getDate()+k);const b=document.createElement('button');b.className='chip';b.innerHTML=(k?wd[d.getDay()]:'Heute')+'<br><b>'+d.getDate()+'.</b>';b.setAttribute('aria-pressed',k===0);b.dataset.l=d.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'});b.onclick=()=>{day=k;$$('#adays .chip').forEach((x,j)=>x.setAttribute('aria-pressed',j===k));slots()};$('#adays').append(b)}
function slots(){const g=$('#aslots');g.innerHTML='';slot=null;for(let h=7;h<20;h++)for(let m of[0,30]){const t=`${String(h).padStart(2,'0')}:${m?'30':'00'}`;const b=document.createElement('button');b.className='chip';b.textContent=t;b.setAttribute('aria-pressed',false);if(rnd(h*60+m+day*13)<.45)b.disabled=true;b.onclick=()=>{slot=t;$$('#aslots .chip').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#ainfo').textContent=`${$('#adays [aria-pressed=true]').dataset.l}, ${t} Uhr · Mitglied, kostenlos`};g.append(b)}$('#ainfo').textContent='Freie Zeit antippen.'}
slots();
function mine(){$('#mine').innerHTML=st.b.length?st.b.map((x,i)=>`<div class="tot" style="margin:0 0 8px"><span>${x}</span><button class="chip" data-del="${i}" style="min-height:44px">Storno</button></div>`).join(''):'<p class="note">Noch keine Buchung.</p>';$$('[data-del]').forEach(b=>b.onclick=()=>{st.b.splice(+b.dataset.del,1);save();mine();toast('Storniert')})}
$('#abook').onclick=()=>{if(!slot)return toast('Bitte eine Zeit wählen');st.b.push($('#ainfo').textContent.split(' ·')[0]);save();mine();toast('Gebucht (Demo)');slots()};mine();
/* Scorekarte */
function sc(){const i=st.h;$('#hn').textContent=i+1;$('#hp').textContent=H[i][0];$('#hm').textContent=H[i][1];$('#strokes').textContent=st.s[i]||H[i][0];
let tot=0,par=0,stb=0;st.s.forEach((v,k)=>{if(v){tot+=v;par+=H[k][0];const extra=Math.floor(40/18)+(HCPI[k]<=40%18?1:0);stb+=Math.max(0,2+H[k][0]+extra-v)}});
$('#tot').textContent=tot;$('#topar').textContent=(tot-par>0?'+':'')+(tot-par);$('#stb').textContent=stb;
let r1='<tr><th>Loch</th>',r2='<tr><th>Par</th>',r3='<tr><th>Schl.</th>';for(let k=0;k<18;k++){if(k===9){r1+='</tr>';}r1+=`<td>${k+1}</td>`;r2+=`<td>${H[k][0]}</td>`;r3+=`<td>${st.s[k]||'·'}</td>`}
$('#sct').innerHTML=r1+'</tr>'+r2+'</tr>'+r3+'</tr>';save()}
const cur=()=>st.s[st.h]||H[st.h][0];
$('#plus').onclick=()=>{st.s[st.h]=Math.min(15,cur()+1);sc()};$('#minus').onclick=()=>{st.s[st.h]=Math.max(1,cur()-1);sc()};
$('#next').onclick=()=>{if(!st.s[st.h])st.s[st.h]=H[st.h][0];st.h=Math.min(17,st.h+1);sc()};$('#prev').onclick=()=>{st.h=Math.max(0,st.h-1);sc()};
$('#reset').onclick=()=>{st.s=Array(18).fill(0);st.h=0;sc();toast('Neue Runde')};sc();
/* QR */
let q='';const fin=(x,y)=>`<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x+1}" y="${y+1}" width="5" height="5" fill="#fff"/><rect x="${x+2}" y="${y+2}" width="3" height="3"/>`;q+=fin(0,0)+fin(14,0)+fin(0,14);for(let y=0;y<21;y++)for(let x=0;x<21;x++){if((x<8&&y<8)||(x>12&&y<8)||(x<8&&y>12))continue;if(rnd(x*31+y*17)>.52)q+=`<rect x="${x}" y="${y}" width="1" height="1"/>`}$('#aqr').innerHTML=`<g fill="#1f2a1f">${q}</g>`;
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
