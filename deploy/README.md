## 当前稳定入口（2026-11-18）

- 平台入口：https://justinjeson.github.io/consumables-platform/
- 完整 PRD：https://justinjeson.github.io/consumables-platform/docs/耗材交易系统PRD.html
- 静态原型：https://justinjeson.github.io/consumables-platform/prototype-export/index.html
- 发布分支：gh-pages
- Vite 构建基址：/consumables-platform/
- Cloudflare Quick Tunnel 仅用于临时演示，域名失效后不再作为交付入口。
# 原型部署记录

- 公网入口：http://47.114.41.228/
- 部署日期：2026-10-15（Asia/Shanghai）
- 当前验证版本：20261015-174036
- 系统：Alibaba Cloud Linux 4.0.6；Nginx 由 systemd 管理，已启用开机启动。
- 当前站点：/srv/haocai-prototype/current
- 版本目录：/srv/haocai-prototype/releases/20261015-174036
- 站点配置：/etc/nginx/conf.d/haocai-prototype.conf
- 日志：/var/log/nginx/haocai-prototype.access.log 与 haocai-prototype.error.log

## 20261015-174036 本次变更

发布交互说明的定位图体系与正式协议：

- 79 个交互小标题各自内嵌一张对应状态的操作截图，图中用红色数字定位点（`#e11d48`）和单一高亮描边标出操作位置，点击可放大（支持原始大小与 Esc 关闭）；需求侧栏与 PRD 文档同步，文字与流程图保持独立。
- 标注色从蓝改为红：原名蓝色与页面主色（蓝）和按钮聚焦态过于接近；现与页面主色、告警色（`#b94c55`）均可区分。
- 每个交互显式指定标注控件（`verification/interaction-targets.mjs`），并在生成时校验控件位于截图范围内、未被弹层遮挡、截图内只有一个定位点。
- “我的”页面移除重复的订单入口，订单统一从底部“订单”进入；新增按微信小程序要求成文的用户服务协议与隐私政策（各 10 节，含信息用途、存储期限、授权撤回、注销与联系方式，主体资料为示例占位）。
- 退款审核驳回在理由为空时于弹窗内联提示原因。

### 本次验证

- 逻辑测试 25 / 25 通过；Vite 构建通过。
- 发布产物 172 个文件与本地 SHA-256 清单完全一致（tar 包哈希与逐文件哈希双重校验），见 release.json。
- 公网验证：`deployment-smoke.mjs` 7 项通过、无 4xx/5xx 资源、无脚本错误；`interaction-check.mjs` 在公网地址通过 79 项内嵌图可访问、实际渲染、放大与 Esc、协议切换返回、我的订单入口移除、未勾选不可登录。
- 证据：verification/deployment-check.log、interaction-check-public.log、deployed-requirement-visual.png、deployed-visual-viewer.png。
- 可复跑命令：`node verification/deployment-smoke.mjs`、`PROTOTYPE_URL=http://47.114.41.228/ node verification/interaction-check.mjs`。此为部署冒烟检查，不代表全部业务流程已完整验收。

### 回滚

回滚到上一版：把 `/srv/haocai-prototype/current` 指回 `/srv/haocai-prototype/releases/20261015-104952` 即可（该版本为可用回滚点，不含定位图与协议改动）。

## 本次变更

发布 Vite 静态产物。公网 HTTP 环境不提供 crypto.randomUUID，原先会导致初始化白屏；现通过统一 uuid() 使用 getRandomValues 保持 UUID v4 格式与随机性，原业务编号格式及本地存储键保持不变。未更改 SSH 密码、未重启服务器、未修改云安全组。

## 验证

- 25 项逻辑测试通过，包括新增 HTTP 初始化兼容性回归。
- Vite 构建通过，仍有大于 500 kB 的 bundle 提示。
- 发布产物 93 个文件与本地 SHA-256 清单完全一致，见 release.json。
- 公网 HTTP 200；小程序加购、结算创建订单、微信支付页、后台登录与订单列表、统计默认日期、微信对账和 PRD 打开通过。
- 浏览器检查无脚本错误、无 HTTP 4xx/5xx 资源响应。
- 证据：verification/deployment-check.json、deployed-mini.png、deployed-admin.png。
- 可复跑命令：node verification/deployment-smoke.mjs。此验证是部署冒烟检查，不代表所有业务流程已完整验收。

## 使用边界

此入口是浏览器交互原型，数据保存在当前浏览器 localStorage，不在不同设备之间共享。管理员原型账号为 admin / prototype，取货员为 pickup / prototype。服务器登录凭据不写入项目文件。当前通过 HTTP IP 访问，尚未绑定域名或配置 HTTPS。首次公网访问会使用独立于本地地址的浏览器数据。

## 后续更新

重新构建后，上传 dist 到新的时间戳版本目录，校验文件哈希，再原子切换 current 软链接；只发布 dist，不上传源码、依赖或凭据。归档时使用 Python tarfile 或关闭 macOS 扩展属性，防止产生 AppleDouble 文件。先前 20261015-103246 版本存在 HTTP 初始化问题，不作为可用回滚版本。

## 登录预填更新（2026-10-15）

后台登录页默认填入 admin / prototype，密码仍掩码显示且可编辑。已在公网全新浏览器环境验证：不输入任何内容，直接点击登录进入订单管理。构建通过，93 个发布文件哈希一致。证据：verification/login-prefill-check.json、verification/deployed-login-prefilled.png。


## 临时公网演示（2026-10-30）

本地生产构建产物可通过压缩静态服务器和 `localhost.run` 临时隧道发布：

```powershell
node deploy/serve-demo.mjs
ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -R 80:127.0.0.1:4173 nokey@localhost.run
```

- 统一入口：用户小程序与管理后台位于同一原型，通过顶部双入口切换。
- 用户小程序：`/#M01`
- 管理后台：`/#B01`
- 全页面原型：`/prototype-export/index.html`
- `deploy/serve-demo.mjs` 为 `dist` 提供 gzip 静态服务；`vite.config.js` 已允许公网 Host。
- 免费隧道地址会在隧道重启后变化，仅用于临时演示，不作为长期生产域名。

- 公网隧道运行时每 45 秒请求一次公网首页，避免免费隧道因空闲断开。

## Cloudflare 快速公网隧道（优先）

```powershell
cloudflared tunnel --url http://127.0.0.1:4173 --no-autoupdate
```

- Cloudflare Quick Tunnel 会输出 `https://*.trycloudflare.com` 公网地址，无浏览器警告页。
- 返回地址前必须实测小程序、后台登录和全页面原型均为 HTTP 200。
- 账户型免费隧道仍不承诺永久在线；需要固定域名时应使用已登录的 Cloudflare Named Tunnel 或项目正式服务器。

