const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const NL=String.fromCharCode(10);
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1200)};
const setStatus=(el,msg,ok)=>{el.textContent=msg;el.className='status '+(ok?'ok':'err')};
const pad=n=>String(n).padStart(2,'0');

/* navigation */
const tools=$$('.tool');
const nav=$('#nav');
tools.forEach(t=>{const b=document.createElement('button');b.dataset.id=t.id;b.innerHTML='<i>'+esc(t.dataset.icon)+'</i>'+esc(t.dataset.title);b.onclick=()=>open(t.id);nav.appendChild(b)});
function open(id){if(!$('#'+id))id='t-json';tools.forEach(t=>t.classList.toggle('on',t.id===id));$$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.id===id));location.hash=id.slice(2);document.title=$('#'+id).dataset.title+' - Toolbelt'}
$('#filter').oninput=e=>{const q=e.target.value.toLowerCase();$$('#nav button').forEach(b=>b.style.display=b.textContent.toLowerCase().includes(q)?'':'none')};
$('#filter').onkeydown=e=>{if(e.key==='Enter'){const b=$$('#nav button').find(x=>x.style.display!=='none');if(b)b.click()}};

/* persistence and copy */
$$('textarea:not([readonly]),input[id]').forEach(el=>{if(el.type==='checkbox'||el.type==='color'||el.id==='filter')return;const k='tb:'+el.id;const v=localStorage.getItem(k);if(v!==null)el.value=v;el.addEventListener('input',()=>localStorage.setItem(k,el.value))});
$$('[data-copy]').forEach(b=>b.onclick=async()=>{const el=$(b.dataset.copy);try{await navigator.clipboard.writeText(el.value??el.textContent);toast('Copied')}catch{toast('Copy failed')}});

/* JSON */
const sortKeys=v=>Array.isArray(v)?v.map(sortKeys):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortKeys(v[k])])):v;
function jsonRun(min){const st=$('#json-status');try{let v=JSON.parse($('#json-in').value);if($('#json-sort').checked)v=sortKeys(v);$('#json-out').value=min?JSON.stringify(v):JSON.stringify(v,null,+$('#json-indent').value);setStatus(st,'Valid JSON',true)}catch(e){setStatus(st,e.message,false)}}
$('#json-fmt').onclick=()=>jsonRun(false);$('#json-min').onclick=()=>jsonRun(true);

/* JWT */
const b64uDecode=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))};
function jwtRun(){const v=$('#jwt-in').value.trim(),out=$('#jwt-out');if(!v){out.value='';return}try{const p=v.split('.');if(p.length<2)throw Error('Not a JWT');const h=JSON.parse(b64uDecode(p[0])),pl=JSON.parse(b64uDecode(p[1]));let extra='';['iat','nbf','exp'].forEach(k=>{if(typeof pl[k]==='number')extra+=k+': '+new Date(pl[k]*1000).toISOString()+NL});const st=typeof pl.exp==='number'?(pl.exp*1000<Date.now()?'EXPIRED':'Not expired'):'No exp claim';out.value='HEADER'+NL+JSON.stringify(h,null,2)+NL+NL+'PAYLOAD'+NL+JSON.stringify(pl,null,2)+NL+NL+extra+'Status: '+st+NL+'(signature is not verified)'}catch(e){out.value='Error: '+e.message}}
$('#jwt-in').oninput=jwtRun;jwtRun();

/* Base64 and URL */
const b64e=s=>{let r='';new TextEncoder().encode(s).forEach(x=>r+=String.fromCharCode(x));return btoa(r)};
const b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0)));
const modes={b64e,b64d,urle:encodeURIComponent,urld:decodeURIComponent};
$$('[data-m]').forEach(b=>b.onclick=()=>{const st=$('#b64-status');try{$('#b64-out').value=modes[b.dataset.m]($('#b64-in').value);setStatus(st,'Done',true)}catch(e){setStatus(st,'Invalid input',false)}});

/* Hash */
async function hashRun(){const d=new TextEncoder().encode($('#hash-in').value);const rows=[];for(const a of ['SHA-1','SHA-256','SHA-384','SHA-512']){const h=await crypto.subtle.digest(a,d);rows.push(a+NL+[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')+NL)}$('#hash-out').value=rows.join(NL)}
$('#hash-in').oninput=hashRun;hashRun();

/* Regex */
function rxRun(){const out=$('#rx-out'),list=$('#rx-list'),st=$('#rx-status'),t=$('#rx-text').value,pat=$('#rx-pat').value;if(!pat){out.textContent='';list.textContent='';st.textContent='';return}try{let f=$('#rx-flags').value;if(!f.includes('g'))f+='g';const ms=[...t.matchAll(new RegExp(pat,f))];let html='',last=0;ms.forEach(m=>{html+=esc(t.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>';last=m.index+m[0].length});out.innerHTML=html+esc(t.slice(last));list.textContent=ms.slice(0,100).map((m,i)=>'#'+(i+1)+' at '+m.index+': '+m[0]+(m.length>1?'  groups: '+m.slice(1).map(g=>g===undefined?'-':g).join(' | '):'')).join(NL);setStatus(st,ms.length+' match(es)',true)}catch(e){setStatus(st,e.message,false)}}
['#rx-pat','#rx-flags','#rx-text'].forEach(s=>$(s).oninput=rxRun);rxRun();

/* Cron */
function parseField(f,min,max){const s=new Set();for(const part of f.split(',')){const [r,stp]=part.split('/');const step=stp===undefined?1:+stp;let a,b;if(r==='*'||r==='?'){a=min;b=max}else if(r.includes('-')){[a,b]=r.split('-').map(Number)}else{a=+r;b=stp===undefined?a:max}if([a,b,step].some(isNaN)||step<1||a<min||b>max||a>b)throw Error('Invalid field: '+f);for(let i=a;i<=b;i+=step)s.add(i)}return s}
const short=(set,max)=>{const a=[...set].sort((x,y)=>x-y);return a.length>14?a.slice(0,14).join(', ')+' ... ('+a.length+' values)':a.join(', ')}
function cronRun(){const out=$('#cron-out');try{const p=$('#cron-in').value.split(' ').filter(Boolean);if(p.length!==5)throw Error('Use 5 fields: minute hour day-of-month month day-of-week');const mi=parseField(p[0],0,59),h=parseField(p[1],0,23),dm=parseField(p[2],1,31),mo=parseField(p[3],1,12),dw=parseField(p[4],0,7);if(dw.has(7))dw.add(0);const ds=p[2]==='*',ws=p[4]==='*';let d=new Date();d.setSeconds(0,0);d.setMinutes(d.getMinutes()+1);const runs=[];for(let i=0;i<527040&&runs.length<8;i++){const dayOk=ds&&ws?true:ds?dw.has(d.getDay()):ws?dm.has(d.getDate()):(dm.has(d.getDate())||dw.has(d.getDay()));if(mi.has(d.getMinutes())&&h.has(d.getHours())&&mo.has(d.getMonth()+1)&&dayOk)runs.push(new Date(d));d=new Date(d.getTime()+60000)}out.textContent='Minute:       '+short(mi)+NL+'Hour:         '+short(h)+NL+'Day of month: '+short(dm)+NL+'Month:        '+short(mo)+NL+'Day of week:  '+short([...dw].filter(x=>x<7))+' (0 = Sunday)'+NL+NL+'Next runs (your local time):'+NL+(runs.length?runs.map(r=>'  '+r.getFullYear()+'-'+pad(r.getMonth()+1)+'-'+pad(r.getDate())+' '+pad(r.getHours())+':'+pad(r.getMinutes())).join(NL):'  none within the next year')}catch(e){out.textContent='Error: '+e.message}}
$('#cron-in').oninput=cronRun;$$('[data-p]').forEach(b=>b.onclick=()=>{$('#cron-in').value=b.dataset.p;cronRun()});cronRun();

/* Timestamp */
function tsRun(){const v=$('#ts-in').value.trim(),out=$('#ts-out');if(!v){out.textContent='';return}let d=(!isNaN(+v))?new Date(Math.abs(+v)<1e11?+v*1000:+v):new Date(v);if(isNaN(d)){out.textContent='Could not parse that value';return}const diff=Math.round((d-Date.now())/1000);const rtf=new Intl.RelativeTimeFormat('en',{numeric:'auto'});let rel;const a=Math.abs(diff);if(a<60)rel=rtf.format(diff,'second');else if(a<3600)rel=rtf.format(Math.round(diff/60),'minute');else if(a<86400)rel=rtf.format(Math.round(diff/3600),'hour');else rel=rtf.format(Math.round(diff/86400),'day');out.textContent='Seconds:  '+Math.floor(d/1000)+NL+'Millis:   '+d.getTime()+NL+'ISO 8601: '+d.toISOString()+NL+'UTC:      '+d.toUTCString()+NL+'Local:    '+d.toString()+NL+'Relative: '+rel}
$('#ts-in').oninput=tsRun;$('#ts-now').onclick=()=>{$('#ts-in').value=String(Math.floor(Date.now()/1000));tsRun()};tsRun();

/* Diff */
function diffRun(){const a=$('#df-a').value.split(NL),b=$('#df-b').value.split(NL),n=a.length,m=b.length;if(n*m>4e6){$('#df-status').textContent='Inputs too large';return}const dp=Array.from({length:n+1},()=>new Uint32Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);let i=0,j=0,html='',ad=0,de=0;const L=(c,p,t)=>'<div class="ln '+c+'">'+p+esc(t)+'</div>';while(i<n&&j<m){if(a[i]===b[j]){html+=L('','  ',a[i]);i++;j++}else if(dp[i+1][j]>=dp[i][j+1]){html+=L('del','- ',a[i++]);de++}else{html+=L('add','+ ',b[j++]);ad++}}while(i<n){html+=L('del','- ',a[i++]);de++}while(j<m){html+=L('add','+ ',b[j++]);ad++}$('#df-out').innerHTML=html;setStatus($('#df-status'),'+'+ad+' added, -'+de+' removed',true)}
$('#df-run').onclick=diffRun;

/* Generators */
const rnd=n=>{const a=new Uint32Array(1);const lim=Math.floor(4294967296/n)*n;let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=lim);return x%n};
$('#g-uuid').onclick=()=>{$('#g-out').value=Array.from({length:5},()=>crypto.randomUUID()).join(NL)};
$('#g-hex').onclick=()=>{const b=new Uint8Array(32);crypto.getRandomValues(b);$('#g-out').value=[...b].map(x=>x.toString(16).padStart(2,'0')).join('')};
$('#g-pw').onclick=()=>{let cs='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';if($('#g-num').checked)cs+='0123456789';if($('#g-sym').checked)cs+='!@#$%^&*()-_=+[]{}?';const len=Math.min(128,Math.max(6,+$('#g-len').value||20));$('#g-out').value=Array.from({length:5},()=>Array.from({length:len},()=>cs[rnd(cs.length)]).join('')).join(NL)};

/* Color */
function colorRun(){const v=$('#cl-in').value.trim(),out=$('#cl-out');const el=document.createElement('span');el.style.color='';el.style.color=v;if(!el.style.color){out.textContent='Unrecognized color';return}document.body.appendChild(el);const c=getComputedStyle(el).color;el.remove();const m=c.match(/[0-9.]+/g).map(Number);const [r,g,b]=m;const hex='#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('');const rr=r/255,gg=g/255,bb=b/255,mx=Math.max(rr,gg,bb),mn=Math.min(rr,gg,bb),l=(mx+mn)/2,d=mx-mn;let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=mx===rr?((gg-bb)/d)%6:mx===gg?(bb-rr)/d+2:(rr-gg)/d+4;h=Math.round(h*60);if(h<0)h+=360}const lum=x=>{x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)};const L=0.2126*lum(r)+0.7152*lum(g)+0.0722*lum(b);const cw=(1.05)/(L+0.05),cb=(L+0.05)/0.05;$('#cl-swatch').style.background=hex;$('#cl-pick').value=hex;out.textContent='HEX: '+hex+NL+'RGB: rgb('+r+', '+g+', '+b+')'+NL+'HSL: hsl('+h+', '+Math.round(s*100)+'%, '+Math.round(l*100)+'%)'+NL+NL+'Contrast vs white: '+cw.toFixed(2)+':1'+NL+'Contrast vs black: '+cb.toFixed(2)+':1'}
$('#cl-in').oninput=colorRun;$('#cl-pick').oninput=e=>{$('#cl-in').value=e.target.value;colorRun()};colorRun();

open('t-'+(location.hash.slice(1)||'json'));
addEventListener('hashchange',()=>open('t-'+location.hash.slice(1)));
