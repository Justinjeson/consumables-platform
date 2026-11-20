import {chromium} from '/Users/shiyunli/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {contracts} from '../src/contracts.js';
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1512,height:1080}});
page.setDefaultTimeout(10000);
const errors=[],checks=[],measurements=[];
page.on('pageerror',error=>errors.push(error.message));
const pass=message=>{checks.push(message);console.log('PASS '+message);};
const ready=async(count=1)=>{
 await page.waitForFunction(expected=>document.querySelectorAll('.mermaid .diagram-card').length===expected && !document.querySelector('pre code.language-mermaid'),count);
 assert.equal(await page.locator('.diagram-error').count(),0);
};
const metrics=async(card)=>card.evaluate(el=>{
 const svg=el.querySelector('svg'),vp=el.querySelector('.diagram-viewport');
 const sizes=[...svg.querySelectorAll('text,tspan,.nodeLabel,.edgeLabel')].filter(n=>n.textContent.trim()).map(n=>{
  const matrix=n.getScreenCTM?.()||svg.getScreenCTM();
  return parseFloat(getComputedStyle(n).fontSize)*Math.hypot(matrix.a,matrix.b);
 });
 return {title:el.querySelector('strong').textContent,scale:Number(el.dataset.scale),minFont:Math.min(...sizes),svgWidth:svg.getBoundingClientRect().width,viewportWidth:vp.clientWidth,scrollWidth:vp.scrollWidth};
});
const readable=async(card)=>{const m=await metrics(card);assert.equal(m.scale,1);assert.ok(m.minFont>=13.9,JSON.stringify(m));measurements.push(m);};
const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page must not scroll horizontally');
try{
 await page.goto('http://127.0.0.1:4173/');
 await page.locator('[data-req-tab=flow]').click();await ready();
 let card=page.locator('.mermaid .diagram-card');
 await readable(card);
 assert.ok(await card.evaluate(el=>{const node=el.querySelector('svg .node').getBoundingClientRect(),vp=el.querySelector('.diagram-viewport').getBoundingClientRect();return node.left>=vp.left-1&&node.right<=vp.right+1;}),'initial node fully visible');
 await page.screenshot({path:'verification/diagram-inline.png'});
 await card.locator('[data-diagram=in]').click();assert.equal((await metrics(card)).scale,1.25);
 await card.locator('[data-diagram=out]').click();assert.equal((await metrics(card)).scale,1);
 await card.locator('[data-diagram=fit]').click();assert.ok((await metrics(card)).scale<1);
 await card.locator('[data-diagram=actual]').click();await readable(card);
 const vp=card.locator('.diagram-viewport');const frame=await vp.boundingBox();
 const start=await vp.evaluate(el=>el.scrollLeft);
 await page.mouse.move(frame.x+frame.width/2,frame.y+100);await page.mouse.down();await page.mouse.move(frame.x+frame.width/2-100,frame.y+70,{steps:5});await page.mouse.up();
 assert.ok(await vp.evaluate(el=>el.scrollLeft)>start+80,'drag pans diagram');
 await vp.dispatchEvent('wheel',{deltaY:-100,ctrlKey:true});assert.ok((await metrics(card)).scale>1);
 const saved=await card.evaluate(el=>({scale:el.dataset.scale,x:el.querySelector('.diagram-viewport').scrollLeft,y:el.querySelector('.diagram-viewport').scrollTop}));
 await card.locator('[data-diagram=expand]').click();
 const modal=page.locator('.diagram-modal');await modal.waitFor();
 await readable(modal.locator('.diagram-card'));
 await page.screenshot({path:'verification/diagram-expanded.png'});
 await page.keyboard.press('Escape');await modal.waitFor({state:'detached'});
 assert.deepEqual(await card.evaluate(el=>({scale:el.dataset.scale,x:el.querySelector('.diagram-viewport').scrollLeft,y:el.querySelector('.diagram-viewport').scrollTop})),saved);
 assert.ok(await card.locator('[data-diagram=expand]').evaluate(el=>el===document.activeElement));
 await card.locator('[data-diagram=actual]').click();await noOverflow();
 pass('M01: readable initial node, zoom/reset/fit, drag, wheel, expand and Escape restore');
 await page.locator('[data-view=docs]').click();await page.locator('.doc-toc [data-doc-tab=页面需求]').click();
 let functionCount=0;
 for(const [id,c] of Object.entries(contracts)){
  await page.locator(`[data-doc-page=${id}]`).click();await ready();
  await readable(page.locator('.mermaid .diagram-card'));
  const flows=page.locator('.action-contract .diagram-card');
  assert.equal(await flows.count(),c.actions.length);
  for(let i=0;i<c.actions.length;i++){
   await readable(flows.nth(i));
   const visible=await flows.nth(i).locator('svg').textContent();
   for(const value of c.actions[i].slice(1,5))assert.ok(visible.includes(value),id+'-'+i+' full label missing');
   const clipped=await flows.nth(i).locator('svg').evaluate(svg=>{const v=svg.viewBox.baseVal;return [...svg.querySelectorAll('text')].some(t=>{const b=t.getBBox();return b.x<0||b.y<0||b.x+b.width>v.width+1||b.y+b.height>v.height+1;});});
   assert.equal(clipped,false,id+'-'+i+' text outside diagram');functionCount++;
  }
  await noOverflow();
 }
 pass(`${Object.keys(contracts).length} page overview diagrams and ${functionCount} function diagrams: readable text, complete labels, no clipping`);
 await page.locator('.doc-toc [data-doc-tab=全篇]').click();await ready(10);
 for(const item of await page.locator('.mermaid .diagram-card').all())await readable(item);
 assert.equal(await page.locator('svg[aria-roledescription=mindmap]').count(),1);
 await noOverflow();pass('PRD: all 10 mindmap/architecture/business diagrams use readable viewers');
 await page.locator('.doc-toc [data-doc-tab=模块思维导图]').click();await ready(2);
 await page.screenshot({path:'verification/diagram-mindmap.png'});
 await page.locator('.mermaid [data-diagram=expand]').first().click();
 await page.screenshot({path:'verification/diagram-mindmap-expanded.png'});
 await page.locator('.diagram-modal>header button').click();await page.locator('.diagram-modal').waitFor({state:'detached'});
 await page.locator('[data-view=admin]').click();
 await page.fill('[name=login]','admin');await page.fill('[name=password]','prototype');await page.locator('.login-card button[type=submit]').click();
 await page.locator('[data-action=toggle-req]').click();await ready();
 await page.locator('.req-drawer .mermaid [data-diagram=expand]').click();await page.keyboard.press('Escape');await page.locator('.diagram-modal').waitFor({state:'detached'});
 assert.equal(await page.locator('.req-drawer').count(),1);
 await readable(page.locator('.req-drawer .mermaid .diagram-card'));
 await page.screenshot({path:'verification/diagram-admin.png'});
 await page.locator('.req-drawer [data-action=close-req]').click();
 pass('Admin: expanded graph closes without closing underlying requirements sidebar');
 await page.locator('[data-view=mini]').click();await ready();
 await page.setViewportSize({width:390,height:844});
 await page.locator('.mermaid .diagram-card [data-diagram=actual]').click();await noOverflow();
 await readable(page.locator('.mermaid .diagram-card'));
 await page.locator('.mermaid [data-diagram=expand]').click();
 const bounds=await page.locator('.diagram-modal').boundingBox();
 assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=391&&bounds.y+bounds.height<=845);
 await readable(page.locator('.diagram-modal .diagram-card'));
 await page.screenshot({path:'verification/diagram-narrow.png'});
 await page.locator('.diagram-modal>header button').click();await page.locator('.diagram-modal').waitFor({state:'detached'});
 await noOverflow();pass('390px viewport: controls and expanded graph stay inside screen');
 assert.deepEqual(errors,[]);pass('No browser runtime errors');
 await writeFile('verification/diagram-check-result.json',JSON.stringify({at:new Date().toISOString(),checks,measurements,errors},null,2));
}catch(error){console.error(error);console.error('BROWSER_ERRORS',errors);await page.screenshot({path:'verification/diagram-check-failure.png',fullPage:true});process.exitCode=1;}finally{await browser.close();}
