# 图表可读性优化 · 2026-10-14

## 本轮修改

- 小程序需求栏、后台需求侧栏、PRD 中的 Mermaid 图和逐功能 SVG 图使用统一查看器。
- 默认 100% 按可读尺寸显示，实际文字至少约 14px；大图在独立画布滚动，避免缩成缩略图。
- 支持展开大图、放大/缩小、原始大小、适应画布、鼠标拖动、触控滚动、Ctrl/Command + 滚轮缩放。适应画布用于看总览，细节阅读可恢复原始大小。
- 页面流程图初次定位到起始节点；展开和收起保留原画布缩放及滚动位置。Esc 只关闭大图，后台需求栏仍保持打开。
- 逐功能流程图按文字长度换行和调整节点高度，去掉原先最多四行的截断；提高文字对比度。

## 验证

- `node verification/diagram-check.mjs` 通过：14 个页面流程总图、59 个功能图、PRD 全篇 10 张思维导图/架构图/业务流程图。
- 检查默认实际字号、完整功能标签、SVG 内文字边界、页面横向溢出、缩放/重置/适应、拖动、滚轮、展开/关闭和焦点恢复。
- 桌面 1512×1080、窄屏 390×844 已检查；后台关闭大图不误关需求侧栏。浏览器无运行异常。
- `node verification/payment-check.mjs` 9 项支付专项检查通过；`npm test` 6/6 通过；`npm run build` 成功，保留已有分包体积警告。
- 结果明细：`diagram-check-result.json`；截图：`diagram-inline.png`、`diagram-expanded.png`、`diagram-function-expanded.png`、`diagram-mindmap-expanded.png`、`diagram-admin.png`、`diagram-narrow.png`。

以上为本地浏览器原型证据，未改变交易规则或接入外部服务。
