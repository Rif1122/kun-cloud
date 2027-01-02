(()=>{
const view=document.querySelector('#collect-view'),frame=view.querySelector('iframe');
const db=new Promise((resolve,reject)=>{
  const open=indexedDB.open('riflection-cloud-journal',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('notes',{keyPath:'id'});
  open.onsuccess=()=>resolve(open.result);
  open.onerror=()=>reject(open.error);
});
async function update(method,key){
 const store=await db;
 return new Promise((resolve,reject)=>{
   const tx=store.transaction('notes',method==='getAll'?'readonly':'readwrite'), records=tx.objectStore('notes');
   const action=method==='getAll'?records.getAll():records[method](key);
   tx.oncomplete=()=>resolve(action.result);
   tx.onerror=tx.onabort=()=>reject(tx.error);
 })
}
const ready=update('getAll').then(rows=>archives.insert(rows)).catch(()=>{});
window.journals={
 drop:id=>update('delete',id),
 async add(row,box){
   await ready;
   await update('put',row);
   if(location.hash!=='#journal'){archives.insert([row]);return}
   archives.insert([row],true);
   // Into Focus — keep a single sharp photograph above two separate scenes.
   arriving=true;
   const root=document.documentElement, animations=[], layers=[];
   let interrupt,timer;
   const stopped=new Promise(resolve=>{interrupt=resolve});
   const abort=()=>interrupt();
   const escape=e=>e.preventDefault();
   const route=()=>{if(location.hash!=='#observe')abort()};
   const play=(el,frames,duration,delay=0)=>{
     const a=el.animate(frames,{duration,delay,easing:'cubic-bezier(.42,0,.25,1)',fill:'both'});
     animations.push(a);
     return a;
   };
   view.addEventListener('cancel',escape,true);
   addEventListener('hashchange',route);
   addEventListener('resize',abort);
   try{
     root.setAttribute('data-arriving','');
     history.pushState(null,'','#observe');
     window.dispatchEvent(new HashChangeEvent('hashchange'));
     const image=document.querySelector('#gallery .current img');
     if(!image||!box?.width||!box.height||effects.matches||!view.animate||!view.open)return;
     const source=frame.contentDocument.getElementById('preview');
     const ghost=new Image();
     ghost.alt='';ghost.src=source?.currentSrc||source?.src||row.url;
     const loaded=await Promise.race([
       Promise.all([image.decode(),ghost.decode()]).then(()=>true),
       stopped,new Promise(resolve=>{timer=setTimeout(resolve,900)})
     ]);
     clearTimeout(timer);
     if(!loaded||location.hash!=='#observe'||!view.open)return;
     const dest=image.getBoundingClientRect();
     if(!dest.width||!dest.height)return;
     const veil=document.createElement('div');
     veil.style.cssText='position:absolute;inset:0;background:#fcfbf7;pointer-events:none';
     view.prepend(veil);
     // The frame stays opaque behind the photo until the warm white veil takes over.
     ghost.style.cssText='position:absolute;pointer-events:none;object-fit:cover;z-index:5;left:0;top:0;will-change:transform';
     view.append(ghost);
     layers.push(veil,ghost);
     view.classList.add('passing');
     const photo=frame.contentDocument.getElementById('photo');
     if(photo)play(photo,[{opacity:0},{opacity:0}],1560);
     play(image,[{opacity:0},{opacity:0}],1560);
     play(frame,[{opacity:1,filter:'blur(0px)'},{opacity:0,filter:'blur(12px)'}],500);
     play(veil,[{opacity:1},{opacity:0}],600,530);
     const lift=Math.min(84,dest.height*.22);
     const at=(x,y,w,h)=>({transform:'translate3d('+x+'px,'+y+'px,0)',width:w+'px',height:h+'px'});
     const landing=at(dest.left,dest.top,dest.width,dest.height);
     play(ghost,[
       {...at(box.left,box.top,box.width,box.height),offset:0,easing:'cubic-bezier(.36,0,.19,1)'},
       {...at(dest.left,dest.top+lift,dest.width,dest.height),offset:.64,easing:'cubic-bezier(.25,0,.18,1)'},
       landing
     ],1320).effect.updateTiming({easing:'linear'});
     const marker=document.querySelector('.marker');
     if(marker)play(marker,[{transform:'scaleY(1)'},{transform:'scaleY(1.32)'},{transform:'scaleY(1)'}],330,1210);
     const finish=play(document.querySelector('#focus'),[{opacity:0},{opacity:1}],280,1280);
     await Promise.race([finish.finished,stopped,new Promise(resolve=>{timer=setTimeout(resolve,1900)})]);
   }catch(err){
     console.warn('Journal transition',err);
     if(location.hash==='#journal')location.hash='observe';
   }finally{
     clearTimeout(timer);
     animations.forEach(a=>a.cancel());layers.forEach(el=>el.remove());
     view.classList.remove('passing');root.removeAttribute('data-arriving');
     arriving=false;view.removeEventListener('cancel',escape,true);
     removeEventListener('hashchange',route);
     removeEventListener('resize',abort);
     if(location.hash==='#observe'){
       sync();
       document.querySelector('#gallery .current')?.focus({preventScroll:true});
     }
   }

 }
};
let arriving=false;
let requested=false,finishPassage;
document.querySelector('#landing .collect').addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
 requested=!effects.matches&&!view.open&&!document.documentElement.classList.contains('in-transit');
});
function presentFolder(){
 if(view.open)return;
 if(!compactDevice){view.showModal();return}
 // This is an ordinary canvas layer on phones, so Safari can scroll its real content.
 window.scrollTo(0,0);
 view.show();
 for(const scene of document.querySelectorAll('.scene'))scene.inert=true;
}
function sync(){
 const hash=location.hash.slice(1), active=['collect','profile','journal','notice'].includes(hash);
 const through=active&&hash==='collect'&&requested&&!effects.matches&&!!frame.animate;
 if(!active||hash!=='collect'){requested=false;finishPassage?.();finishPassage=null}
 if(active){
  if(compactDevice)view.dataset.folderRoute=hash;
  if(frame.dataset.folderSrc){
   const src=frame.dataset.folderSrc;delete frame.dataset.folderSrc;
   frame.src=src;
   presentFolder();
   return;
  }
  if(frame.contentWindow && !frame.contentWindow.routeFolder && compactDevice)return;
  if(through&&!frame.contentWindow.routeFolder)return;
  requested=false;
  const source={image:document.getElementById('home-cloud')};
  if(through)document.dispatchEvent(new CustomEvent('prepare-passage',{detail:source}));
  presentFolder();
  const duration=through?2449:0;
  frame.contentWindow.routeFolder?.(hash,duration);
  if(through)finishPassage=cloudPassage(view,frame,duration,source.image);
  else document.dispatchEvent(new Event('restore-cloud'));
 }else if(view.open){
  if(arriving && hash==='observe')return;
  frame.contentWindow.routeFolder?.('');
  view.close();
  if(compactDevice){delete view.dataset.folderRoute;for(const scene of document.querySelectorAll('.scene'))scene.inert=scene.hidden;window.scrollTo(0,0)}
  document.dispatchEvent(new Event('home-visible'))
 }
}
view.addEventListener('cancel',e=>{e.preventDefault();if(arriving)return;location.hash=location.hash==='#collect'?'home':'collect'});
frame.addEventListener('load',sync);window.addEventListener('hashchange',sync);sync()
})();
