# 微信支付交互与文案修正

- 业务页面移除模拟、虚构、不会扣款等提示，测试账号放到手机外工作台工具中。
- 待支付订单点击去支付后打开微信支付页，只有微信支付，无零钱或银行卡选择。
- 支付页展示商户、金额、订单号、取消和确认支付；操作区不随正文滚动。
- 支付失败支持重试，未知结果只能查询原交易，明确未付才可重试。
- 需求侧栏、内嵌 PRD 与当前 PRD v1.1 同步支付入口要求。

## 已验证

- `node verification/payment-check.mjs`：9 项专项检查通过；含桌面和390px窄屏、取消/关闭、失败重试、未知查询、金额/库存、账单返回及后台文案。
- `npm test`：6/6 领域回归通过。
- `npm run build`：成功；保留现有 bundle 大小警告。
- 图片：payment-wechat-desktop.png、payment-wechat-phone.png、payment-wechat-narrow.png。

## 验证范围

以上为本地原型证据。未进行真实微信支付或生产验收。旧的 browser-check.mjs 全流程脚本在已关闭弹窗上再次查找 close-modal 时停止，本轮不以该脚本声称全系统通过；支付覆盖以 payment-check.mjs 为准。
