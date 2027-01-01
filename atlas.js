// Local place matching. Only known city records can supply coordinates.
function buildAtlas(rows){
 const key=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f\s'’·.-]/g,'').replace(/(.{2,})[市县縣]$/,'$1');
 const index=new Map();
 const add=(k,r)=>{
   if(!k)return;
   const a=index.get(k);
   if(!a)index.set(k,[r]);else if(!a.includes(r))a.push(r);
 };
 for(const r of rows){
   const [name,cc,lat,lng,other,admin]=r;
   for(const alias of [name,...other.split('|')]){
     const k=key(alias);
     add(k,r);
     if(k&&admin&&cc==='CN'&&/[一-龥]/.test(k)&&admin!==k)add(admin+k,r)
   }
 }
 const normCC={'中国':'CN','英国':'GB','韩国':'KR','日本':'JP','美国':'US','法国':'FR','德国':'DE','意大利':'IT','加拿大':'CA','澳大利亚':'AU','泰国':'TH'};
 function closest(a,b){
   if(Math.abs(a.length-b.length)>1||a.length<4)return false;
   let i=0,j=0,errors=0;
   while(i<a.length&&j<b.length){
     if(a[i]===b[j]){i++;j++;continue}
     if(++errors>1)return false;
     if(a.length>=b.length)i++;if(a.length<=b.length)j++;
   }
   return errors+(a.length-i)+(b.length-j)<=1
 }
 function match(raw){
   let [s,q='',country='']=raw.trim().split(/[,，]/).map(v=>v.trim());
   let reg=q.toUpperCase(),cc=country.toUpperCase();
   if(!cc&&(/^[a-z]{2}$/i.test(reg)||normCC[q])){cc=normCC[q]||reg;reg=''}
   if(cc==='UK')cc='GB';
   if(!index.has(key(s))){
    for(const [prefix,code] of Object.entries(normCC))if(s.startsWith(prefix)&&s.length>prefix.length){s=s.slice(prefix.length);cc=code;break}
    s=s.replace(/^([一-龥]{2,3})省/,'$1')
   }
   const k=key(s), filter=r=>(!cc||r[1]===cc||r[5]===cc)&&(!reg||reg===r[5]);
   const exact=(index.get(k)||[]).filter(filter);
   const options=[...exact];
   if(!exact.length&&k.length>=2){
    for(const [name,places] of index){
      if(name.startsWith(k)) for(const r of places)if(filter(r)&&!options.includes(r))options.push(r);
      if(options.length>=5)break;
    }
   }
   if(!options.length&&k.length>=4&&k.length<=24){
    for(const [name,places] of index){
     if(closest(k,name))for(const r of places)if(filter(r)&&!options.includes(r))options.push(r);
     if(options.length>=4)break;
    }
   }
   return {hit:exact[0],options:options.slice(0,5)}
 }
 return match
}
function geoText(r){
 return Math.abs(r[2]).toFixed(4)+'°'+(r[2]<0?'S':'N')+', '+Math.abs(r[3]).toFixed(4)+'°'+(r[3]<0?'W':'E')
}
function cityPicker(input,out,list){
 let match,pending,selected,active=-1,choices=[],timer;
 const display=r=>[r[0],r[5],r[1]].filter(Boolean).join(', ');
 const hint=()=>tr('输入城市，自动显示参考坐标','Enter a city for its coordinates');
 function close(){
   list.hidden=true;active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')
 }
 function load(){
   if(pending)return pending;
   return pending=new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src='atlas-data.js';
    tag.onload=()=>{match=buildAtlas(window.cloudAtlas);resolve()};
    tag.onerror=()=>{pending=null;reject(new Error('atlas unavailable'))};
    document.head.append(tag)
   })
 }
 function label(){
   out.textContent=selected?geoText(selected):!input.value.trim()?hint():tr('未匹配，请试试完整城市名或英文拼写','No match. Try the full name or English spelling.');
   out.classList.toggle('is-hint',!selected)
 }
 function choose(r){
   selected=r;input.value=display(r);close();label()
 }
 function search(show){
   const s=input.value.trim();
   if(!s){selected=null;close();label();return}
   const result=match(s);
   selected=result.hit;choices=result.options;label();close();
   if(!show||!choices.length||choices.length===1&&selected)return;
   list.replaceChildren();
   for(const [i,r] of choices.entries()){
    const item=document.createElement('li');
    item.id='city-row-'+i;item.setAttribute('role','option');
    item.textContent=display(r);
    const chinese=r[4].split('|').find(v=>/^[一-龥]+$/.test(v));
    if(!english&&chinese)item.prepend(chinese+' · ');
    item.onmousedown=e=>e.preventDefault();
    item.onclick=()=>choose(r);
    list.append(item)
   }
   list.hidden=false;input.setAttribute('aria-expanded','true')
 }
 function schedule(){
   clearTimeout(timer);selected=null;close();out.textContent='';
   if(!input.value.trim()){label();return}
   timer=setTimeout(async()=>{
    try{await load();search(document.activeElement===input)}
    catch{out.textContent=tr('城市库暂时无法加载，请重试','City data unavailable. Try again.')}
   },120)
 }
 input.addEventListener('input',e=>{if(!e.isComposing)schedule()});
 input.addEventListener('compositionend',schedule);
 input.addEventListener('focus',()=>{if(input.value.trim()&&(!selected||input.value!==display(selected)))schedule()});
 input.addEventListener('keydown',e=>{
   if(e.isComposing||list.hidden)return;
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
   if(e.key==='Enter'){e.preventDefault();choose(choices[active<0?0:active]);return}
   if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
   e.preventDefault();
   active=e.key==='ArrowDown'?(active+1)%choices.length:active<=0?choices.length-1:active-1;
   [...list.children].forEach((v,i)=>v.setAttribute('aria-selected',String(i===active)));
   input.setAttribute('aria-activedescendant',list.children[active].id)
 });
 document.addEventListener('pointerdown',e=>{if(e.target!==input&&!list.contains(e.target))close()});
 input.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==input)close()},180));
 label();
 return {warm:()=>load().catch(()=>{}),label,reset(){input.value='';schedule()},
   data:()=>({coord:selected?geoText(selected):'',tags:selected?[selected[0],selected[1],selected[4].replaceAll('|',' ')].join(' '):''}),
   async validate(){
    clearTimeout(timer);close();
    if(!input.value.trim()){input.focus();say(tr('请先填写拍摄城市','Enter the city where you took the photo.'));return false}
    if(!selected){
     try{await load();search(false)}catch{say(tr('请稍后再试，城市库未加载','City data is not ready. Try again.'));return false}
    }
    if(!selected){input.focus();search(true);say(tr('请选取匹配的城市，或输入附近城市名','Choose a matching city or enter a nearby city.'));return false}
    return true
   }
 }
}
