// Soft Focus 02. Trim the still holds from the comparison reel.
function cloudPassage(view,frame,ms,photo){
 const runs=[],cloud=document.createElement('canvas'),paper=document.createElement('div');
 let timer,done=false;
 function finish(){
  if(done)return;
  done=true;clearTimeout(timer);
  runs.forEach(a=>a.cancel());cloud.remove();paper.remove();
  view.classList.remove('passing');frame.inert=false;
  window.removeEventListener('orientationchange',finish);
  document.dispatchEvent(new Event('restore-cloud'));
 }
 try{
  const box=document.getElementById('cloud-motion').getBoundingClientRect();
  cloud.width=photo.naturalWidth||photo.width;cloud.height=photo.naturalHeight||photo.height;
  cloud.getContext('2d').drawImage(photo,0,0);
  cloud.style.cssText='left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px';
  paper.style.cssText='position:absolute;inset:0;background:white;pointer-events:none';
  view.classList.add('passing');frame.inert=true;view.prepend(paper);view.append(cloud);
  const ramp=(p,a,b)=>{let t=Math.max(0,Math.min(1,(p-a)/(b-a)));return t*t*(3-2*t)};
  function play(el,fn){
   const keys=Array.from({length:49},(_,i)=>({offset:i/48,...fn(.12+.79*i/48)}));
   runs.push(el.animate(keys,{duration:ms,fill:'both'}));
  }
  play(frame,p=>({opacity:ramp(p,.29,.67)}));
  play(paper,p=>({opacity:ramp(p,.12,.26)}));
  play(cloud,p=>{
   const t=ramp(p,.12,.82),s=1+1.65*t;
   return {transform:'scale('+s+')',filter:'blur('+23*Math.sin(Math.PI*t)+'px)',opacity:ramp(p,.12,.26)*(1-ramp(p,.33,.63))};
  });
  runs[0].onfinish=finish;timer=setTimeout(finish,ms+300);
  window.addEventListener('orientationchange',finish);
 }catch(e){console.warn('Soft focus',e);finish()}
 return finish;
}
