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
   if(!box||!archives.reveal){location.hash='observe';return}
   // Keep the live journal over the gallery until the moving photo has landed.
   arriving=true;
   const root=document.documentElement,animations=[];
   let ghost;
   const escape=e=>e.preventDefault();
   view.addEventListener('cancel',escape);
   try{
     root.setAttribute('data-arriving','');
     history.pushState(null,'','#observe');
     window.dispatchEvent(new HashChangeEvent('hashchange'));
     archives.reveal();
     const image=document.querySelector('#gallery .current img');
     if(!image||effects.matches||!view.animate)return;
     const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
     await Promise.race([image.decode().catch(()=>{}),wait(320)]);
     if(location.hash!=='#observe'||!view.open)return;
     const button=image.parentElement;
     button.getAnimations().filter(a=>a.transitionProperty).forEach(a=>a.finish());
     const dest=image.getBoundingClientRect();
     if(!dest.width||!box.width)return;
     const animate=(el,keys,duration)=>{
       const anim=el.animate(keys,{duration,easing:'cubic-bezier(.32,0,.16,1)',fill:'both'});
       animations.push(anim);return anim;
     };
     ghost=document.createElement('img');ghost.alt='';ghost.src=row.url;
     ghost.style.cssText='position:absolute;pointer-events:none;object-fit:cover;z-index:5;left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px;transform-origin:0 0';
     view.append(ghost);
     view.classList.add('passing');
     const end='translate('+(dest.left-box.left)+'px,'+(dest.top-box.top)+'px) scale('+(dest.width/box.width)+','+(dest.height/box.height)+')';
     const original=frame.contentDocument.getElementById('photo');
     if(original)animate(original,[{opacity:1},{opacity:0}],165);
     animate(frame,[{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(9px)'}],780);
     animate(image,[{opacity:0},{opacity:0,offset:.7},{opacity:1}],940);
     const arrival=animate(ghost,[{transform:'translate(0px,0px) scale(1)',opacity:1},{transform:end,opacity:1,offset:.86},{transform:end,opacity:0}],980);
     await Promise.race([arrival.finished,wait(1200)]);
   }catch(err){
     console.warn('Journal transition',err);
     if(location.hash==='#journal')location.hash='observe';
   }finally{
     animations.forEach(a=>a.cancel());ghost?.remove();
     view.classList.remove('passing');root.removeAttribute('data-arriving');
     arriving=false;view.removeEventListener('cancel',escape);
     if(location.hash==='#observe'){
       sync();
       const note=document.getElementById('paperText');
       note.tabIndex=-1;note.style.outline='none';note.focus({preventScroll:true});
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
function sync(){
 const hash=location.hash.slice(1), active=['collect','profile','journal','notice'].includes(hash);
 const through=active&&hash==='collect'&&requested&&!effects.matches&&!!frame.animate;
 if(!active||hash!=='collect'){requested=false;finishPassage?.();finishPassage=null}
 if(active){
  if(through&&!frame.contentWindow.routeFolder)return;
  requested=false;
  const source={image:document.getElementById('home-cloud')};
  if(through)document.dispatchEvent(new CustomEvent('prepare-passage',{detail:source}));
  if(!view.open)view.showModal();
  const duration=through?2449:0;
  frame.contentWindow.routeFolder?.(hash,duration);
  if(through)finishPassage=cloudPassage(view,frame,duration,source.image);
  else document.dispatchEvent(new Event('restore-cloud'));
 }else if(view.open){
  if(arriving && hash==='observe')return;
  frame.contentWindow.routeFolder?.('');
  view.close();
  document.dispatchEvent(new Event('home-visible'))
 }
}
view.addEventListener('cancel',e=>{e.preventDefault();location.hash=location.hash==='#collect'?'home':'collect'});
frame.addEventListener('load',sync);window.addEventListener('hashchange',sync);sync()
})();
