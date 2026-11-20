import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { marked } from 'marked';

const root = process.cwd();
const sourcePath = path.join(root, 'src', 'prd.md');
const docsDir = path.join(root, 'public', 'docs');
const markdownPath = path.join(docsDir, '耗材交易系统PRD.md');
const htmlPath = path.join(docsDir, '耗材交易系统PRD.html');
const markdown = fs.readFileSync(sourcePath, 'utf8');
const hash = crypto.createHash('sha256').update(markdown).digest('hex').slice(0, 12);
const body = marked.parse(markdown, { gfm: true, breaks: false });
const generatedAt = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
}).format(new Date());
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>汇元包装耗材平台｜产品需求文档</title>
<style>
:root{--bg:#f4f7f9;--paper:#fff;--ink:#183143;--muted:#6f8290;--line:#dce5eb;--blue:#2878f0;--soft:#f7fafc}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.75 Inter,-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}.doc-bar{position:sticky;top:0;z-index:5;height:60px;display:flex;align-items:center;justify-content:space-between;padding:0 24px;background:rgba(255,255,255,.95);border-bottom:1px solid var(--line);backdrop-filter:blur(10px)}.doc-bar a,.doc-bar button{font:inherit;color:#316da9;background:#eef5ff;border:1px solid #d5e4fa;border-radius:9px;padding:8px 14px;text-decoration:none;cursor:pointer}.doc{width:min(1180px,calc(100% - 36px));margin:28px auto 70px;padding:44px 54px;background:var(--paper);border:1px solid var(--line);border-radius:18px;box-shadow:0 16px 44px rgba(24,48,68,.07)}h1{font-size:30px;line-height:1.3;margin:0 0 20px;letter-spacing:-.03em}h2{font-size:23px;margin:42px 0 14px;padding-top:12px;border-top:1px solid #edf2f5;letter-spacing:-.02em}h3{font-size:17px;margin:28px 0 10px}p{margin:8px 0 14px}ul,ol{padding-left:24px}li{margin:4px 0}blockquote{margin:18px 0;padding:14px 18px;border-left:4px solid #efb44b;background:#fffaf1;color:#765d2b}table{width:100%;border-collapse:collapse;margin:12px 0 24px;font-size:13px}th,td{border:1px solid var(--line);padding:9px 11px;text-align:left;vertical-align:top}th{background:#f7fafc;font-weight:750;white-space:nowrap}tr:nth-child(even) td{background:#fbfcfd}code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.92em;background:#f2f6f9;padding:1px 5px;border-radius:5px}a{color:#2369c8}hr{border:0;border-top:1px solid #e8eef3;margin:34px 0}.doc-meta{margin:0 0 26px;color:var(--muted);font-size:12px}@media(max-width:760px){.doc{width:100%;margin:0;padding:26px 18px;border:0;border-radius:0}.doc-bar{padding:0 14px}h1{font-size:25px}h2{font-size:20px}table{display:block;overflow:auto}}@media print{.doc-bar{display:none}.doc{width:100%;margin:0;padding:0;border:0;box-shadow:none;background:#fff}body{background:#fff}h2{break-after:avoid}table{break-inside:auto}tr{break-inside:avoid}}
</style></head><body><header class="doc-bar"><a href="../index.html">返回汇元包装耗材平台</a><a href="../prototype-export/index.html">全部页面原型</a><button type="button" onclick="window.print()">打印 / 导出 PDF</button></header><main class="doc"><div class="doc-meta">生成时间：${generatedAt}（Asia/Shanghai） · 源文件 SHA-256 前缀：${hash}</div>${body}</main></body></html>`;
fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(markdownPath, markdown, 'utf8');
fs.writeFileSync(htmlPath, html, 'utf8');
console.log(JSON.stringify({ markdownBytes: markdown.length, htmlBytes: html.length, hash, markdownPath, htmlPath }, null, 2));
