import {chromium} from '/Users/shiyunli/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import {contracts} from '../src/contracts.js';

const BASE=process.env.PROTOTYPE_URL||'http://127.0.0.1:4173/';
const ids=Object.keys(contracts);
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1600,height:1100}});
p.setDefaultTimeout(8000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const click=a=>p.locator('[data-action="'+a+'"]').last().click();
const srcs=new Set();
try{
 await p.goto(BASE);await p.waitForTimeout(300);

 await p.locator('[data-view=docs]').click();
 await p.locator('[data-doc-tab="页面需求"]').first().click();
 let sections=0;
 for(const id of ids){
  await p.locator('[data-doc-page="'+id+'"]').first().click();
  await p.waitForTimeout(60);
  const blocks=p.locator('.contract-document .action-contract');
  assert.equal(await blocks.count(),contracts[id].actions.length,id+' 交互小标题数量');
  const imgs=p.locator('.contract-document .action-contract .interaction-visuals img');
  assert.equal(await imgs.count(),contracts[id].actions.length,id+' 交互定位图数量');
  const forPage=await imgs.evaluateAll(list=>list.map(i=>i.getAttribute('src')));
  assert.equal(new Set(forPage).size,forPage.length,id+' 定位图不应重复');
  for(const s of forPage)srcs.add(s);
  sections+=contracts[id].actions.length;
 }
 assert.equal(sections,79,'交互小标题合计');
 assert.equal(srcs.size,79,'交互定位图合计');
 for(const s of srcs)assert.equal((await p.request.get(new globalThis.URL(s,BASE).href)).status(),200,'图片可访问 '+s);
 console.log('PASS 79 项交互小标题均内嵌对应定位图，图片全部可访问');
 await p.locator('[data-doc-page="M01"]').first().click();
 await p.locator('.contract-document .interaction-visuals img').first().scrollIntoViewIfNeeded();
 await p.waitForTimeout(400);
 assert.ok(await p.locator('.contract-document .interaction-visuals img').first().evaluate(i=>i.naturalWidth>0),'定位图实际渲染');
 console.log('PASS 定位图在文档中实际渲染');

 await p.locator('[data-view=admin]').click();await p.waitForTimeout(150);
 await p.locator('[name=login]').fill('admin');await p.locator('[name=password]').fill('prototype');
 await p.locator('.login-card button[type=submit]').click();await p.waitForTimeout(150);
 await p.locator('[data-page=B04]').click();await click('toggle-req');await p.waitForTimeout(150);
 await p.locator('[data-req-tab=page]').first().click();await p.waitForTimeout(150);
 const drawer=p.locator('.req-drawer');
 assert.equal(await drawer.locator('details.interaction-detail').count(),contracts.B04.actions.length,'后台需求侧栏交互条目');
 const firstDetail=drawer.locator('details.interaction-detail').first();
 await firstDetail.locator('summary').click();
 await firstDetail.locator('img').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
 assert.ok(await firstDetail.locator('img').evaluate(i=>i.naturalWidth>0),'侧栏定位图渲染');
 await firstDetail.locator('[data-visual-key]').click();await p.waitForTimeout(200);
 const viewer=p.locator('.interaction-image-dialog[open]');
 assert.equal(await viewer.count(),1,'点击可放大');
 await viewer.locator('img').scrollIntoViewIfNeeded();await p.waitForTimeout(300);
 assert.ok(await viewer.locator('img').evaluate(i=>i.naturalWidth>0),'放大图渲染');
 assert.match(await viewer.locator('header').innerText(),new RegExp(contracts.B04.actions[0][0]));
 await p.screenshot({path:'verification/interaction-viewer.png'});
 await p.keyboard.press('Escape');await p.waitForTimeout(200);
 assert.equal(await p.locator('.interaction-image-dialog').count(),0,'Esc 关闭放大图');
 assert.equal(await drawer.count(),1,'关闭放大图不关闭需求侧栏');
 console.log('PASS 需求侧栏定位图、点击放大与 Esc 关闭');

 await p.locator('[data-view=mini]').click();await p.waitForTimeout(150);
 await p.locator('.mini-tabbar [data-page=M07]').click();await p.waitForTimeout(150);
 await click('agreement');await p.waitForTimeout(150);
 assert.match(await p.locator('.policy-document h2').innerText(),/用户服务协议/);
 assert.match(await p.locator('.policy-document').innerText(),/示例耗材运营有限公司/);
 await p.locator('[data-action=policy-tab][data-tab=privacy]').click();await p.waitForTimeout(120);
 assert.match(await p.locator('.policy-document h2').innerText(),/隐私政策/);
 const policy=await p.locator('.policy-document').innerText();
 for(const key of ['存储期限','撤回','注销','个人信息处理者','邮箱'])assert.ok(policy.includes(key),'隐私政策缺少 '+key);
 assert.match(await p.locator('.policy-tabs [aria-selected=true]').innerText(),/隐私政策/);
 await click('subpage-back');await p.waitForTimeout(150);
 assert.equal(await p.locator('.policy-document').count(),0,'返回后关闭协议页');
 assert.match(await p.locator('.mini-scroll').innerText(),/用户协议与隐私说明/,'返回我的页面');
 assert.equal(await p.locator('.mini-scroll .settings-row').filter({hasText:'我的订单'}).count(),0,'我的页面不再有我的订单入口');
 console.log('PASS 我的→协议切换→返回，且我的订单入口已移除');

 await click('logout-mini');await p.waitForTimeout(150);
 await click('confirm-action');await p.waitForTimeout(200);
 await p.locator('.mini-tabbar [data-page=M07]').click();await p.waitForTimeout(150);
 await click('login-mini');await p.waitForTimeout(150);
 assert.equal(await p.locator('[data-action=confirm-login-mini]').isDisabled(),true,'未同意不可登录');
 await p.locator('.privacy-consent [data-action=agreement][data-tab=service]').click();await p.waitForTimeout(150);
 assert.match(await p.locator('.policy-document h2').innerText(),/用户服务协议/);
 await click('subpage-back');await p.waitForTimeout(150);
 assert.equal(await p.locator('.privacy-consent').count(),1,'返回授权弹窗');
 await p.locator('.privacy-consent input[data-action=privacy-consent]').check();
 assert.equal(await p.locator('[data-action=confirm-login-mini]').isDisabled(),false,'勾选后可登录');
 await click('confirm-login-mini');await p.waitForTimeout(200);
 assert.equal(await p.locator('.privacy-consent').count(),0,'登录后关闭授权弹窗');
 assert.match(await p.locator('.mini-scroll').innerText(),/用户协议与隐私说明/,'登录后留在我的页面');
 console.log('PASS 授权弹窗→协议→返回保留上下文，未勾选不可登录');

 assert.deepEqual(errors,[],'浏览器运行时错误');
 console.log('PASS 无浏览器运行时错误');
}catch(e){
 console.error('FAILED',e.stack);
 console.error('BROWSER_ERRORS',errors);
 await p.screenshot({path:'verification/interaction-check-failure.png',fullPage:true});
 process.exitCode=1;
}finally{await b.close();}
