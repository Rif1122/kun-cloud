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
 async add(row){await ready;await update('put',row);archives.insert([row],true);location.hash='observe'}
};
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
  frame.contentWindow.routeFolder?.('');
  view.close();
  document.dispatchEvent(new Event('home-visible'))
 }
}
view.addEventListener('cancel',e=>{e.preventDefault();location.hash=location.hash==='#collect'?'home':'collect'});
frame.addEventListener('load',sync);window.addEventListener('hashchange',sync);sync()
})();
