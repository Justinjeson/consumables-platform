const states=new Map();
let stop=()=>{};
export function resetGallery(){stop();states.clear();}
export function galleryMarkup(p,escape,art){
 const images=[p.image,...(p.gallery||[])].filter(Boolean);const count=images.length||1;
 return '<section class="product-gallery" data-gallery="'+escape(p.id)+'" role="region" aria-label="商品图片，可左右滑动" tabindex="0"><div class="gallery-track">'+(images.length?images.map((image,i)=>'<div class="gallery-slide"><img src="'+escape(image)+'" alt="'+escape(p.name)+' · '+(i===0?'封面':'商品图 '+i)+'" draggable="false"></div>').join(''):'<div class="gallery-slide">'+art(p)+'</div>')+'</div><div class="gallery-caption"><div class="gallery-progress" aria-hidden="true">'+Array.from({length:count},()=>'<span><i></i></span>').join('')+'</div><span class="gallery-page">1 / '+count+'</span></div><span class="sr-only" data-gallery-status></span></section>';
}
export function bindGallery({paused=false}={}){
 stop();const root=document.querySelector('[data-gallery]');if(!root)return;
 const track=root.querySelector('.gallery-track'),slides=[...track.children],bars=[...root.querySelectorAll('.gallery-progress i')],counter=root.querySelector('.gallery-page');
 let state=states.get(root.dataset.gallery);if(!state){state={index:0,manual:matchMedia('(prefers-reduced-motion: reduce)').matches,elapsed:0};states.set(root.dataset.gallery,state);}
 slides.forEach(slide=>{const img=slide.querySelector('img');if(!img)return;const failed=()=>{if(slide.querySelector('button'))return;img.style.visibility='hidden';const button=document.createElement('button');button.className='image-retry';button.textContent='图片加载失败，点击重试';button.onclick=ev=>{ev.stopPropagation();button.remove();img.style.visibility='';const src=img.src;img.src='';img.src=src;};slide.append(button);};img.onerror=failed;if(img.complete&&!img.naturalWidth)failed();});
 state.index=Math.min(state.index,slides.length-1);let frame,last=0,down=null,visible=true,dragging=false;
 const paint=()=>{root.dataset.mode=state.manual?'manual':'auto';track.style.transform='translateX(-'+state.index*100+'%)';bars.forEach((bar,i)=>{bar.style.transform='scaleX('+(state.manual||slides.length===1||i<state.index?1:i===state.index?state.elapsed/4000:0)+')';bar.parentElement.dataset.active=String(i===state.index);});counter.textContent=(state.index+1)+' / '+slides.length;root.querySelector('[data-gallery-status]').textContent='第 '+(state.index+1)+' 张，共 '+slides.length+' 张';};
 const manual=()=>{state.manual=true;state.elapsed=0;paint();};
 const move=delta=>{state.index=(state.index+delta+slides.length)%slides.length;state.elapsed=0;paint();};
 const tick=now=>{const image=slides[state.index].querySelector('img');if(last&&!paused&&!document.hidden&&visible&&!down&&!state.manual&&slides.length>1&&(!image||image.complete)){state.elapsed+=Math.min(now-last,100);if(state.elapsed>=4000)move(1);else paint();}last=now;frame=requestAnimationFrame(tick);};
 const observer=new IntersectionObserver(entries=>visible=entries[0].isIntersecting,{threshold:.25});observer.observe(root);
 root.onpointerdown=ev=>{if(ev.button&&ev.button!==0)return;down={x:ev.clientX,y:ev.clientY,id:ev.pointerId};dragging=false;root.setPointerCapture(ev.pointerId);};
 root.onpointermove=ev=>{if(!down)return;const dx=ev.clientX-down.x,dy=ev.clientY-down.y;if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){dragging=true;manual();track.style.transition='none';track.style.transform='translateX(calc(-'+state.index*100+'% + '+dx+'px))';}};
 root.onpointerup=ev=>{if(!down)return;const dx=ev.clientX-down.x;down=null;track.style.transition='';if(dragging&&Math.abs(dx)>35)move(dx<0?1:-1);else paint();dragging=false;};
 root.onpointercancel=()=>{down=null;dragging=false;track.style.transition='';paint();};
 root.onkeydown=ev=>{if(['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();manual();move(ev.key==='ArrowRight'?1:-1);}};
 let wheelLock=0;root.onwheel=ev=>{if(Math.abs(ev.deltaX)>Math.abs(ev.deltaY)&&Math.abs(ev.deltaX)>8){ev.preventDefault();manual();if(Date.now()-wheelLock>400){move(ev.deltaX>0?1:-1);wheelLock=Date.now();}}};
 paint();frame=requestAnimationFrame(tick);stop=()=>{cancelAnimationFrame(frame);observer.disconnect();};
}
