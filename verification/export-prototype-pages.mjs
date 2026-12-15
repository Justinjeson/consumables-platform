import { chromium } from 'file:///C:/Users/QHYS0196/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const EXPORT_DIR = path.join(ROOT, 'public', 'prototype-export');
const SHOT_DIR = path.join(ROOT, 'verification', 'prototype-export-captures');
fs.mkdirSync(EXPORT_DIR, { recursive: true });
fs.mkdirSync(SHOT_DIR, { recursive: true });

const BASE = 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1512, height: 1000 }, deviceScaleFactor: 1 });
const consoleErrors = [];
page.on('pageerror', e => consoleErrors.push(e.message));
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });

const modules = new Map();
const current = { id: '', group: '', title: '', route: '', summary: '', prd: null, main: null, states: [], prompts: [], errors: [] };

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function dataUrl(buf, type = 'image/png') { return `data:${type};base64,${buf.toString('base64')}`; }
function prdKey(prd) { return prd ? JSON.stringify([prd.label, prd.code, prd.title, prd.goal, prd.sections, prd.foot]) : ''; }
async function capturePrd() {
  try {
    return await page.evaluate(() => {
      const root = document.querySelector('.admin-prd, .mini-prd');
      if (!root) return null;
      const text = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
      const sections = [...root.querySelectorAll('.admin-prd-section, .mini-prd-body > section, .mini-prd-grid')].map((section, index) => {
        const items = [...section.querySelectorAll('li')].map(li => text(li)).filter(Boolean);
        const rows = [...section.querySelectorAll('.admin-prd-row, .mini-prd-fields > div, .mini-prd-grid > div')].map(row => {
          const b = text(row.querySelector('b'));
          const spans = [...row.querySelectorAll(':scope > span')].map(span => text(span)).filter(Boolean);
          const p = text(row.querySelector('p'));
          if (b) return { name: b, desc: spans[0] || '' };
          if (p) return { name: spans[0] || '', desc: p };
          return null;
        }).filter(Boolean);
        const title = text(section.querySelector('h3')).replace(/^\d+\s*/, '') || (section.matches('.mini-prd-grid') ? '验收标准' : `说明 ${index + 1}`);
        return { title, items, rows };
      }).filter(section => section.items.length || section.rows.length);
      return {
        label: text(root.querySelector('.admin-prd-kicker span, .mini-prd-kicker span')),
        code: text(root.querySelector('.admin-prd-kicker b, .mini-prd-kicker b')),
        title: text(root.querySelector('h2')),
        goal: text(root.querySelector('.admin-prd-head p, .mini-prd-head p')),
        sections,
        foot: text(root.querySelector('.admin-prd-foot, .mini-prd-foot'))
      };
    });
  } catch (error) {
    current.errors.push(`PRD 捕获失败: ${error.message}`);
    return null;
  }
}
function begin(id, group, title, route, summary, prompts) {
  current.id = id;
  current.group = group;
  current.title = title;
  current.route = route;
  current.summary = summary;
  current.prd = null;
  current.main = null;
  current.states = [];
  current.prompts = prompts;
  current.errors = [];
}
function finish() {
  modules.set(current.id, {
    id: current.id, group: current.group, title: current.title, route: current.route,
    summary: current.summary, prd: current.prd, main: current.main, states: current.states,
    prompts: current.prompts, errors: current.errors
  });
}
async function settle(ms = 120) { await page.waitForTimeout(ms); }
async function fresh() {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { localStorage.removeItem('haocai-prototype-v5'); sessionStorage.clear(); });
  await page.reload({ waitUntil: 'networkidle' });
  await settle();
}
async function fullShot(key, label, description) {
  const buf = await page.screenshot({ fullPage: true, animations: 'disabled', type: 'jpeg', quality: 82 });
  fs.writeFileSync(path.join(SHOT_DIR, `${key}.jpg`), buf);
  const prd = await capturePrd();
  const isMain = !current.main;
  const item = { key, label, description, image: dataUrl(buf, 'image/jpeg') };
  if (isMain) { current.prd = prd; current.main = item; }
  else { if (prdKey(prd) !== prdKey(current.prd)) item.prd = prd; current.states.push(item); }
  return item;
}
async function elementShot(key, locator, label, description) {
  try {
    await locator.waitFor({ state: 'visible', timeout: 5000 });
    await locator.scrollIntoViewIfNeeded();
    const buf = await locator.screenshot({ animations: 'disabled', type: 'jpeg', quality: 82 });
    fs.writeFileSync(path.join(SHOT_DIR, `${key}.jpg`), buf);
    const prd = await capturePrd();
    if (!current.prd) current.prd = prd;
    const item = { key, label, description, image: dataUrl(buf, 'image/jpeg') };
    if (prdKey(prd) !== prdKey(current.prd)) item.prd = prd;
    current.states.push(item);
    return true;
  } catch (error) {
    current.errors.push(`${label}: ${error.message}`);
    return false;
  }
}
async function toastShot(key, label, description) {
  try {
    const toast = page.locator('.toast').last();
    await toast.waitFor({ state: 'attached', timeout: 4000 });
    await toast.evaluate(el => el.classList.add('show'));
    await settle(80);
    return await elementShot(key, toast, label, description);
  } catch (error) {
    current.errors.push(`${label}: ${error.message}`);
    return false;
  }
}
async function closeModal() {
  const back = page.locator('.wechat-left [data-action=subpage-back]').last();
  if (await back.count()) { await back.click().catch(() => {}); await settle(80); return; }
  const close = page.locator('.dialog [data-action=close-modal]').last();
  if (await close.count()) await close.click().catch(() => {});
  else {
    const shade = page.locator('.phone-shade,.modal-shade').last();
    if (await shade.count()) await shade.click().catch(() => {});
  }
  await settle(80);
}
async function openAdmin() {
  await page.locator('[data-view=admin]').click();
  await settle();
}
async function loginAdmin() {
  await page.locator('[name=login]').fill('admin');
  await page.locator('[name=password]').fill('prototype');
  await page.locator('.login-card button[type=submit]').click();
  await settle(200);
}
async function navAdmin(id) {
  await page.locator(`.admin-nav [data-page=${id}]`).click();
  await settle();
}

// ---------- 用户小程序 ----------
await fresh();

begin('M01', '用户小程序', '选购', 'M01', '固定取货点下的商品浏览、分类筛选、名称搜索与加购入口。', [
  '超过库存：已达到当前可售数量',
  '搜索无结果：没有找到耗材，试试其他关键词或分类',
  '点位暂停接单：商品或取货点暂不可购买'
]);
await fullShot('M01-main', '选购主界面', '固定取货点、搜索、分类和商品列表。');
await page.locator('[data-search]').fill('不存在的耗材');
await settle();
await elementShot('M01-search-empty', page.locator('.phone-shell'), '搜索无结果', '名称搜索无匹配时的空状态。');
await page.locator('[data-search]').fill('');
await settle();
await page.evaluate(() => {
  const key = 'haocai-prototype-v5';
  const data = JSON.parse(localStorage.getItem(key));
  const extra = ['胶带', '缓冲材料', '标签纸', '封箱钉', '托盘', '缠绕膜', '气泡袋', '纸护角', '打包带', '防潮袋', '泡沫箱', '冰袋'];
  data.categories = [...new Set([...(data.categories || []), ...extra])];
  localStorage.setItem(key, JSON.stringify(data));
});
await page.reload({ waitUntil: 'networkidle' });
await settle();
await elementShot('M01-category-many', page.locator('.phone-shell'), '分类较多', '分类区最多直接展示 9 个分类项，末尾显示“全部分类”入口。');
await page.locator('[data-action=open-category-picker]').click();
await settle();
await elementShot('M01-category-picker', page.locator('.phone-shell'), '全部分类弹窗', '分类较多时通过网格弹窗完整展示并选择分类。');
await page.locator('[data-action=select-category][data-category=全部]').click();
await settle(180);
await page.locator('[data-action=add][data-id=p1]').click();
await settle(80);
await page.evaluate(() => {
  const key = 'haocai-prototype-v5';
  const data = JSON.parse(localStorage.getItem(key));
  const product = data.products.find(item => item.id === 'p1');
  const row = data.cart.find(item => item.id === 'p1');
  if (row) row.qty = 162;
  else data.cart.push({ id: 'p1', qty: 162, version: product.version, selected: true });
  localStorage.setItem(key, JSON.stringify(data));
});
await page.reload({ waitUntil: 'networkidle' });
const limitButton = page.locator('[data-action=add][data-id=p1]');
await limitButton.evaluate(el => { el.disabled = false; });
await limitButton.click();
await settle(80);
await toastShot('M01-limit-toast', '达到库存上限提示', '继续增加超过当前可售数量时的业务拦截提示。');
finish();

begin('M02', '用户小程序', '商品详情', 'M02', '展示商品图片、分类、规格、单位、售价和当前可售数量。', [
  '加入购物车：已加入购物车',
  '商品库存或点位状态变化：商品库存或点位状态已变化，请重新选择',
  '购买数量超过库存时阻断提交'
]);
await page.locator('[data-action=product][data-id=p2]').first().click();
await settle();
await fullShot('M02-main', '商品详情主界面', '商品信息、可售数量、购买数量和底部操作栏。');
await page.locator('[data-action=detail-add]').click();
await settle(80);
await toastShot('M02-add-toast', '详情页加购提示', '商品详情页加入购物车后的轻提示。');
finish();

begin('M03', '用户小程序', '购物车', 'M03', '管理当前固定取货点下的已选商品，支持全选、数量调整、删除和结算。', [
  '未勾选商品：请先勾选商品',
  '移除商品：数量将变为零，确认从购物车移除？',
  '库存不足：库存不足，不能继续增加',
  '空购物车：展示空状态和“去选购”按钮'
]);
await page.locator('.wechat-left [data-action=back]').click();
await settle();
await page.locator('[data-page=M03]').click();
await settle();
await fullShot('M03-main', '购物车主界面', '商品种数、全选、数量、金额和结算栏。');
const editableQty = page.locator('[data-cart-qty]').first();
await editableQty.fill('3');
await settle(80);
await elementShot('M03-quantity-edit', page.locator('.phone-shell'), '数量直接编辑', '点击数量数字可直接输入，按回车或移出输入框后保存。');
await editableQty.fill('1');
await editableQty.press('Enter');
await settle(120);
const minusButton = page.locator('[data-action=qty][data-delta="-1"][data-id=p2]');
if (await minusButton.count()) await minusButton.first().click(); else await page.locator('[data-action=qty][data-delta="-1"]').first().click();
await settle();
await elementShot('M03-remove-confirm', page.locator('.dialog'), '移除商品确认', '数量减到 0 时二次确认移除。');
// normal cart state: two available products
await page.evaluate(() => {
  const key='haocai-prototype-v5';
  const data=JSON.parse(localStorage.getItem(key));
  const p1=data.products.find(p=>p.id==='p1'),p2=data.products.find(p=>p.id==='p2');
  p1.on=true;p2.on=true;
  data.stock['A:p1'].reserved=0;data.stock['A:p2'].reserved=0;
  data.cart=[{id:'p1',qty:1,version:p1.version,selected:true},{id:'p2',qty:1,version:p2.version,selected:true}];
  localStorage.setItem(key,JSON.stringify(data));
});
await page.reload({waitUntil:'networkidle'});
await page.locator('[data-page=M03]').click();
await settle();
await elementShot('M03-normal', page.locator('.phone-shell'), '正常可结算', '全部商品有库存且已上架，商品行无失效提示，结算按钮可用并显示已选件数。');
// insufficient stock state: one item available less than cart quantity
await page.evaluate(() => {
  const key='haocai-prototype-v5';
  const data=JSON.parse(localStorage.getItem(key));
  const p1=data.products.find(p=>p.id==='p1'),p2=data.products.find(p=>p.id==='p2');
  p1.on=true;p2.on=true;
  const s1=data.stock['A:p1'],s2=data.stock['A:p2'];
  s2.reserved=0;s1.reserved=Math.max(0,s1.physical-1);
  data.cart=[{id:'p1',qty:2,version:p1.version,selected:true},{id:'p2',qty:1,version:p2.version,selected:true}];
  localStorage.setItem(key,JSON.stringify(data));
});
await page.reload({waitUntil:'networkidle'});
await page.locator('[data-page=M03]').click();
await settle();
await elementShot('M03-insufficient', page.locator('.phone-shell'), '库存不足', '商品行显示“库存不足，当前仅剩 1 个”；该商品仍可编辑数量，其他可结算商品可继续勾选。');
// invalid cart state: one on-sale item + one delisted item
await page.evaluate(() => {
  const key = 'haocai-prototype-v5';
  const data = JSON.parse(localStorage.getItem(key));
  data.products.find(p=>p.id==='p1').on=false;
  data.cart=[{id:'p1',qty:1,version:data.products.find(p=>p.id==='p1').version,selected:true},{id:'p2',qty:1,version:data.products.find(p=>p.id==='p2').version,selected:true}];
  localStorage.setItem(key,JSON.stringify(data));
});
await page.reload({waitUntil:'networkidle'});
await page.locator('[data-page=M03]').click();
await settle();
await elementShot('M03-invalid', page.locator('.phone-shell'), '含下架商品', '商品行显示“已下架”，勾选框禁用，仅支持删除。');
// sold out cart state: one on-sale item + one zero-stock item
await page.evaluate(() => {
  const key='haocai-prototype-v5';
  const data=JSON.parse(localStorage.getItem(key));
  const p1=data.products.find(p=>p.id==='p1'),p3=data.products.find(p=>p.id==='p3');
  p1.on=true;p3.on=true;
  data.stock['A:p1'].reserved=0;
  const s3=data.stock['A:p3'];s3.reserved=Math.max(0,s3.physical);
  data.cart=[{id:'p3',qty:1,version:p3.version,selected:true},{id:'p1',qty:1,version:p1.version,selected:true}];
  localStorage.setItem(key,JSON.stringify(data));
});
await page.reload({waitUntil:'networkidle'});
await page.locator('[data-page=M03]').click();
await settle();
await elementShot('M03-soldout', page.locator('.phone-shell'), '已售罄', '库存为 0 的商品显示“已售罄”，勾选框禁用，数量不可调整，仅支持删除。');
await page.evaluate(() => {
  const key = 'haocai-prototype-v5';
  const data = JSON.parse(localStorage.getItem(key));
  data.cart = [];
  localStorage.setItem(key, JSON.stringify(data));
});
await page.reload({ waitUntil: 'networkidle' });
await page.locator('[data-page=M03]').click();
await settle();
await elementShot('M03-empty', page.locator('.phone-shell'), '空购物车', '移除全部商品后的空状态和去选购入口。');
finish();

// reset state between modules after M03 invalid-state fixtures
await page.evaluate(() => { localStorage.removeItem('haocai-prototype-v5'); sessionStorage.clear(); });
await page.reload({waitUntil:'networkidle'});
await settle();
begin('M04', '用户小程序', '确认订单', 'M04', '核对取货点、商品清单、联系人、电话和应付金额。', [
  '联系人为空：请填写联系人',
  '联系电话为空：请填写联系电话',
  '手机号格式错误：请输入有效的 11 位手机号码',
  '备注超长：取货备注最多 200 个字符',
  '库存或价格变化：整单提交失败，不产生部分占用'
]);
await page.locator('[data-page=M01]').click();
await page.locator('[data-action=add][data-id=p1]').click();
await page.locator('[data-page=M03]').click();
await settle();
await page.locator('[data-action=checkout]').click();
await settle();
await fullShot('M04-main', '确认订单主界面', '取货点、联系人、电话、商品明细和提交栏。');
await page.locator('[name=phone]').fill('123');
await page.locator('[data-action=submit-order]').click();
await settle();
await elementShot('M04-validation', page.locator('.phone-shell'), '字段级校验', '手机号格式错误时在字段下方提示并阻断提交。');
// invalid checkout state: keep submitted items but delist one after entering checkout
await page.evaluate(() => {
  const key='haocai-prototype-v5';
  const data=JSON.parse(localStorage.getItem(key));
  data.products.find(p=>p.id==='p1').on=false;
  localStorage.setItem(key,JSON.stringify(data));
});
await page.goto(BASE+'#M04',{waitUntil:'networkidle'});
await settle();
await elementShot('M04-invalid', page.locator('.phone-shell'), '含下架商品', '确认订单页显示“以下商品暂不可结算”、失效商品原因、“返回购物车调整”，提交按钮禁用并显示“订单商品已失效”。');
finish();

begin('M05', '用户小程序', '我的订单', 'M05', '按全部、待支付、待取货、已完成、已取消查看本人订单。', [
  '无订单：展示空状态',
  '状态切换：全部 / 待支付 / 待取货 / 已完成 / 已取消',
  '待支付订单超过15分钟未付款自动取消并释放库存占用',
  '已取消页签仅在小程序端展示，后台订单管理不展示'
]);
await page.locator('.wechat-left [data-action=back]').click();
await settle();
await page.locator('[data-page=M05]').click();
await settle();
await fullShot('M05-main', '我的订单主界面', '状态页签和订单卡片。');
await page.locator('[data-filter=已取消]').click();
await settle();
await fullShot('M05-cancelled', '已取消订单', '仅小程序展示的已取消页签、灰色状态与超时取消原因。');
finish();

begin('M06', '用户小程序', '订单详情', 'M06', '查看订单状态、商品明细、取货凭证和订单记录。', [
  '原型阶段不对接微信支付',
  '点击去支付后直接判定支付成功',
  '支付成功后订单立即进入待取货并展示取货凭证',
  '确认取货：请在收到本单全部商品并核对无误后确认',
  '当前订单不能确认取货时阻断操作',
  '订单记录仅展示订单编号、创建时间、付款时间和核销/确认收货时间',
  '待支付订单超过15分钟未付款自动取消并释放库存占用',
  '已取消订单仅展示取消原因，不提供支付或取货操作'
]);
await fresh();
await page.locator('[data-page=M05]').click();
const cancelledRow = page.locator('.mini-order').filter({ hasText: '已取消' }).first();
if (await cancelledRow.count()) {
  await cancelledRow.locator('[data-action=order]').click();
  await settle();
  await fullShot('M06-cancelled', '已取消订单详情', '展示超时取消原因与已释放库存，不提供支付按钮。');
  await page.locator('.wechat-left [data-action=back]').click();
  await settle();
}
const pickupRow = page.locator('.mini-order').filter({ hasText: '待取货' }).first();
await pickupRow.locator('[data-action=order]').click();
await settle();
await fullShot('M06-main', '订单详情主界面', '待取货状态、取货码、二维码和订单信息。');
if (await page.locator('[data-action=confirm-receipt]').count()) {
  await page.locator('[data-action=confirm-receipt]').click();
  await settle();
  await elementShot('M06-receipt-confirm', page.locator('.dialog'), '确认取货弹窗', '用户确认已收到全部商品前的二次确认。');
  await closeModal();
}
await page.locator('.wechat-left [data-action=back]').click();
await settle();
const unpaidRow = page.locator('.mini-order').filter({ hasText: '待支付' }).first();
await unpaidRow.locator('[data-action=order]').click();
await settle();
await page.locator('[data-action=pay]').click();
await settle(200);
await fullShot('M06-payment', '支付成功直接进入待取货', '点击去支付后直接完成支付，订单立即进入待取货并展示取货凭证。');
await page.locator('.wechat-left [data-action=back]').click();
await settle();
finish();

begin('M07', '用户小程序', '我的', 'M07', '微信授权登录后自动进行手机号授权、协议查看和退出登录。', [
  '登录成功：微信登录成功',
  '授权前可浏览：任一项拒绝时不建立登录会话',
  '退出确认：退出后保留当前购物车和订单记录',
  '未同意协议：请先阅读并同意用户服务协议与隐私政策'
]);
await page.locator('[data-page=M07]').click();
await settle();
await fullShot('M07-main', '我的主界面', '当前登录身份、脱敏手机号、协议和退出入口。');
await page.locator('[data-action=logout-mini]').click();
await settle();
await elementShot('M07-logout', page.locator('.dialog'), '退出登录确认', '退出当前账号前确认业务数据保留。');
await page.locator('[data-action=confirm-action]').click();
await page.locator('[data-page=M07]').click();
await page.locator('[data-action=login-mini]').click();
await settle();
await page.locator('[data-action=privacy-consent]').check();
await settle();
await fullShot('M07-login', '微信授权登录', '登录流程第一步：勾选协议并完成微信身份授权。');
await page.locator('[data-action=confirm-login-mini]').click();
await settle();
await fullShot('M07-phone', '手机号授权', '登录流程第二步：微信身份授权通过后自动进入手机号授权，可选择微信绑定号码或其他号码。');
await page.locator('[data-action=phone-use-other]').click();
await settle();
await elementShot('M07-phone-other', page.locator('.dialog'), '使用其他手机号', '输入有效的 11 位手机号码并确认。');
await page.locator('[data-action=phone-auth-back]').click();
await page.locator('[data-action=allow-phone-auth]').click();
await settle();
await page.locator('[data-action=agreement]').click();
await settle();
await elementShot('M07-agreement', page.locator('.dialog'), '用户协议与隐私说明', '账户与隐私说明弹窗。');
await closeModal();
finish();

// ---------- 管理后台 ----------
await fresh();
await openAdmin();

begin('B01', '管理后台', '后台登录', 'B01', '后台账号密码登录与错误提示。', [
  '登录失败：账号或密码错误，或账号已停用',
  '登录成功：按角色进入有权限的默认页面',
  '退出登录：只退出当前会话，不清空业务数据'
]);
await fullShot('B01-main', '后台登录主界面', '后台账号和密码登录页。');
await page.locator('[name=password]').fill('wrong-password');
await page.locator('.login-card button[type=submit]').click();
await settle(150);
await elementShot('B01-error', page.locator('.login-card'), '登录失败提示', '账号或密码错误时的登录错误状态。');
await loginAdmin();
finish();

begin('B04', '管理后台', '订单管理', 'B04', '订单查询、订单详情、扫码核销和提示状态。', [
  '查询无结果：展示空状态',
  '未付款订单不可核销',
  '重复核销：此单已完成核销，请勿重复交货',
  '核销成功：核销成功，本单已完成领取',
  '订单查询失败：订单不存在或不属于当前点位'
]);
await navAdmin('B04');
await fullShot('B04-main', '订单管理主界面', '统计卡、查询条件、状态标签和订单列表。');
await page.locator('[data-action=admin-account]').click();
await page.locator('[data-action=password]').click();
await settle();
await fullShot('B04-password', '修改密码弹窗', '密码修改弹窗，以及右侧 PASSWORD 弹窗 PRD。');
await closeModal();
const adminPickupRow = page.locator('.data-table tbody tr').filter({ hasText: '待取货' }).first();
await adminPickupRow.locator('[data-action=open-order]').click();
await settle();
await fullShot('B04-detail', '订单详情', '订单状态、联系人、金额、商品明细和操作时间线。 右侧同步展示弹窗 PRD。');
await closeModal();
await page.locator('[data-action=scan]').click();
await settle();
await fullShot('B04-scan', '扫码核销', '扫码/输码查询与订单核对入口。 右侧同步展示弹窗 PRD。');
await closeModal();
const verifyRoot = page.locator('.data-table tbody tr').filter({ hasText: '待取货' }).first();
if (await verifyRoot.locator('[data-action=verify]').count()) {
  await verifyRoot.locator('[data-action=verify]').click();
  await settle();
  await fullShot('B04-verify', '待核销订单', '已识别待取货订单，等待工作人员核对商品。 右侧同步展示弹窗 PRD。');
  const confirmPickup = page.locator('[data-action=confirm-pickup]');
  if (await confirmPickup.count()) {
    await confirmPickup.click();
    await settle(200);
    await fullShot('B04-pickup-done', '核销成功结果', '核销完成后展示订单已完成领取。 右侧同步展示弹窗 PRD。');
    await closeModal();
  }
}
finish();

begin('B02', '管理后台', '商品管理', 'B02', '商品查询、新增编辑、上下架、图片裁剪和批量导入。', [
  '商品名称和规格重复：相同名称和规格的商品已存在',
  '图片缺失：请上传一张商品封面',
  '导入错误：有 N 行校验未通过，请修正文件后重新导入',
  '编码生成：导入成功后系统自动生成 SP + 7 位商品编码',
  '上下架确认：变更将影响新的操作',
  '弹窗打开时右侧 PRD 保持同层、完整展示且不被遮罩覆盖'
]);
await navAdmin('B02');
await fullShot('B02-main', '商品管理主界面', '商品查询、商品列表、导入和新增入口。');
const b02CategoryFilter = page.locator('[data-query=products] [name=category]');
assert.equal(await b02CategoryFilter.evaluate(el => el.tagName), 'SELECT');
await b02CategoryFilter.selectOption('泡沫箱');
await page.locator('[data-query=products] button[type=submit]').click();
await settle();
await fullShot('B02-category-filter', '商品分类筛选', '商品分类使用单层下拉选择，选中后按该分类筛选商品。');
await page.locator('[data-query-reset=products]').click();
await settle();
await page.locator('[data-action=edit-product]').first().click();
await settle();
await fullShot('B02-edit', '编辑商品', '商品图片、编码、名称、规格、分类、售价和单位。 右侧同步展示弹窗 PRD。');
await closeModal();
await page.locator('[data-action=new-product]').click();
await settle();
await fullShot('B02-new', '新增商品', '新建商品表单，新商品默认下架。 右侧同步展示弹窗 PRD。');
await closeModal();
await page.locator('[data-action=import-products]').click();
await settle();
await fullShot('B02-import', '批量导入商品', 'CSV/TXT 上传、模板下载和逐行校验入口。 右侧同步展示弹窗 PRD。');
await page.locator('#product-import-file').setInputFiles({
  name: 'prototype-import.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from('\ufeff商品名称,商品规格,商品分类,销售单位,售价（元）\n原型示例商品,400 × 300 × 300 mm,包装箱,个,10.00')
});
await settle(200);
await fullShot('B02-import-preview', '导入预览与校验', '展示逐行校验结果，导入成功后自动生成商品编码。 右侧同步展示弹窗 PRD。');
await closeModal();
const toggleProduct = page.locator('[data-action=toggle-product]').first();
if (await toggleProduct.count()) {
  await toggleProduct.click();
  await settle();
  await fullShot('B02-toggle', '上下架确认', '变更商品状态前的二次确认。 右侧同步展示弹窗 PRD。');
  await closeModal();
}
finish();

begin('B03', '管理后台', '库存管理', 'B03', '固定取货点的账面库存、订单占用、可售量、导入入库和新增入库。', [
  '库存更新：库存已更新',
  '库存冲突：库存已更新，请关闭后重新打开',
  '数量非法：请填写有效整数数量',
  '入库数量必须为正整数',
  '导入错误：有 N 行校验未通过，请修正文件后重新导入'
]);
await navAdmin('B03');
await fullShot('B03-main', '库存管理主界面', '固定取货点、库存公式、查询条件和库存列表。');
await page.locator('[data-action=import-stock]').click();
await settle();
await page.locator('#stock-import-file').setInputFiles({
  name: '库存入库.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from('商品编码,入库数量\nSP0000001,7')
});
await settle(200);
await fullShot('B03-import-preview', '导入入库预览', '按商品编码和入库数量逐行校验，确认后批量累加库存。 右侧同步展示弹窗 PRD。');
await closeModal();
await page.locator('[data-action=stock-add]').first().click();
await settle();
await fullShot('B03-add', '新增库存入库', '商品和入库数量。 右侧同步展示弹窗 PRD。');
await page.locator('[name=stockQty]').fill('5');
await page.locator('[data-action=save-stock]').click();
await settle(150);
await toastShot('B03-save-toast', '入库成功提示', '库存保存后的成功轻提示。');
finish();

begin('B07', '管理后台', '账号管理', 'B07', '后台账号、角色、启用状态和密码维护，账号不与取货点关联。', [
  '账号重复：账号已存在',
  '密码长度错误：初始密码为 8–64 位',
  '两次密码不一致：两次密码不一致',
  '停用确认：停用后当前会话失效',
  '最后管理员保护：至少保留一个启用且能管理账号和角色的账号'
]);
await navAdmin('B07');
await fullShot('B07-main', '账号管理主界面', '账号列表、角色、状态和操作。');
await page.locator('[data-action=edit-account]').first().click();
await settle();
await fullShot('B07-edit', '编辑运营账号', '编辑用户名称、用户账号和角色，不展示密码字段。 右侧同步展示弹窗 PRD。');
await closeModal();
await page.locator('[data-action=new-account]').first().click();
await settle();
await fullShot('B07-new', '新增运营账号', '填写用户名称、用户账号、选择角色并设置初始密码。 右侧同步展示弹窗 PRD。');
await closeModal();
await page.locator('[data-action=reset-password]').first().click();
await settle();
await fullShot('B07-reset-password', '重置账号密码', '密码固定为 123456，只读，不可调整。 右侧同步展示弹窗 PRD。');
await closeModal();
const toggleAccount = page.locator('[data-action=toggle-account]').first();
if (await toggleAccount.count()) {
  await toggleAccount.click();
  await settle();
  await fullShot('B07-toggle', '停用账号确认', '启用/停用账号前二次确认。 右侧同步展示弹窗 PRD。');
  await closeModal();
}
finish();

begin('B08', '管理后台', '角色权限', 'B08', '在角色列表中查看角色与关联账号，通过新增或编辑弹窗维护角色资料和权限。', [
  '角色重复：角色名称已存在',
  '不能授予超出本人权限',
  '至少选择一个有效权限',
  '最后管理员保护：至少保留一个能够管理账号和角色的账号'
]);
await navAdmin('B08');
await fullShot('B08-main', '角色权限主界面', '角色列表、关联账号数、权限数量，以及全选、清空、保存操作。');
await page.locator('[data-action=new-role]').first().click();
await settle();
await fullShot('B08-new', '新增角色', '填写角色名称和描述，按订单、商品、库存、账号、角色、字典顺序配置权限；右侧同步展示弹窗 PRD。');
await closeModal();

finish();

begin('B10', '管理后台', '字典维护', 'B10', '统一维护商品分类、商品规格和销售单位。', [
  '名称错误：字典名称不能为空且不能超过 30 字',
  '字典明细至少保留一条',
  '字典明细最多 100 条，名称不能超过 100 字且同一字典内不能重复',
  '已被商品使用：字典明细“X”正在被商品使用，不能删除',
  '保存成功：字典已保存'
]);
await navAdmin('B10');
await fullShot('B10-main', '字典维护主界面', '三个内置字典的代码、名称、描述、值数量和更新时间。');
await page.locator('[data-action=dict-edit][data-type=category]').first().click();
await settle();
await fullShot('B10-edit', '编辑字典：商品分类', '商品分类采用单层结构；字典代码只读，名称和描述可编辑，字典明细按行维护。右侧同步展示弹窗 PRD。');
await page.locator('[data-action=save-dict]').click();
await settle(120);
await toastShot('B10-save-toast', '字典保存提示', '保存成功后字典数量与下拉选项同步刷新。');
finish();

// ---------- 生成 HTML ----------
const allModules = [...modules.values()];
const groupStats = { '用户小程序': allModules.filter(m => m.group === '用户小程序').length, '管理后台': allModules.filter(m => m.group === '管理后台').length };
const totalStates = allModules.reduce((n, m) => n + m.states.length, 0);

const sharedCss = `
:root{--bg:#f3f6f8;--paper:#fff;--ink:#173044;--muted:#718390;--line:#dde6ec;--blue:#2878f0;--soft:#f7fafc;--green:#08a879;--amber:#d98a1d;--red:#d95662}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.65 Inter,-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
a{color:#2369c8;text-decoration:none}.topbar{position:sticky;top:0;z-index:10;height:64px;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:0 28px;background:rgba(255,255,255,.95);border-bottom:1px solid var(--line);backdrop-filter:blur(10px)}
.brand{display:flex;align-items:center;gap:11px;font-weight:800}.brand-mark{width:34px;height:34px;border-radius:10px;background:linear-gradient(145deg,#3b88fb,#1558d8);display:grid;place-items:center;color:#fff}
.top-actions{display:flex;gap:8px;flex-wrap:wrap}.top-actions a,.top-actions button{padding:8px 13px;border:1px solid #d5e3f4;border-radius:9px;background:#eef5ff;color:#2a68b5;font:inherit;cursor:pointer}
.wrap{width:min(1360px,calc(100% - 36px));margin:28px auto 70px}.hero{background:#fff;border:1px solid var(--line);border-radius:18px;padding:30px 34px;box-shadow:0 14px 38px rgba(24,48,68,.06)}
.eyebrow{display:flex;gap:8px;align-items:center;color:var(--blue);font-size:12px;font-weight:800;letter-spacing:.08em}.code{padding:3px 8px;border-radius:6px;background:#eaf3ff}
h1{font-size:30px;letter-spacing:-.03em;margin:12px 0 8px}.hero p{margin:0;color:var(--muted);max-width:860px}.meta{display:flex;gap:20px;flex-wrap:wrap;margin-top:18px;color:#617887;font-size:12px}
.section{margin-top:24px;background:#fff;border:1px solid var(--line);border-radius:18px;padding:24px 28px;box-shadow:0 10px 28px rgba(24,48,68,.04)}
.section-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:16px}.section-head h2{margin:0;font-size:20px}.section-head p{margin:4px 0 0;color:var(--muted);font-size:12px}
.main-shot{display:block;width:100%;max-height:860px;object-fit:contain;object-position:top center;background:#eef3f6;border:1px solid var(--line);border-radius:12px;cursor:zoom-in}.state-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.state-card{border:1px solid var(--line);border-radius:13px;overflow:hidden;background:var(--soft)}
.state-card img{display:block;width:100%;height:auto;max-height:620px;object-fit:contain;object-position:center;background:#f1f5f7;cursor:zoom-in}.state-caption{padding:13px 15px;border-top:1px solid var(--line);background:#fff}.state-caption b{display:block}.state-caption p{margin:4px 0 0;color:var(--muted);font-size:12px}
.prompt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.prompt{padding:12px 14px;border:1px solid var(--line);border-left:3px solid var(--amber);border-radius:9px;background:#fffbf5;color:#596c78;font-size:13px}
.prd-scroll{overflow:visible;border-radius:14px;outline:none}.prd-scroll:focus-visible{box-shadow:0 0 0 3px rgba(40,120,240,.2)}.page-prd-scroll{background:#f8fbfd}.prd-card{border:1px solid #dce7f1;border-radius:14px;overflow:hidden;background:#fff}.prd-card.compact{border-radius:10px}.prd-head{padding:20px 22px;border-bottom:1px solid #e9f0f5;background:linear-gradient(135deg,#f5f9ff,#fbfdff)}.prd-kicker{display:flex;align-items:center;gap:8px;color:#2e70c7;font-size:11px;font-weight:800;letter-spacing:.07em}.prd-kicker b{padding:3px 8px;border-radius:999px;background:#e7f1ff;font-size:10px}.prd-head h2{margin:10px 0 6px;font-size:22px;letter-spacing:-.03em}.prd-head p{margin:0;color:#70828f;font-size:12px}.prd-body{padding:0 22px 8px}.prd-block{padding:16px 0;border-bottom:1px solid #eef2f5}.prd-block:last-child{border-bottom:0}.prd-block h3{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:13px}.prd-block h3 i{width:20px;height:20px;display:grid;place-items:center;border-radius:6px;background:#eaf3ff;color:#2d70c8;font-style:normal;font-size:10px}.prd-block ul{display:grid;gap:7px;margin:0;padding-left:18px;color:#566b78;font-size:12px}.prd-rows{display:grid;gap:7px}.prd-row{display:grid;grid-template-columns:105px minmax(0,1fr);gap:10px;padding:9px 10px;border:1px solid #e6edf3;border-radius:9px;background:#f8fafc}.prd-row b{color:#344f61;font-size:11px}.prd-row span{color:#6b7f8d;font-size:11px;line-height:1.6;word-break:break-word}.prd-foot{padding:12px 22px 16px;border-top:1px solid #edf2f5;color:#8b9aa4;font-size:10px}.state-prd{border-top:1px solid var(--line);background:#fff}.state-prd .prd-scroll{margin:0 15px 15px;border:1px solid var(--line);background:#f8fbfd}.state-prd .prd-card{border:0;border-radius:10px}.state-prd .prd-head{padding:15px 16px}.state-prd .prd-head h2{font-size:18px}.state-prd .prd-body{padding:0 16px 6px}.state-prd .prd-row{grid-template-columns:88px minmax(0,1fr)}
.empty-note{padding:20px;color:var(--muted);text-align:center;border:1px dashed var(--line);border-radius:10px}.pager{display:flex;justify-content:space-between;gap:12px;margin-top:24px}.pager a{padding:10px 15px;border-radius:9px;background:#fff;border:1px solid var(--line)}
.index-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.module-card{display:flex;flex-direction:column;min-height:180px;padding:20px;border:1px solid var(--line);border-radius:14px;background:#fff;transition:.18s ease}.module-card:hover{transform:translateY(-2px);box-shadow:0 14px 28px rgba(24,48,68,.09)}.module-card .code{align-self:flex-start}.module-card h3{margin:12px 0 7px;font-size:18px}.module-card p{margin:0;color:var(--muted);font-size:12px;flex:1}.module-card small{margin-top:16px;color:#326da9;font-weight:700}
.lightbox{position:fixed;inset:0;z-index:100;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(12,24,35,.84)}.lightbox.open{display:flex}.lightbox img{max-width:100%;max-height:94vh;object-fit:contain;border-radius:8px;background:#fff}.lightbox button{position:absolute;top:18px;right:22px;width:40px;height:40px;border-radius:50%;border:0;background:#fff;font-size:22px;cursor:pointer}
@media(max-width:900px){.state-grid,.prompt-grid,.index-grid{grid-template-columns:1fr}.hero{padding:24px 20px}.section{padding:20px 18px}.wrap{width:calc(100% - 24px);margin-top:16px}.topbar{padding:0 14px}.topbar .brand span:last-child{display:none}.prd-row{grid-template-columns:1fr;gap:3px}.prd-scroll,.state-prd .prd-scroll{max-height:none;overflow:visible}}
@media print{.topbar,.pager{display:none}.wrap{width:100%;margin:0}.hero,.section{box-shadow:none;break-inside:avoid}.state-card{break-inside:avoid}.prd-scroll{max-height:none;overflow:visible;border:0}}
`;

function prdMarkup(prd, compact = false) {
  if (!prd) return '<div class="empty-note">本页 PRD 未捕获。</div>';
  const blocks = prd.sections.map((section, index) => {
    const items = section.items.length ? `<ul>${section.items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : '';
    const rows = section.rows.length ? `<div class="prd-rows">${section.rows.map(row => `<div class="prd-row"><b>${esc(row.name)}</b><span>${esc(row.desc)}</span></div>`).join('')}</div>` : '';
    return `<section class="prd-block"><h3><i>${index + 1}</i>${esc(section.title)}</h3>${items}${rows}</section>`;
  }).join('');
  return `<article class="prd-card${compact ? ' compact' : ''}"><header class="prd-head"><div class="prd-kicker"><span>${esc(prd.label || 'PRD')}</span>${prd.code ? `<b>${esc(prd.code)}</b>` : ''}</div><h2>${esc(prd.title)}</h2><p>${esc(prd.goal)}</p></header><div class="prd-body">${blocks || '<div class="empty-note">暂无 PRD 内容。</div>'}</div>${prd.foot ? `<footer class="prd-foot">${esc(prd.foot)}</footer>` : ''}</article>`;
}

function pageHtml(mod, index) {
  const prev = allModules[(index - 1 + allModules.length) % allModules.length];
  const next = allModules[(index + 1) % allModules.length];
  const states = mod.states.length ? mod.states.map(s => {
    const statePrd = s.prd && prdKey(s.prd) !== prdKey(mod.prd) ? `<section class="state-prd"><div class="prd-scroll state-prd-scroll" aria-label="弹窗 PRD">${prdMarkup(s.prd, true)}</div></section>` : '';
    return `<article class="state-card"><img src="${s.image}" alt="${esc(s.label)}" data-zoom><div class="state-caption"><b>${esc(s.label)}</b><p>${esc(s.description)}</p></div>${statePrd}</article>`;
  }).join('') : '<div class="empty-note">本模块暂无独立弹窗。</div>';
  const prompts = mod.prompts.map(p => `<div class="prompt">${esc(p)}</div>`).join('');
  const pagePrd = mod.prd ? `<div class="prd-scroll page-prd-scroll" aria-label="页面 PRD">${prdMarkup(mod.prd)}</div>` : prdMarkup(mod.prd);
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>${esc(mod.id)} ${esc(mod.title)}｜原型导出</title><style>${sharedCss}</style></head><body>
<header class="topbar"><a class="brand" href="index.html"><span class="brand-mark">汇</span><span>汇元包装耗材平台</span></a><div class="top-actions"><a href="index.html">全部页面</a><a href="#page-prd">页面 PRD</a><a href="../index.html#${esc(mod.route)}" target="_blank">打开可交互版本</a></div></header>
<main class="wrap"><section class="hero"><div class="eyebrow"><span class="code">${esc(mod.id)}</span><span>${esc(mod.group)}</span><span>第 ${index + 1} / ${allModules.length} 页</span></div><h1>${esc(mod.title)}</h1><p>${esc(mod.summary)}</p></section>
<section class="section"><div class="section-head"><div><h2>主界面</h2><p>点击图片可放大查看。</p></div></div>${mod.main ? `<img class="main-shot" src="${mod.main.image}" alt="${esc(mod.main.label)}" data-zoom>` : '<div class="empty-note">主界面截图缺失</div>'}</section>
<section class="section" id="page-prd"><div class="section-head"><div><h2>页面 PRD</h2><p>与可交互原型右侧 PRD 同步的页面级需求内容。</p></div></div>${pagePrd}</section>
<section class="section"><div class="section-head"><div><h2>弹窗与关键状态</h2><p>本模块相关弹窗、确认框、校验状态和结果页统一汇总于此；有独立 PRD 的状态直接完整展示。</p></div></div><div class="state-grid">${states}</div></section>
<section class="section"><div class="section-head"><div><h2>提示文案</h2><p>按钮反馈、校验错误、空状态和业务拦截提示。</p></div></div><div class="prompt-grid">${prompts}</div></section>
<div class="pager"><a href="${prev.id}.html">← ${esc(prev.id)} ${esc(prev.title)}</a><a href="${next.id}.html">${esc(next.id)} ${esc(next.title)} →</a></div></main>
<div class="lightbox" id="lightbox"><button type="button" aria-label="关闭">×</button><img alt="放大预览"></div>
<script>const lb=document.getElementById('lightbox'),li=lb.querySelector('img');document.querySelectorAll('[data-zoom]').forEach(el=>el.addEventListener('click',()=>{li.src=el.src;lb.classList.add('open')}));lb.addEventListener('click',e=>{if(e.target===lb||e.target.tagName==='BUTTON')lb.classList.remove('open')});document.addEventListener('keydown',e=>{if(e.key==='Escape')lb.classList.remove('open')});</script></body></html>`;
}

allModules.forEach((mod, index) => fs.writeFileSync(path.join(EXPORT_DIR, `${mod.id}.html`), pageHtml(mod, index), 'utf8'));

const cards = group => allModules.map((m, i) => m.group === group ? `<a class="module-card" href="${m.id}.html"><span class="code">${esc(m.id)}</span><h3>${esc(m.title)}</h3><p>${esc(m.summary)}</p><small>含 PRD · ${m.states.length} 个弹窗/状态 · ${m.prompts.length} 条提示 →</small></a>` : '').join('');
const indexHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>汇元包装耗材平台｜全部界面原型</title><style>${sharedCss}</style></head><body>
<header class="topbar"><a class="brand" href="index.html"><span class="brand-mark">汇</span><span>汇元包装耗材平台</span></a><div class="top-actions"><a href="../index.html" target="_blank">打开可交互原型</a></div></header>
<main class="wrap"><section class="hero"><div class="eyebrow"><span class="code">PROTOTYPE EXPORT</span><span>一页一文件</span></div><h1>汇元包装耗材平台 · 全部界面原型</h1><p>每个 HTML 对应一个页面，包含完整展示的页面 PRD、默认展开的弹窗对应 PRD、主界面截图、关键状态和提示文案。共 ${allModules.length} 个页面、${totalStates} 个弹窗/状态。</p><div class="meta"><span>用户小程序 ${groupStats['用户小程序']} 页</span><span>管理后台 ${groupStats['管理后台']} 页</span><span>导出日期 ${new Date().toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}).replaceAll('/','-')}</span></div></section>
<section class="section"><div class="section-head"><div><h2>用户小程序</h2><p>M01–M07</p></div></div><div class="index-grid">${cards('用户小程序')}</div></section>
<section class="section"><div class="section-head"><div><h2>管理后台</h2><p>B01 / B02 / B03 / B04 / B07 / B08 / B10</p></div></div><div class="index-grid">${cards('管理后台')}</div></section></main></body></html>`;
fs.writeFileSync(path.join(EXPORT_DIR, 'index.html'), indexHtml, 'utf8');

const manifest = {
  generatedAt: new Date().toISOString(),
  pageCount: allModules.length,
  stateCount: totalStates,
  modules: allModules.map(m => ({ id: m.id, title: m.title, group: m.group, url: `${m.id}.html`, pagePrd: m.prd ? { code: m.prd.code, title: m.prd.title, sections: m.prd.sections.map(s => s.title) } : null, states: m.states.map(s => ({ label: s.label, prd: s.prd ? { code: s.prd.code, title: s.prd.title } : null })), prompts: m.prompts, errors: m.errors }))
};
fs.writeFileSync(path.join(EXPORT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
fs.writeFileSync(path.join(EXPORT_DIR, 'README.md'), `# 原型页面导出\n\n- 页面数：${allModules.length}\n- 弹窗/状态数：${totalStates}\n- 总览：index.html\n- 每页包含完整展示的页面 PRD；弹窗/状态对应 PRD 默认展开并完整展示，不使用内部滚动条。\n- 每页独立 HTML，内容已内嵌图片和 PRD 文本。\n- 可交互版本：../index.html\n\n## 文件\n\n${allModules.map(m => `- [${m.id} ${m.title}](${m.id}.html) — ${m.states.length} 个弹窗/状态 · 含 PRD`).join('\n')}\n`, 'utf8');

await browser.close();
console.log(JSON.stringify({ pages: allModules.length, states: totalStates, errors: allModules.flatMap(m => m.errors.map(e => `${m.id}: ${e}`)).concat(consoleErrors) }, null, 2));
