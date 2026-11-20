// Shared viewing controls for PRD diagrams and per-page interaction flows.
let openViewer = null;
export function closeDiagramViewer() { openViewer?.close(); }

export function enhanceDiagram(svg, title = '流程图') {
 if (svg.closest('.diagram-card')) return;
 const box = svg.viewBox.baseVal;
 const width = box.width || svg.getBoundingClientRect().width || 640;
 const height = box.height || svg.getBoundingClientRect().height || 480;
 const card = document.createElement('section');
 card.className = 'diagram-card';
 card.setAttribute('aria-label', title + '查看器');
 card.innerHTML = `<div class="diagram-heading"><strong></strong><button type="button" data-diagram="expand">展开大图 ↗</button></div><div class="diagram-toolbar" role="group" aria-label="图表缩放"><button type="button" data-diagram="out" aria-label="缩小图表">−</button><output aria-label="当前缩放比例">100%</output><button type="button" data-diagram="in" aria-label="放大图表">＋</button><span></span><button type="button" data-diagram="actual">原始大小</button><button type="button" data-diagram="fit">适应画布</button></div><div class="diagram-viewport" tabindex="0" aria-label="图表画布，可滚动或拖动查看"><div class="diagram-canvas"></div></div><div class="diagram-hint">按可读字号显示 · 拖动或滚动画布 · Ctrl / ⌘ + 滚轮缩放</div>`;
 card.querySelector('strong').textContent = title;
 svg.replaceWith(card);
 const viewport = card.querySelector('.diagram-viewport');
 const canvas = card.querySelector('.diagram-canvas');
 canvas.append(svg);
 svg.setAttribute('role', 'img');
 svg.setAttribute('aria-label', title);
 const fontSizes = [...svg.querySelectorAll('text,tspan,.nodeLabel,.edgeLabel')].map(node => parseFloat(getComputedStyle(node).fontSize)).filter(size => size > 0);
 const readable = Math.max(1, 14 / (Math.min(...fontSizes) || 14));
 const naturalWidth = width * readable, naturalHeight = height * readable;
 let scale = 1, expanded = false, dragging = null;
 const setScale = (value, center = true) => {
  const old = scale;
  const x = (viewport.scrollLeft + viewport.clientWidth / 2 - 24) / old;
  const y = (viewport.scrollTop + viewport.clientHeight / 2 - 24) / old;
  scale = Math.min(3, Math.max(.1, value));
  svg.style.width = naturalWidth * scale + 'px';
  svg.style.height = naturalHeight * scale + 'px';
  canvas.style.width = naturalWidth * scale + 'px';
  canvas.style.height = naturalHeight * scale + 'px';
  card.style.setProperty('--diagram-height', naturalHeight * scale + 48 + 'px');
  card.dataset.scale = String(scale);
  card.querySelector('output').textContent = Math.round(scale * 100) + '%';
  card.querySelector('[data-diagram=out]').disabled = scale <= .1001;
  card.querySelector('[data-diagram=in]').disabled = scale >= 2.999;
  if (center) { viewport.scrollLeft = x * scale + 24 - viewport.clientWidth / 2; viewport.scrollTop = y * scale + 24 - viewport.clientHeight / 2; }
 };
 const centerTop = (whole = false) => {
  viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2; viewport.scrollTop = 0;
  const first = svg.querySelector('.node');
  if (!whole && first && viewport.clientWidth) {
   const node = first.getBoundingClientRect(), frame = viewport.getBoundingClientRect();
   viewport.scrollLeft += node.left + node.width / 2 - frame.left - viewport.clientWidth / 2;
  }
 };
 const expand = () => {
  if (expanded) { openViewer?.close(); return; }
  closeDiagramViewer();
  const trigger = card.querySelector('[data-diagram=expand]');
  const saved = {scale, x:viewport.scrollLeft, y:viewport.scrollTop};
  const placeholder = document.createComment('diagram location');
  card.before(placeholder);
  const modal = document.createElement('dialog');
  modal.className = 'diagram-modal';
  modal.setAttribute('aria-label', title + ' · 大图');
  modal.innerHTML = '<header><h2></h2><button type="button" aria-label="关闭大图">关闭 ×</button></header>';
  modal.querySelector('h2').textContent = title;
  modal.append(card); document.body.append(modal);
  expanded = true; openViewer = modal; trigger.textContent = '收起大图 ↙';
  const overflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = 'hidden';
  modal.addEventListener('close', () => {
   expanded = false; openViewer = null;
   placeholder.replaceWith(card); modal.remove();
   document.documentElement.style.overflow = overflow;
   trigger.textContent = '展开大图 ↗';
   setScale(saved.scale, false); viewport.scrollLeft = saved.x; viewport.scrollTop = saved.y;
   if (trigger.isConnected) trigger.focus({preventScroll:true});
  }, {once:true});
  modal.querySelector('header button').onclick = () => modal.close();
  modal.addEventListener('keydown', event => {
   // Do not let the workbench Escape handler close the underlying requirements.
   event.stopPropagation();
   if (event.key === 'Escape') { event.preventDefault(); modal.close(); }
  });
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.showModal(); setScale(1, false); centerTop();
 };
 card.querySelectorAll('[data-diagram]').forEach(button => {
  button.onclick = () => {
   const action = button.dataset.diagram;
   if (action === 'expand') return expand();
   if (action === 'fit') {
    setScale(Math.min((viewport.clientWidth - 48) / naturalWidth, (viewport.clientHeight - 48) / naturalHeight, 1), false);
    centerTop(true);
   } else if (action === 'actual') { setScale(1, false); centerTop(); }
   else setScale(scale * (action === 'in' ? 1.25 : .8));
  };
 });
 viewport.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey) { event.preventDefault(); setScale(scale * (event.deltaY < 0 ? 1.15 : 1 / 1.15)); }
 }, {passive:false});
 viewport.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' || event.button !== 0 || event.target.closest('a')) return;
  dragging = {x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
  viewport.setPointerCapture(event.pointerId); viewport.classList.add('is-dragging');
 });
 viewport.addEventListener('pointermove', event => {
  if (!dragging) return;
  viewport.scrollLeft = dragging.left - (event.clientX - dragging.x);
  viewport.scrollTop = dragging.top - (event.clientY - dragging.y);
 });
 const stopDrag = () => { dragging = null; viewport.classList.remove('is-dragging'); };
 viewport.addEventListener('pointerup', stopDrag); viewport.addEventListener('pointercancel', stopDrag); viewport.addEventListener('lostpointercapture', stopDrag);
 setScale(1, false);
 requestAnimationFrame(() => centerTop());
 const details = card.closest('details');
 details?.addEventListener('toggle', () => { if (details.open) centerTop(); });
}
