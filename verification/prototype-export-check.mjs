import { chromium } from 'file:///C:/Users/QHYS0196/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1512, height: 1000 } });
const ids = ['index', 'M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'B01', 'B02', 'B03', 'B04', 'B07', 'B08', 'B10'];
const bad = [];
for (const id of ids) {
  const errors = [];
  const onConsole = message => { if (message.type() === 'error') errors.push(message.text()); };
  const onPageError = error => errors.push(error.message);
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  await page.goto(`http://127.0.0.1:4173/prototype-export/${id}.html`, { waitUntil: 'networkidle' });
  const result = await page.evaluate(() => {
    const pageScroller = document.querySelector('.page-prd-scroll');
    return {
      width: document.body.scrollWidth,
      moduleMeta: document.querySelectorAll('.hero > .meta').length,
      pagePrd: document.querySelectorAll('#page-prd .prd-card').length,
      prdSections: document.querySelectorAll('#page-prd .prd-block').length,
      statePrd: document.querySelectorAll('.state-prd').length,
      pagePrdNoInternalScroll: !pageScroller || (getComputedStyle(pageScroller).overflowY === 'visible' && pageScroller.scrollHeight === pageScroller.clientHeight),
      statePrdVisible: [...document.querySelectorAll('.state-prd')].every(el => getComputedStyle(el).display !== 'none'),
      statePrdToggleCount: document.querySelectorAll('.state-card details, .state-card summary, .state-prd-toggle').length,
      exactPickupPointLabels: [...document.querySelectorAll('.prd-row b')].filter(el => el.textContent.trim() === '取货点').length,
      hasStatePrdToggleText: document.body.innerText.includes('查看该状态对应 PRD'),
      statePrdNoInternalScroll: [...document.querySelectorAll('.state-prd-scroll')].every(el => getComputedStyle(el).overflowY === 'visible' && el.scrollHeight === el.clientHeight),
      hasAcceptance: (document.querySelector('#page-prd')?.innerText || '').includes('验收标准') || [...document.querySelectorAll('.state-prd')].some(el => el.innerText.includes('验收标准')),
      pagePrdText: document.querySelector('#page-prd')?.innerText || '',
      statePrdText: [...document.querySelectorAll('.state-prd')].map(el => el.innerText).join(' ')
    };
  });
  if (id !== 'index' && result.moduleMeta) errors.push('页面头部不应展示页内统计标签');
  if (id === 'B04' && (result.pagePrdText + result.statePrdText).includes('取消用户')) errors.push('订单 PRD 不应展示取消用户');
  if (id !== 'index' && (result.pagePrd !== 1 || result.prdSections < 1)) errors.push('缺少页面 PRD');
  if (['B02', 'M06'].includes(id) && result.statePrd < 1) errors.push('缺少弹窗对应 PRD');
  if (result.statePrdToggleCount || result.hasStatePrdToggleText) errors.push('弹窗 PRD 不应保留展开按钮');
  if (!result.statePrdVisible || !result.statePrdNoInternalScroll) errors.push('弹窗 PRD 应自动展开且不出现内部滚动条');
  if (!result.pagePrdNoInternalScroll) errors.push('页面 PRD 不应出现内部滚动条');
  if (id.startsWith('M') && result.hasAcceptance) errors.push('小程序 PRD 仍包含验收标准');
  if (id === 'M04' && (!result.pagePrdText.includes('必填项') || !result.pagePrdText.includes('联系电话'))) errors.push('小程序 PRD 缺少必填项');
  if (id === 'B02' && !result.statePrdText.includes('必填项')) errors.push('后台弹窗 PRD 缺少必填项');
  if (id === 'B07' && result.exactPickupPointLabels) errors.push('账号 PRD 不应关联取货点');
  if (id === 'B04' && !result.statePrdText.includes('未核销订单')) errors.push('核销 PRD 缺少未核销唯一规则');
  if (id === 'M06' && !result.pagePrdText.includes('未核销订单')) errors.push('小程序 PRD 缺少核销码唯一规则');
  if (['B02','B03','B07','B08','B10'].includes(id) && result.pagePrdText.includes('必填项')) errors.push('后台列表页 PRD 不应包含必填项');
  if (errors.length || result.width > 1512) bad.push({ id, errors, ...result });
  page.off('console', onConsole);
  page.off('pageerror', onPageError);
}
await page.goto('http://127.0.0.1:4173/docs/后台管理端PRD_1029.html', { waitUntil: 'networkidle' });
const text = await page.locator('body').innerText();
const doc = {
  h2: await page.locator('h2').count(),
  modalSection: text.includes('后台弹窗 PRD'),
  password: text.includes('修改密码'),
  pickup: text.includes('取货核销')
};
console.log(JSON.stringify({ pages: ids.length, bad, doc }, null, 2));
await browser.close();
