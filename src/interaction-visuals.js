import manifest from './interaction-visuals.json';
import {esc} from './ui.js';
import './interaction-visuals.css';
let viewer=null;
export function interactionVisuals(id,index){
 const entry=manifest[id+'-'+(index+1)];if(!entry)return '';
 return '<div class="interaction-visuals" aria-label="交互定位图">'+entry.frames.map((frame,n)=>'<figure class="interaction-visual"><button type="button" data-visual-key="'+id+'-'+(index+1)+'" data-visual-index="'+n+'" aria-label="放大：'+esc(frame.caption)+'"><img loading="lazy" decoding="async" width="'+frame.width+'" height="'+frame.height+'" src="'+esc(frame.src)+'" alt="'+esc(frame.caption)+'"><span class="visual-expand" aria-hidden="true">查看大图 ↗</span></button><figcaption><span class="visual-step">'+(n+1)+'</span>'+esc(frame.caption)+'</figcaption></figure>').join('')+'</div>';
}
export function closeInteractionViewer(){viewer?.close();}
export function bindInteractionVisuals(){document.querySelectorAll('[data-visual-key]').forEach(trigger=>{trigger.onclick=()=>{
 closeInteractionViewer();const entry=manifest[trigger.dataset.visualKey],frame=entry?.frames[Number(trigger.dataset.visualIndex)];if(!frame)return;
 const dialog=document.createElement('dialog');dialog.className='interaction-image-dialog';dialog.setAttribute('aria-label',entry.title+' · 操作图');
 dialog.innerHTML='<header><div><small>交互定位图</small><h2>'+esc(entry.title)+'</h2></div><button type="button" data-image-close aria-label="关闭操作图">关闭 ×</button></header><div class="image-view-tools"><span>'+esc(frame.caption)+'</span><button type="button" data-image-size>原始大小</button></div><div class="image-view-stage" tabindex="0"><img src="'+esc(frame.src)+'" alt="'+esc(frame.caption)+'"></div><footer>红色编号对应操作位置 · 支持放大查看 · Esc 关闭</footer>';
 const overflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';document.body.append(dialog);viewer=dialog;
 dialog.querySelector('[data-image-close]').onclick=()=>dialog.close();dialog.querySelector('[data-image-size]').onclick=ev=>{const original=dialog.classList.toggle('image-original');ev.currentTarget.textContent=original?'适应窗口':'原始大小';};
 dialog.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target===dialog)dialog.close();});
 dialog.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Escape'){ev.preventDefault();dialog.close();}});
 dialog.addEventListener('close',()=>{document.documentElement.style.overflow=overflow;dialog.remove();viewer=null;if(trigger.isConnected)trigger.focus({preventScroll:true});},{once:true});dialog.showModal();
 };});}
