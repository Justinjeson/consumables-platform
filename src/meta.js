export const pageMeta = {
  M01: { title: '选购', subtitle: '按取货点浏览当前可售耗材', type: '小程序', req: 'PRD-M01 / FR-CAT-01', prd: 'PRD §7 · 5.1–5.2', data: 'PickupPoint · Product · Inventory', states: '默认 / 搜索 / 空库存 / 点位暂停', rule: '只展示已上架且当前点可售量大于 0 的商品；购物车不占库存。', accept: 'A01：登录、切点、浏览搜索' },
  M02: { title: '商品详情', subtitle: '确认规格、单位、价格和当前点库存', type: '小程序', req: 'PRD-M02 / FR-CAT-02', prd: 'PRD §7 · 5.2', data: 'Product · Inventory', states: '默认 / 数量校验 / 价格变化 / 下架', rule: '数量只能是正整数；提交时重新校验库存、价格版本和点位接单状态。', accept: 'A03：缺货、调价、下架' },
  M03: { title: '购物车', subtitle: '勾选多个商品后一次性结算为一个订单', type: '小程序', req: 'PRD-M03 / FR-CART-01', prd: 'PRD §7 · 5.1', data: 'Cart · CartItem · PickupPoint', states: '有商品 / 空购物车 / 失效商品 / 切点确认', rule: '购物车不占库存；一次结算的全部选中商品生成一个订单，不按商品拆单。', accept: 'A01：切点不静默丢购物车' },
  M04: { title: '确认订单', subtitle: '核对所选全部商品后提交为一张订单', type: '小程序', req: 'PRD-M04 / FR-ORDER-01', prd: 'PRD §7 · 5.3', data: 'Order · OrderItem · submit_id', states: '待提交 / 提交中 / 失败 / 创建成功', rule: '一次提交生成一个包含全部所选商品的订单；任一商品不足时整单失败，不残留部分占用。', accept: 'A02–A03：正常购买与提交阻断' },
  M05: { title: '我的订单', subtitle: '按状态筛选本人订单，查看详情、取货凭证或确认取货', type: '小程序', req: 'PRD-M05 / FR-ORDER-02', prd: 'PRD §7 · 6.1', data: 'Order · PickupCredential', states: '全部 / 待支付 / 待取货 / 已完成 / 已取消 / 空列表', rule: '只返回当前账户订单；查看详情与取货凭证进入订单详情；确认取货必须二次确认并完成整单履约。', accept: 'A04、A06：订单筛选、取货凭证与确认取货状态同步' },
  M06: { title: '订单详情', subtitle: '完成支付、出示凭证和整单退款申请', type: '小程序', req: 'PRD-M06 / FR-TRADE-01', prd: 'PRD §7 · 5.4–5.6', data: 'Order · PaymentAttempt · RefundRequest · PickupCredential', states: '待支付 / 支付确认中 / 待取货 / 退款中 / 已完成', rule: '支付成功且无履约冻结才展示有效凭证；核销码为 8 位数字流水码，仅在所有未核销订单中全局唯一。', accept: 'A02、A04、A06、A07' },
  M07: { title: '账号与登录', subtitle: '微信授权登录后连续验证手机号', type: '小程序', req: 'PRD-M07 / FR-AUTH-01', prd: 'PRD §3、§7', data: 'User · WeChat Identity · PhoneBinding', states: '未授权 / 微信已授权待手机号 / 已登录 / 授权失败', rule: '先完成微信身份授权，再自动进入手机号授权；任一步拒绝则不建立登录会话，用户仍可浏览。', accept: 'A01：顺序授权失败可重试' },
  B01: { title: '后台登录', subtitle: '固定角色账号安全进入管理后台', type: '管理后台', req: 'PRD-B01 / FR-AUTH-02', prd: 'PRD §3、§8', data: 'AdminAccount · Role', states: '默认 / 错误 / 停用 / 首次改密', rule: '后台不开放自助注册；每次请求重新校验账号状态。', accept: 'A08：账号与权限' },
  B02: { title: '商品管理', subtitle: '统一维护分类、商品规格、价格和上下架', type: '管理后台', req: 'PRD-B02 / FR-CAT-03', prd: 'PRD §8 · 5.2', data: 'Category · Product · PriceVersion', states: '列表 / 新增 / 编辑 / 停用 / 校验错误', rule: '有库存或交易的规格只能停用，不能直接改成另一种商品。', accept: 'A03：调价、下架、历史快照' },
  B03: { title: '库存管理', subtitle: '按取货点查看实物、占用和可售库存', type: '管理后台', req: 'PRD-B03 / FR-INV-01', prd: 'PRD §8 · 5.7', data: 'Inventory · StockEvent · ShortageRecord', states: '正常 / 补货 / 版本冲突 / 短缺冻结', rule: '可售 = 实物 − 占用；校正不能覆盖占用，短缺先停售再处置订单。', accept: 'A08：补货、校正、短缺' },
  B04: { title: '订单管理', subtitle: '订单查询、扫码核销、退款审核和异常处置', type: '管理后台', req: 'PRD-B04 / FR-ORDER-03', prd: 'PRD §8 · 5.4–5.6', data: 'Order · PickupVerification · RefundRequest', states: '订单 / 待审核 / 核销记录 / 异常资金', rule: '扫码只查询，核对规格数量后确认；首次核销才扣库存并交货。', accept: 'A05–A07：核销、退款互斥' },
  B05: { title: '统计与对账', subtitle: '用统一时间和去重口径看经营结果', type: '管理后台', req: 'PRD-B05 / FR-REPORT-01', prd: 'PRD §8 · 5.8', data: 'SalesView · PaymentLedger · ReconciliationImport', states: '统计 / 导入 / 一致 / 差异 / 待确认', rule: '订单数按订单号去重；收款退款按资金流水去重；账单完整性不可证明时如实标注。', accept: 'A09：统计与对账' },
  B06: { title: '取货点设置', subtitle: '维护地址、营业时间和接单状态', type: '管理后台', req: 'PRD-B06 / FR-POINT-01', prd: 'PRD §8 · 5.1', data: 'PickupPoint', states: '列表 / 新增 / 编辑 / 暂停接单', rule: '暂停接单只阻止新单；未结订单的实际领取地址不可修改。', accept: 'A01、A08：切点和点位' },
  B07: { title: '账号管理', subtitle: '固定角色和密码管理', type: '管理后台', req: 'PRD-B07 / FR-AUTH-03', prd: 'PRD §8 · 5.8', data: 'AdminAccount · Role · AuditRecord', states: '列表 / 新增 / 重置密码 / 停用', rule: '至少保留一名启用管理员；账号只绑定角色，不与取货点关联。', accept: 'A08：权限和最后管理员' },
};

pageMeta.B08={title:'角色管理',subtitle:'配置角色菜单与实际业务操作权限',type:'管理后台',req:'角色权限配置',prd:'PRD · 角色与日志',data:'Role · Permission',states:'列表 / 新增 / 编辑 / 删除受阻',rule:'菜单勾选隐含查询；只展示实际存在的操作；已关联角色不可删除；保留权限管理入口。',accept:'角色变更即时生效、越权拒绝、最后管理账号保护'};
pageMeta.B09={title:'操作日志',subtitle:'按操作者和业务对象追溯修改前后内容',type:'管理后台',req:'业务操作审计',prd:'PRD · 角色与日志',data:'AuditLog · FieldChange',states:'列表 / 筛选 / 详情 / 导出 / 空态',rule:'只读不可编辑删除；成功、失败与拒绝均留痕；密码不记明文。',accept:'各可编辑模块有前后对比；导出覆盖筛选全量'};
pageMeta.B01.subtitle='使用分配角色的账号安全进入后台';
pageMeta.B07.subtitle='配置账号角色与登录状态，不关联取货点';
pageMeta.B04.subtitle='订单查询、核销交货、退款审核与关单';
pageMeta.B04.states='待支付 / 支付确认 / 待取货 / 退款 / 已完成 / 已取消';
