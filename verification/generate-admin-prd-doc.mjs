import fs from 'node:fs';
import { marked } from 'marked';
import { adminPrdDocs, adminModalPrdDocs } from '../src/admin-prd.js';

const order = ['B04','B02','B03','B07','B08','B10','B01'];
const sectionDefs = [
  ['统计卡','stats'],
  ['列表字段','listFields'],
  ['状态 / 操作','statusActions'],
  ['详情字段','detailFields'],
  ['关联记录','relatedRecords'],
  ['操作说明','operations']
];

function table(rows) {
  return ['| 项目 | 说明 |','|---|---|',...rows.map(([name,desc])=>`| ${name} | ${desc} |`)].join('\n');
}
function visibleSections(doc) {
  return sectionDefs.filter(([label,key])=>{
    const rows=doc[key]||[];
    return rows.length&&!(label==='统计卡'&&rows.some(([name])=>name==='无统计卡'));
  });
}
function pageMarkdown(id,index) {
  const doc=adminPrdDocs[id];
  const parts=[`## ${index}. ${id} ${doc.title}`,'',`**页面目标：** ${doc.goal}`,''];
  visibleSections(doc).forEach(([label,key])=>{
    parts.push(`### ${label}`,'');
    parts.push(table(doc[key]));
    parts.push('');
  });
  return parts.join('\n');
}

const modalOrder = ['password','scan','pickup-done','admin-order','product','crop','product-import','stock','account','reset-password','role','dict','confirm'];
function modalMarkdown(key,index) {
  const doc=adminModalPrdDocs[key];
  const parts=[`## ${index}. ${doc.code} ${doc.title}`,'',`**弹窗目标：** ${doc.goal}`,''];
  visibleSections(doc).forEach(([label,field])=>{
    parts.push(`### ${label}`,'');
    parts.push(table(doc[field]));
    parts.push('');
  });
  return parts.join('\n');
}
const markdown = `# 汇元包装耗材平台｜后台管理端 P0 产品需求文档

- 文档编号：HC-ADMIN-PRD-1029
- 版本：v2.0
- 日期：2026-10-29
- 适用范围：管理后台 P0
- 文档结构：按「统计卡 → 列表字段 → 状态 / 操作 → 详情字段 → 关联记录 → 操作说明」组织；无统计卡或无关联记录的模块直接省略对应段，不展示空占位。

> 本文件与后台原型右侧 PRD 使用同一份数据源生成。后台原型中的页面 PRD 可直接随菜单切换查看；本文件用于评审、开发和测试归档。小程序页面 PRD 仍以用户端右侧面板为准。

## 0. 通用规则

1. 后台采用左侧模块导航、中间业务内容、右侧页面 PRD 的布局；PRD 可隐藏和重新打开。
2. 当前固定取货点为「元谋一号取货点」，后台不提供取货点切换。
3. 列表默认每页 10 条，可选 10 / 20 / 50 条；查询后回到第 1 页。
4. 金额保留 2 位小数，时间格式为 \`YYYY/MM/DD HH:mm:ss\`，空值统一显示“—”。
5. 账号只绑定角色，不与取货点关联；后台查询和操作权限由角色控制。
6. 按钮按权限显示，后端仍需再次校验权限。
7. 所有保存操作必须有成功或失败提示；失败时保留弹窗和用户输入。
8. P1 的取消与退款、核销记录与对账、退款审核、销售统计不进入当前后台范围。
9. 订单记录只展示订单编号、创建时间、付款时间、核销/确认收货时间；不展示订单状态、核销方式、操作时间线或商户交易号。
10. 不提供「重置数据」入口；退出登录不清空业务数据。

${order.map((id,i)=>pageMarkdown(id,i+1)).join('\n---\n\n')}

---

## 8. 后台弹窗 PRD

${modalOrder.map((id,i)=>modalMarkdown(id,i+1)).join('\n---\n\n')}

---

## 9. 验收标准

- [ ] 后台七个页面均能在原型中打开对应页面 PRD。
- [ ] 页面 PRD 按实际内容展示：有统计卡才显示统计卡，有关联记录才显示关联记录，其余段落顺序不变。
- [ ] 菜单切换后，右侧 PRD 标题和内容同步切换。
- [ ] 查询、重置、分页、弹窗、校验和权限规则与页面一致。
- [ ] 订单记录只展示订单编号和三个实际时间字段。
- [ ] 商品、库存、账号、角色和字典的关联记录说明与页面数据关系一致。
- [ ] 后台不出现 P1 入口或文档外字段。

## 10. 范围外

- 用户取消与退款
- 核销记录与对账
- 退款审核
- 销售统计
- 取货点设置
- 独立操作日志页面
- 自动关单倒计时
- 商户交易号
- 多取货点切换
`;

fs.writeFileSync('public/docs/后台管理端PRD_1029.md', markdown, 'utf8');

const body=marked.parse(markdown,{gfm:true,breaks:false});
const html=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>汇元包装耗材平台｜后台管理端 P0 PRD</title>
<style>
:root{--bg:#f4f7f9;--paper:#fff;--ink:#183143;--muted:#6f8290;--line:#dce5eb;--blue:#2878f0;--soft:#f7fafc}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.75 Inter,-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}.doc-bar{position:sticky;top:0;z-index:5;height:60px;display:flex;align-items:center;justify-content:space-between;padding:0 24px;background:rgba(255,255,255,.95);border-bottom:1px solid var(--line);backdrop-filter:blur(10px)}.doc-bar a,.doc-bar button{font:inherit;color:#316da9;background:#eef5ff;border:1px solid #d5e4fa;border-radius:9px;padding:8px 14px;text-decoration:none;cursor:pointer}.doc{width:min(1180px,calc(100% - 36px));margin:28px auto 70px;padding:44px 54px;background:var(--paper);border:1px solid var(--line);border-radius:18px;box-shadow:0 16px 44px rgba(24,48,68,.07)}h1{font-size:30px;line-height:1.3;margin:0 0 20px;letter-spacing:-.03em}h2{font-size:23px;margin:42px 0 14px;padding-top:12px;border-top:1px solid #edf2f5;letter-spacing:-.02em}h3{font-size:17px;margin:28px 0 10px}p{margin:8px 0 14px}ul,ol{padding-left:24px}li{margin:4px 0}blockquote{margin:18px 0;padding:14px 18px;border-left:4px solid #efb44b;background:#fffaf1;color:#765d2b}table{width:100%;border-collapse:collapse;margin:12px 0 24px;font-size:13px}th,td{border:1px solid var(--line);padding:9px 11px;text-align:left;vertical-align:top}th{background:#f7fafc;font-weight:750;white-space:nowrap}tr:nth-child(even) td{background:#fbfcfd}code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.92em;background:#f2f6f9;padding:1px 5px;border-radius:5px}a{color:#2369c8}hr{border:0;border-top:1px solid #e8eef3;margin:34px 0}input[type=checkbox]{margin-right:6px}@media(max-width:760px){.doc{width:100%;margin:0;padding:26px 18px;border:0;border-radius:0}.doc-bar{padding:0 14px}h1{font-size:25px}h2{font-size:20px}table{display:block;overflow:auto}}@media print{.doc-bar{display:none}.doc{width:100%;margin:0;padding:0;border:0;box-shadow:none;background:#fff}body{background:#fff}h2{break-after:avoid}table{break-inside:auto}tr{break-inside:avoid}}
</style></head><body><header class="doc-bar"><a href="../index.html">返回汇元包装耗材平台</a><button type="button" onclick="window.print()">打印 / 导出 PDF</button></header><main class="doc">${body}</main></body></html>`;
fs.writeFileSync('public/docs/后台管理端PRD_1029.html', html, 'utf8');
console.log(JSON.stringify({pages:order.length,sectionsPerPage:6,markdownBytes:markdown.length,htmlBytes:html.length},null,2));
