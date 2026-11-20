import {chromium} from 'file:///C:/Users/QHYS0196/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {contracts} from '../src/contracts.js';
import {setupPage,rootFor,clickPage} from './prototype-setup.mjs';
import {targets} from './interaction-targets.mjs';

const out=path.resolve('public/docs/interaction-visuals');
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge'});
const manifest={};
const manifestPath='src/interaction-visuals.json';
let existing={};
try{existing=JSON.parse(await fs.readFile(manifestPath,'utf8'));}catch{}
const audit={};
const problems=[];
const warnings=[];
const requestedKeys=new Set(String(process.env.INTERACTION_KEYS||'').split(',').map(s=>s.trim()).filter(Boolean));
function slug(s){return s.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,50)||'interaction';}

// 从“我的订单”列表按状态打开指定订单，回到订单详情页。
async function openMiniOrder(page,tabRe,badgeRe){
 const tab=page.locator('.mini-tabbar [data-page=M05]');
 if(await tab.count()&&await tab.first().isVisible())await tab.first().click();
 else {await page.locator('[data-action=back]').first().click();await page.waitForTimeout(120);}
 await page.locator('.order-tabs button').filter({hasText:tabRe}).first().click();
 await page.waitForTimeout(100);
 const card=page.locator('.mini-order').filter({hasText:badgeRe}).first();
 if(!await card.count())throw new Error('找不到状态订单 '+badgeRe);
 await card.locator('[data-action=order]').first().click();
 await page.waitForTimeout(150);
}
function patchStore(fn){
 return async page=>{
  await page.evaluate(fn);
  await page.reload({waitUntil:'networkidle'});
  await page.waitForTimeout(120);
 };
}
const prep={
 // 购物车价格变化：让购物车记录的版本落后于商品当前版本，页面出现价格变化确认入口。
 'M03-4':async page=>{await patchStore(()=>{const k='haocai-prototype-v5';const s=JSON.parse(localStorage.getItem(k));s.products=s.products.map(p=>p.id==='p1'?{...p,price:p.price+100,version:(p.version||1)+1}:p);localStorage.setItem(k,JSON.stringify(s));})(page);await clickPage(page,'M03');},
 'M06-1':async page=>{await openMiniOrder(page,/^待支付$/,/待支付/);},
 'M06-2':async page=>{await openMiniOrder(page,/^待支付$/,/待支付/);await page.locator('[data-action=pay]').first().click();await page.waitForTimeout(150);},
 'M06-3':async page=>{await openMiniOrder(page,/^支付确认中$/,/支付确认中/);},
 'M06-4':async page=>{await openMiniOrder(page,/^待支付$/,/待支付/);},
 'M06-5':async page=>{await openMiniOrder(page,/^待取货$/,/待取货/);},
 'M06-6':async page=>{await openMiniOrder(page,/^待取货$/,/待取货/);},
 'M06-7':async page=>{await openMiniOrder(page,/^退款$/,/退款中/);},
 'M06-8':async page=>{await openMiniOrder(page,/^待取货$/,/待取货/);},
 'M06-9':async page=>{await openMiniOrder(page,/^待取货$/,/待取货/);},
 // 未授权状态才存在“微信授权登录”入口。
 'M07-1':async page=>{await patchStore(()=>{const k='haocai-prototype-v5';const s=JSON.parse(localStorage.getItem(k));s.user=false;localStorage.setItem(k,JSON.stringify(s));})(page);await clickPage(page,'M07');},
 'M07-2':async page=>{await patchStore(()=>{const k='haocai-prototype-v5';const s=JSON.parse(localStorage.getItem(k));s.user=false;delete s.boundPhone;localStorage.setItem(k,JSON.stringify(s));})(page);await clickPage(page,'M07');await page.locator('[data-action=login-mini]').click();await page.waitForTimeout(100);await page.locator('[data-action=privacy-consent]').check();await page.locator('[data-action=confirm-login-mini]').click();await page.waitForTimeout(120);},
 'B02-2':async page=>{await page.locator('[data-action=edit-product]').first().click();await page.waitForTimeout(180);},
 'B02-5':async page=>{await page.locator('[data-action=edit-product]').first().click();await page.waitForTimeout(180);},
 'B03-5':async page=>{await page.locator('[data-action=shortage]').first().click();await page.waitForTimeout(180);},
 'B04-3':async page=>{await page.locator('[data-action=verify]').first().click();await page.waitForTimeout(180);},
 'B04-4':async page=>{await page.locator('.order-filters button').filter({hasText:/^退款审核中/}).first().click();await page.waitForTimeout(150);},
 'B05-3':async page=>{await page.locator('[data-report-tab=微信对账]').first().click();await page.waitForTimeout(150);},
 'B05-4':async page=>{
  await page.locator('[data-report-tab=微信对账]').first().click();await page.waitForTimeout(120);
  await page.locator('[data-action=import-bill]').last().click();await page.waitForTimeout(120);
  await page.locator('[data-action=bill-fixture]').last().click();await page.waitForTimeout(100);
  await page.locator('[data-action=confirm-bill]').last().click();await page.waitForTimeout(200);
 },
 'B07-4':async page=>{await page.locator('[data-action=admin-account]').first().click();await page.waitForTimeout(150);}
};
const cleanup={
 'B04-4':async page=>{await page.locator('.order-filters button').first().click();await page.waitForTimeout(120);},
 'M06-2':async page=>{await page.locator('[data-action=close-modal]').last().click().catch(()=>{});await page.waitForTimeout(120);},
 'M07-1':async page=>{await setupPage(page,'M07');},
 'M07-2':async page=>{await setupPage(page,'M07');},
 'B02-2':async page=>{await page.keyboard.press('Escape');await page.waitForTimeout(150);},
 'B02-5':async page=>{await page.keyboard.press('Escape');await page.waitForTimeout(150);},
 'B03-5':async page=>{await page.locator('[data-action=close-modal]').last().click().catch(()=>{});await page.waitForTimeout(120);},
 'B04-3':async page=>{await page.locator('[data-action=close-modal]').last().click().catch(()=>{});await page.waitForTimeout(120);},
 'B07-4':async page=>{await page.locator('[data-action=admin-account]').first().click().catch(()=>{});await page.waitForTimeout(120);}
};

// 标注：定位点用 fixed 定位挂在 body 上，避免被容器的 overflow 裁掉；
// 高亮描边挂在控件自身，并在下一项开始前还原。
async function mark(loc,rootLoc,number){
 const el=await loc.elementHandle(),root=await rootLoc.elementHandle();
 return await el.evaluate((el,n)=>{
  document.querySelectorAll('.interaction-marker').forEach(x=>x.remove());
  document.querySelectorAll('[data-visual-marked]').forEach(x=>{x.style.outline=x.dataset.visualOutline||'';x.style.outlineOffset=x.dataset.visualOutlineOffset||'';x.style.position=x.dataset.visualPosition||'';delete x.dataset.visualMarked;delete x.dataset.visualOutline;delete x.dataset.visualOutlineOffset;delete x.dataset.visualPosition;});
  el.scrollIntoView({block:'center',inline:'nearest'});
  const cs=getComputedStyle(el);
  if(cs.position==='static')el.style.position='relative';
  el.dataset.visualMarked='1';el.dataset.visualOutline=el.style.outline;el.dataset.visualOutlineOffset=el.style.outlineOffset;el.dataset.visualPosition=el.style.position;
  el.style.outline='3px solid #e11d48';el.style.outlineOffset='3px';
  // 定位点跟随控件本身，避免截图滚动时与控件错位；祖先会裁剪时改为内嵌，防止被裁掉。
  let clipped=!/visible/.test(cs.overflow+cs.overflowX+cs.overflowY);
  for(let p=el.parentElement;p&&!clipped;p=p.parentElement){const pcs=getComputedStyle(p);clipped=!/visible/.test(pcs.overflow+pcs.overflowX+pcs.overflowY);}
  const er=el.getBoundingClientRect(),rr=n.root.getBoundingClientRect();
  // input/select/textarea 无法承载子元素，定位点挂到父节点上，按控件位置对齐。
  const replaced=/^(input|select|textarea)$/i.test(el.tagName);
  const host=replaced&&el.parentElement?el.parentElement:el;
  if(host!==el){
   if(getComputedStyle(host).position==='static')host.style.position='relative';
   host.dataset.visualMarked='1';host.dataset.visualOutline=host.style.outline;host.dataset.visualOutlineOffset=host.style.outlineOffset;host.dataset.visualPosition=host.style.position;
  }
  const hr=host.getBoundingClientRect();
  const badge=document.createElement('span');
  badge.className='interaction-marker';badge.textContent=n.number;
  host.appendChild(badge);
  // 优先放在控件左上外侧（不遮住按钮文字）；贴边时改放到控件上方，再不行才内嵌。
  const place=o=>Object.assign(badge.style,{position:'absolute',left:Math.round(er.left-hr.left+o.x)+'px',top:Math.round(er.top-hr.top+o.y)+'px',zIndex:99999,width:'20px',height:'20px',borderRadius:'50%',background:'#e11d48',color:'#fff',font:'700 12px/20px system-ui,sans-serif',textAlign:'center',boxShadow:'0 2px 8px #e11d4866',pointerEvents:'none'});
  // 依次尝试候选位置，用命中测试确认定位点没有被祖先裁剪或压在别的东西下面。
  const shown=()=>{const b=badge.getBoundingClientRect();if(b.width<10)return false;const x=b.left+b.width/2,y=b.top+b.height/2;if(x<1||y<1||x>innerWidth-1||y>innerHeight-1)return false;badge.style.pointerEvents='auto';const hit=document.elementFromPoint(x,y);badge.style.pointerEvents='none';return hit===badge;};
  const candidates=clipped?[{x:2,y:2},{x:0,y:-24},{x:-13,y:-13}]:[{x:-13,y:-13},{x:0,y:-24},{x:2,y:2}];
  let chosen=candidates[0];
  for(const o of candidates){place(o);if(shown()){chosen=o;break;}}
  place(chosen);
  const r=el.getBoundingClientRect(),br=badge.getBoundingClientRect();
  return {tag:el.tagName.toLowerCase(),cls:String(el.className||'').slice(0,70),text:(el.innerText||el.value||'').replace(/\s+/g,' ').trim().slice(0,60),aria:(el.getAttribute('aria-label')||'').slice(0,50),dataAction:el.dataset.action||'',box:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],badge:{x:Math.round(br.left-rr.left),y:Math.round(br.top-rr.top),w:Math.round(br.width),h:Math.round(br.height)}};
 },{number,root});
}

// 解析控件：必须是截图根节点内的元素，且中心点没有被弹层等遮挡。
// 后台弹窗挂在 .admin-content 之外，需要连同弹层一起截取整个工作台。
const shotRootOverride={'B02-2':'#app','B02-5':'#app','B03-5':'#app','B04-3':'#app'};
function shotRoot(page,id,key){
 return shotRootOverride[key]?page.locator(shotRootOverride[key]).first():rootFor(page,id);
}
async function resolve(page,id,key){
 const sel=targets[key];
 if(!sel)throw new Error('缺少目标选择器');
 const rootEl=await shotRoot(page,id,key).elementHandle();
 const loc=page.locator(sel),n=await loc.count();
 let firstInside=null;
 for(let i=0;i<n;i++){
  const c=loc.nth(i);
  if(!(await c.isVisible().catch(()=>false)))continue;
  const inside=await c.evaluate((el,r)=>r.contains(el),rootEl);
  if(!inside)continue;
  if(!firstInside)firstInside=c;
  const covered=await c.evaluate(el=>{const b=el.getBoundingClientRect();const x=Math.min(Math.max(b.left+b.width/2,1),innerWidth-1),y=Math.min(Math.max(b.top+b.height/2,1),innerHeight-1);const top=document.elementFromPoint(x,y);return !top||!(top===el||el.contains(top)||top.contains(el));});
  if(!covered)return{loc:c,covered:false};
 }
 if(firstInside)return{loc:firstInside,covered:true};
 return null;
}

const legacyOnlyPages=new Set(['B05','B06','B09']);
for(const [id,c] of Object.entries(contracts)){
 if(legacyOnlyPages.has(id))continue;
 if(requestedKeys.size&&!c.actions.some((_,i)=>requestedKeys.has(`${id}-${i+1}`)))continue;
 const page=await browser.newPage({viewport:{width:1600,height:1150},deviceScaleFactor:1});
 try{
  await setupPage(page,id);
  for(let i=0;i<c.actions.length;i++){
   const key=`${id}-${i+1}`;
   if(requestedKeys.size&&!requestedKeys.has(key))continue;
   const title=c.actions[i][0];
   try{
    if(prep[key])await prep[key](page);
    const found=await resolve(page,id,key);
    if(!found)throw new Error('选择器未命中可见控件 '+targets[key]);
    if(found.covered)throw new Error('控件被遮挡 '+targets[key]);
    audit[key]={page:id,title,target:targets[key],prep:!!prep[key]};
    const root=shotRoot(page,id,key);
    const marked=await mark(found.loc,root,i+1);
    const filename=`${key}-${slug(title)}.png`;
    await root.screenshot({path:path.join(out,filename)});
    const markers=await page.locator('.interaction-marker').count();
    if(markers!==1)problems.push(`${key} 截图时页面上有 ${markers} 个定位点`);
    const box=await root.boundingBox();
    manifest[key]={title,frames:[{src:`/docs/interaction-visuals/${filename}`,caption:`${i+1}. ${title}：图中红色编号标出对应操作位置。`,width:Math.round(box?.width||600),height:Math.round(box?.height||700)}]};
    audit[key].marked=marked;
    audit[key].shotSize=[Math.round(box?.width||0),Math.round(box?.height||0)];
   }catch(err){
    const message=`${key} ${title}：${err.message}`;
    if(existing[key])warnings.push(message+'（沿用历史交互图）');
    else problems.push(message);
   }
   if(cleanup[key])await cleanup[key](page);
  }
 }catch(err){
  problems.push(`${id} 页面准备失败：${err.message}`);
 }
 await page.close();
}
const merged={...existing,...manifest};
await fs.writeFile(manifestPath,JSON.stringify(merged,null,2)+'\n');
await fs.writeFile('verification/interaction-marker-audit.json',JSON.stringify(audit,null,2)+'\n');
console.log(`新生成 ${Object.keys(manifest).length} 张交互定位图，清单共 ${Object.keys(merged).length} 张，契约操作 ${Object.values(contracts).reduce((n,c)=>n+c.actions.length,0)} 条`);
if(warnings.length){console.warn(`有 ${warnings.length} 项沿用历史交互图：`);for(const w of warnings)console.warn('  - '+w);}
if(problems.length){
 console.error(`存在 ${problems.length} 项问题：`);
 for(const p of problems)console.error('  - '+p);
 process.exitCode=1;
}else console.log('全部交互小标题均已标注到可见且未被遮挡的控件');
await browser.close();
