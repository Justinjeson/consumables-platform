import {compareBills} from './reconciliation.js';
import * as A from './access.js';
import {businessId,nextOrderId,nextPickupCode,nextProductCode,uuid} from './identifiers.js';
// Local prototype only. Money is stored as integer fen; no network payment calls.
export const fresh = () => {
 const d={version:4,seq:101,pickupCodeSeq:0,user:true,boundPhone:'13800000000',policyConsent:{version:'2026-10-15',at:Date.parse('2026-10-15T00:00:00+08:00')},role:'admin',point:'A',cart:[],orders:[],events:[],bills:[],categories:['包装箱','泡沫箱','冰袋','胶带','标签'],points:[{id:'A',name:'元谋一号取货点',address:'元谋农产品交易所',hours:'08:30–18:00',phone:'021-55501001',open:true},{id:'B',name:'科创园二号取货点',address:'科创园 B 座一层 · 仓储服务站',hours:'09:00–17:30',phone:'021-55501002',open:true}],accounts:[{id:'admin',name:'运营管理员',login:'admin',role:'admin',active:true,createdAt:Date.parse('2026-10-15T10:00:00+08:00')},{id:'staff',name:'一号点取货员',login:'pickup',role:'staff',active:true,createdAt:Date.parse('2026-10-15T10:30:00+08:00')}],products:[
 {id:'p1',code:'SP0000001',name:'五层加厚纸箱',spec:'400 × 300 × 300 mm',unit:'个',category:'包装箱',price:680,art:'box',color:'#c69b6c',on:true,version:1},
 {id:'p2',code:'SP0000002',name:'冷链保温泡沫箱',spec:'15 L · 箱体厚度 30 mm',unit:'个',category:'泡沫箱',price:1890,art:'foam',color:'#d2dce0',on:true,version:1},
 {id:'p3',code:'SP0000003',name:'蓄冷冰袋',spec:'500 g · 注水型',unit:'袋',category:'冰袋',price:240,art:'ice',color:'#a8cbdc',on:true,version:1},
 {id:'p4',code:'SP0000004',name:'透明封箱胶带',spec:'48 mm × 100 m',unit:'卷',category:'胶带',price:850,art:'tape',color:'#ddbd84',on:true,version:1},
 {id:'p5',code:'SP0000005',name:'热敏物流标签',spec:'100 × 150 mm · 500 张',unit:'卷',category:'标签',price:2400,art:'label',color:'#d9dedc',on:true,version:1},
 {id:'p6',code:'SP0000006',name:'轻量快递纸箱',spec:'300 × 200 × 200 mm',unit:'个',category:'包装箱',price:390,art:'box',color:'#bc9873',on:true,version:1}],stock:{}};
 d.points.forEach((pt,j)=>d.products.forEach((p,i)=>d.stock[`${pt.id}:${p.id}`]={physical:[180,96,320,120,68,240][i]-j*22,reserved:0,version:1,short:false}));
 const add=(point,items,status,contact,ago)=>{const o=createOrder(d,{point,items:items.map(([id,qty])=>({id,qty,version:1})),name:contact,phone:'13800000000',key:`seed-${++d.seq}`});o.created=Date.now()-ago*60000;o.deadline=o.created+900000;o.history=[{at:o.created,text:'订单创建，库存已预留'}];if(!['待支付','已取消'].includes(status))pay(d,o.id);if(status==='已完成')pickup(d,o.id,point);if(status==='退款审核中')refund(d,o.id,'采购计划调整');if(status==='已退款'){refund(d,o.id,'采购计划调整');review(d,o.id,true,'');refundResult(d,o.id,true);}if(status==='已取消'){cancel(d,o.id);o.closeReason='超过15分钟未付款，订单自动取消';o.cancelledBy='system';o.cancelledAt=o.created+900000;}if(contact==='林舟')o.user='other-demo-user';return o;};
 add('A',[['p1',12],['p4',3]],'待取货','顾青',3);
 add('A',[['p2',4],['p3',10]],'退款审核中','顾青',2);
 add('B',[['p5',2]],'待取货','林舟',4);
 add('A',[['p6',20]],'已完成','顾青',5);
 add('B',[['p1',6]],'已退款','林舟',6);
 add('A',[['p3',8]],'已取消','顾青',20);
 d.events=[];return d;
};
const fail = msg => {throw new Error(msg);};
export const keyOf=(point,id)=>`${point}:${id}`;
export const stock=(d,point,id)=>d.stock[keyOf(point,id)]||{physical:0,reserved:0,version:0};
export const available=(d,point,id)=>{const s=stock(d,point,id);return s.physical-s.reserved;};
export const order=(d,id)=>d.orders.find(o=>o.id===id)||fail('订单不存在');
export const admin=d=>A.requirePermission(d,'B08.update');
export const scope=(d,point)=>A.requireScope(d,point);
export const log=(d,o,text)=>{const event={at:Date.now(),text,by:d.role};if(o)o.history.push(event);d.events.unshift(event);};
export const status=o=>o.base==='已取消'?'已取消':o.base==='已完成'?'已完成':o.base==='已退款'?'已退款':o.refund&&o.refund!=='已驳回'?o.refund:o.closing?'关单处理中':o.payment==='未知'?'支付确认中':o.freezes.length?'履约冻结':o.payment==='成功'?'待取货':'待支付';
function release(d,o){if(!o.holds)return;o.items.forEach(i=>{const s=stock(d,o.point,i.id);s.reserved-=i.qty;s.version++;});o.holds=false;}
function _createOrder(d,{point,items,name,phone,note='',key}){
 if(!d.user)fail('请先完成微信授权');
 const fingerprint=JSON.stringify({point,items,name,phone,note});const prev=d.orders.find(o=>o.key===key);if(prev){if(prev.fingerprint!==fingerprint)fail('同一提交编号的内容已变化，请确认原订单');return prev;}
 if(!name?.trim()||name.length>30||!/^\+?[\d\s-]{7,20}$/.test(phone))fail('请填写联系人和有效联系电话');if(note.length>200)fail('备注不能超过 200 字');
 if(!items.length)fail('请先选择商品');const pt=d.points.find(p=>p.id===point);if(!pt?.open)fail('该取货点暂停接单');
 const lines=items.map(i=>{const p=d.products.find(p=>p.id===i.id);if(!p?.on||stock(d,point,i.id).short)fail('商品已停售，请返回选购');if(i.version!==p.version)fail('商品价格已变化，请重新确认');if(!Number.isSafeInteger(i.qty)||i.qty<1||i.qty>available(d,point,i.id))fail(`${p.name} 库存不足或数量不正确`);return {...p,gallery:[...(p.gallery||[])],qty:i.qty};});
 if(new Set(lines.map(i=>i.id)).size!==lines.length)fail('商品条目重复');
 const createdAt=Date.now(),o={id:nextOrderId(d,createdAt),key,fingerprint,point,pointSnapshot:{...pt},user:'demo-user',items:lines,total:lines.reduce((s,i)=>s+i.qty*i.price,0),name:name.trim(),phone,note,created:createdAt,createdBy:'demo-user',createdByName:name.trim(),deadline:createdAt+900000,base:'开放',payment:'未支付',refund:null,freezes:[],holds:true,code:nextPickupCode(d),history:[]};
 if(o.total>100000000)fail('订单金额超过上限');
 lines.forEach(i=>{const s=stock(d,point,i.id);s.reserved+=i.qty;s.version++;});d.orders.unshift(o);log(d,o,'订单创建，库存已预留');return o;
}
function _pay(d,id){const o=order(d,id);if(o.payment==='成功')return o;if(o.base!=='开放')fail('订单已关闭，无法继续支付');if(o.payment==='未支付'&&Date.now()>=o.deadline)fail('支付期限已到，无法继续支付');o.payment='成功';o.attempt||=businessId('ZF',Date.now(),ledger(d).map(r=>r.key));o.closing=false;o.paidAt=Date.now();log(d,o,o.freezes.length?'付款已确认，保持冻结':'付款已确认，可以到点取货');return o;}

function _cancel(d,id){const o=order(d,id);if(o.base==='已取消')return o;if(o.payment==='成功')fail('已付款，请申请退款');if(o.payment==='未知')fail('支付结果确认中，请先查询结果');if(o.base!=='开放')fail('当前状态不能取消');o.base='已取消';o.cancelledAt=Date.now();o.closeReason||='主动取消';o.cancelledBy||=(o.closeReason.includes('15分钟')?'system':'demo-user');o.closing=false;release(d,o);log(d,o,'确认未付款，订单取消并释放占用');return o;}
function completePickup(d,o,actor,source){
 if(o.base==='已完成')return o;
 if(o.base!=='开放'||o.payment!=='成功'||o.freezes.length||!o.holds||o.closing)fail('当前订单不可核销，请检查付款、退款和冻结状态');
 o.items.forEach(i=>{const s=stock(d,o.point,i.id);if(s.short||s.physical<i.qty||s.reserved<i.qty)fail('实物或占用不足，禁止核销');});
 o.items.forEach(i=>{const s=stock(d,o.point,i.id);s.physical-=i.qty;s.reserved-=i.qty;s.version++;});
 o.holds=false;o.base='已完成';o.pickedAt=Date.now();o.pickedBy=actor;o.pickupSource=source;
 log(d,o,source==='用户确认'?'用户确认已收到全部商品，订单完成':'工作人员核销成功，订单完成');return o;
}
function _pickup(d,id,point){const o=order(d,id);scope(d,point);if(o.point!==point)fail('订单不属于当前办理点');return completePickup(d,o,d.role,'工作人员核销');}
function _confirmReceipt(d,id){const o=order(d,id);if(!d.user||o.user!=='demo-user')fail('只能确认自己的订单');return completePickup(d,o,'demo-user','用户确认');}

function _refund(d,id,reason,forced=false){const o=order(d,id);if(!forced&&(!d.user||o.user!=='demo-user'))fail('只能为自己的订单申请退款');if(!reason?.trim()||reason.length>200)fail('请填写 1–200 字退款原因');if(o.base!=='开放'||o.payment!=='成功')fail('仅已付款未核销订单可退款');if(o.refund&&o.refund!=='已驳回')fail('已有退款在处理中，请查看原申请');o.refund='退款审核中';o.reason=reason.trim();delete o.rejectReason;if(!o.freezes.includes('退款冻结'))o.freezes.push('退款冻结');log(d,o,`退款申请：${reason}`);if(forced)review(d,id,true,reason);return o;}
function _review(d,id,approve,reason){const o=order(d,id);if(o.refund!=='退款审核中')fail('申请已处理，请刷新');if(!approve&&(!reason?.trim()||reason.length>200))fail('驳回原因必填');if(approve){o.refund='退款中';o.refundNo=businessId('TK',Date.now(),ledger(d).map(r=>r.key));log(d,o,'已同意，原路退款处理中');}else{o.refund='已驳回';o.freezes=o.freezes.filter(f=>f!=='退款冻结');o.rejectReason=reason;log(d,o,`退款驳回：${reason}`);}return o;}
function _refundResult(d,id,success){const o=order(d,id);if(o.base==='已退款')return o;if(o.refund!=='退款中')fail('暂无已发起的退款');if(success){o.freezes=o.freezes.filter(f=>f!=='退款冻结');o.refund='已退款';o.base='已退款';o.refundedAt=Date.now();delete o.refundResult;release(d,o);log(d,o,'全额原路退款成功，占用已释放');}else{o.refund='退款中';o.refundResult='待确认';log(d,o,'退款结果暂未确认，继续保留占用和核销冻结');}return o;}
function _changeStock(d,point,id,mode,qty,reason,version){const s=stock(d,point,id);if(s.version!==version)fail('库存已更新，请关闭后重新打开');if(!Number.isSafeInteger(qty)||qty<0||qty>1000000||(mode==='add'&&qty===0))fail('请填写有效整数数量');if(reason?.length>200)fail('说明不能超过200字');if(mode!=='add'&&!reason?.trim())fail('校正或短缺原因必填');if(!['add','correct','short'].includes(mode))fail('未知库存操作');if(mode==='short'){if(qty>=s.physical)fail('短缺现场数量必须少于账面实物数量');s.observedPhysical=qty;s.short=true;d.products.find(p=>p.id===id).on=false;d.orders.filter(o=>o.point===point&&o.holds&&o.items.some(i=>i.id===id)).forEach(o=>{if(!o.freezes.includes('缺货冻结'))o.freezes.push('缺货冻结');log(d,o,'现场短缺，等待关闭或整单退款');});}else if(mode==='correct'){if(s.short&&d.orders.some(o=>o.point===point&&o.holds&&o.items.some(i=>i.id===id)))fail('请先关闭或退款处理全部受影响订单，再复盘校正');if(qty<s.reserved)fail('实物小于占用，请先登记短缺并处理订单');s.physical=qty;s.short=false;delete s.observedPhysical;}else s.physical+=qty;s.version++;d.stock[keyOf(point,id)]=s;log(d,null,`${point} / ${id} ${mode==='add'?'补货':mode==='short'?'登记短缺':'库存校正'} ${qty}；${reason||'常规补货'}`);}
function _toggleProduct(d,id){const p=d.products.find(p=>p.id===id);if(!p.on&&d.points.some(pt=>stock(d,pt.id,id).short))fail('短缺尚未校正，不能重新上架');p.on=!p.on;log(d,null,`${p.name} ${p.on?'上架':'下架'}`);}
function _toggleAccount(d,id){const a=d.accounts.find(a=>a.id===id);if(!a)fail('账号不存在');a.active=!a.active;a.version++;a.authVersion=(a.authVersion||1)+1;A.assertManagers(d);log(d,null,a.name+' '+(a.active?'启用':'停用'));}

export function ledger(d){return d.orders.flatMap(o=>[
 ...(o.paidAt?[{key:o.attempt,type:'收款',id:o.id,amount:o.total,at:o.paidAt}]:[]),
 ...(o.refundedAt?[{key:o.refundNo,type:'退款',id:o.id,amount:o.total,at:o.refundedAt}]:[]),
]);}

export function assertInventory(d){for(const [key,s] of Object.entries(d.stock)){if(s.reserved<0||s.physical<s.reserved)fail(`库存不变量失败 ${key}`);const expected=d.orders.filter(o=>o.holds&&key.startsWith(o.point+':')).reduce((sum,o)=>sum+o.items.filter(i=>key===`${o.point}:${i.id}`).reduce((v,i)=>v+i.qty,0),0);if(expected!==s.reserved)fail(`占用不一致 ${key}`);}return true;}
// Payment initiation and local channel result are separate, preserving unknown-result recovery.
export function startPay(d,id){const o=order(d,id);if(o.user!=='demo-user')fail('无法访问此订单');if(o.base!=='开放'||o.payment!=='未支付')fail('当前状态不可重复支付');if(Date.now()>o.deadline)fail('支付期限已到，请查询并关闭原订单');if(o.closing)fail('关单处理中，请查询原交易');if(o.freezes.length)fail('订单已冻结，暂不可支付');o.payment='未知';o.attempt=businessId('ZF',Date.now(),ledger(d).map(r=>r.key));log(d,o,'支付请求已发起，等待渠道结果');return o;}
export function unpaidResult(d,id){const o=order(d,id);if(o.base!=='开放'||o.payment!=='未知')fail('当前订单没有待确认的支付');o.payment='未支付';log(d,o,'渠道确认未付款，可以继续支付或安全取消');return o;}
export function reconcile(d,rows,range){return A.transaction(d,{module:'统计与对账',action:'导入账单',object:(range?.from||'')+' 至 '+(range?.to||''),permission:'B05.import'},()=>{const local=ledger(d).filter(r=>A.inScope(d,order(d,r.id).point));if(rows.some(r=>d.orders.some(o=>o.id===r.id&&!A.inScope(d,o.point))))fail('账单包含无权访问的取货点订单');const result=compareBills(local,rows,range);result.fingerprint=JSON.stringify(local);result.operator=d.role;d.bills.unshift(result);return result;});}


// Local simulation validation. Credentials are mock data, never real passwords.
export function login(d, loginName, password) {
 A.migrateAccess(d);const a=d.accounts.find(a=>a.login===loginName?.trim());
 if(!a||!a.active||!A.roleOf(d,a)?.permissions.length||password!==(a.password||'prototype')){A.audit(d,{module:'账号管理',action:'登录',object:loginName?.trim()||'—',result:'失败',message:'账号或密码错误，或账号已停用',by:'anonymous'});fail('账号或密码错误，或账号已停用');}
 d.role=a.id;A.audit(d,{module:'账号管理',action:'登录',object:a.login});return a;
}
function _saveProduct(d,id,values){
 const p=d.products.find(p=>p.id===id);
 const code=p?.code||(String(values.code||'').trim().toUpperCase()||nextProductCode(d)),name=values.name?.trim(),spec=values.spec?.trim(),unit=values.unit?.trim(),price=Number(values.price);
 if(!/^SP\d{7}$/.test(code))fail('商品编码格式为 SP + 7 位数字流水号');
 if(d.products.some(x=>x.id!==id&&String(x.code||'').toUpperCase()===code))fail('商品编码已存在');
 if(!name||name.length>60||!spec||spec.length>100||!unit||unit.length>8)fail('请填写商品名称（1–60字）、规格（1–100字）和单位（1–8字）');
 if(!d.categories.includes(values.category))fail('请选择有效分类');
 if(!Number.isSafeInteger(price)||price<1||price>100000000)fail('售价必须为 1–100000000 分的整数');
 if(d.products.some(x=>x.id!==id&&x.name===name&&x.spec===spec))fail('相同名称和规格的商品已存在');
 const next={code,name,spec,unit,price,category:values.category};
 if('image' in values||'gallery' in values){
  if(!values.image||typeof values.image!=='string')fail('请上传一张商品封面');
  if(!Array.isArray(values.gallery)||values.gallery.length>5||values.gallery.some(image=>typeof image!=='string'||!image))fail('商品图最多五张，请检查图片');
  next.image=values.image;next.gallery=[...values.gallery];
 }
 if(p){const changed=p.price!==price;Object.assign(p,next);if(changed)p.version++;log(d,null,`商品更新：${name}`);return p;}
 const item={id:`p-${uuid()}`,...next,art:'box',on:false,version:1};d.products.push(item);
 for(const point of d.points)d.stock[keyOf(point.id,item.id)]={physical:0,reserved:0,version:1,short:false};
 log(d,null,`新增商品：${name}，默认下架，待补货上架`);return item;
}
function _savePoint(d,id,values){
 const name=values.name?.trim(),address=values.address?.trim(),hours=values.hours?.trim(),phone=values.phone?.trim();
 if(!name||name.length>40||!address||address.length>120)fail('请填写名称（1–40字）与地址（1–120字）');
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d[–-](?:[01]\d|2[0-3]):[0-5]\d$/.test(hours))fail('营业时间格式为 08:30–18:00');
 const [start,end]=hours.split(/[–-]/);if(start>=end)fail('结束时间须晚于开始时间');
 if(!/^\+?[\d -]{7,20}$/.test(phone))fail('请填写有效联系电话');
 if(d.points.some(p=>p.id!==id&&p.name===name))fail('取货点名称已存在');
 let p=id?d.points.find(p=>p.id===id):null;if(id&&!p)fail('取货点不存在');
 if(p)Object.assign(p,{name,address,hours,phone});
 else{p={id:`P-${uuid().slice(0,8)}`,name,address,hours,phone,open:false};d.points.push(p);for(const item of d.products)d.stock[keyOf(p.id,item.id)]={physical:0,reserved:0,version:1,short:false};}
 log(d,null,`保存取货点：${name}`);return p;
}
function _saveAccount(d,id,values){
 const a=id?d.accounts.find(a=>a.id===id):null;
 if(id&&!a)fail('账号不存在');
 const name=values.name?.trim(),login=values.login?.trim();
 if(!name||name.length>30||!/^[-a-zA-Z0-9_]{3,30}$/.test(login))fail('用户名称为1–30字；用户账号为3–30位字母、数字、下划线或短横线');
 if(d.accounts.some(x=>x.id!==id&&x.login===login))fail('用户账号已存在');
 const roleId=values.roleId||values.role,role=d.roles.find(r=>r.id===roleId);if(!role)fail('请选择有效角色');
 A.validateGrant(d,role.permissions);
 if(!a&&(!values.password||values.password.length<8||values.password.length>64))fail('初始密码为8–64位');
 if(values.password&&(values.password.length<8||values.password.length>64))fail('新密码为8–64位');
 if(a&&values.version!==undefined&&values.version!==a.version)fail('账号已更新，请重新打开');
 if(a&&values.password)A.requirePermission(d,'B07.password');
 const next={name,login,roleId,role:roleId,version:(a?.version||0)+1,...(values.password?{password:values.password}:{})};
 if(a){Object.assign(a,next);delete a.dataScope;delete a.points;if(values.password)a.authVersion=(a.authVersion||1)+1;}else d.accounts.push({id:`a-${uuid()}`,...next,active:true,createdAt:Date.now()});
 A.assertManagers(d);log(d,null,`保存后台账号：${login}`);
}
function _changePassword(d,oldPassword,newPassword,confirmPassword){
 const a=d.accounts.find(a=>a.id===d.role);if(!a?.active)fail('登录已失效');
 if(oldPassword!==(a.password||'prototype'))fail('原密码不正确');
 if(newPassword.length<8||newPassword.length>64)fail('新密码为8–64位');
 if(newPassword!==confirmPassword)fail('两次输入的新密码不一致');
 if(oldPassword===newPassword)fail('新密码不能与原密码相同');
 a.password=newPassword;a.authVersion=(a.authVersion||1)+1;log(d,null,'已修改登录密码');
}
export function expireOrders(d,now=Date.now()){
 let count=0;for(const o of d.orders){if(o.base==='开放'&&o.payment==='未支付'&&now>=o.deadline){A.transaction(d,{module:'订单管理',action:'超时取消',source:'系统任务',by:'system',object:o.id},()=>{o.closeReason='超过15分钟未付款，订单自动取消';o.cancelledBy='system';_cancel(d,o.id);});count++;}}return count;
}
export function lookupPickup(d,value,point){
 A.requirePermission(d,'B04.pickup');scope(d,point);const code=value?.trim().replace(/^haocai-(?:demo|pickup):/,'').replace(/\s/g,'');
 if(!code)fail('请输入核销码或订单号');
 const o=d.orders.find(o=>(o.id===code||o.code===code)&&o.point===point);
 if(!o)fail('当前办理点未找到订单，请核对凭证与取货点');
 return o;
}

function _requestClose(d,id){
 const o=order(d,id);
 if(o.base!=='开放'||o.payment==='成功')fail('仅未完成付款的开放订单可关闭');
 if(o.payment==='未知'){o.closing=true;log(d,o,'正在查询原支付并关闭订单，保留库存占用');}
 else{o.closeReason='工作人员确认未付款后关闭';o.cancelledBy=d.role;_cancel(d,id);}
 return o;
}
function _resolvePayment(d,id,result){
 const o=order(d,id);
 if(o.base!=='开放'||o.payment!=='未知')fail('当前订单无待确认支付');
 if(result==='success')return pay(d,id);
 if(result==='unpaid'){unpaidResult(d,id);if(o.closing||Date.now()>=o.deadline){o.closeReason='确认微信未付款后关闭';_cancel(d,id);}return o;}
 if(result!=='unknown')fail('未知支付查询结果');
 log(d,o,'原支付仍在确认中，禁止重复支付或释放占用');return o;
}

export function resolvePayment(d,id,result){return A.transaction(d,{module:'订单管理',action:'支付结果更新',permission:'B04.pickup',by:undefined,source:'管理后台',object:id||'新增',point:id?order(d,id).point:null},()=>_resolvePayment(d,id,result));}

export function createOrder(d,values){return A.transaction(d,{module:'订单管理',action:'创建订单',permission:null,by:'demo-user',source:'小程序',object:values.point,point:undefined},()=>_createOrder(d,values));}
// One checkout = one order with multiple lines. This repairs legacy client-side split drafts only.
export function mergeSameCheckoutOrders(d,{userId='demo-user',windowMs=120000}={}){
 const groups=new Map();
 for(const o of d.orders.filter(o=>o.user===userId&&o.base==='开放'&&o.payment==='未支付'&&o.holds&&!o.refund&&!o.freezes?.length)){
  const key=[o.point,o.name,o.phone].join('|');
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
 }
 let merged=0;
 for(const group of groups.values()){
  if(group.length<2)continue;
  const ordered=[...group].sort((a,b)=>a.created-b.created),origin=ordered[0];
  const nearby=ordered.filter(o=>o===origin||o.created-origin.created<=windowMs);
  if(nearby.length<2)continue;
  const target=origin;
  for(const o of nearby.filter(o=>o!==target)){
   o.items.forEach(item=>{const existing=target.items.find(i=>i.id===item.id);if(existing)existing.qty+=item.qty;else target.items.push({...item});});
   target.total+=o.total;target.history=[...(target.history||[]),...(o.history||[])];
   o.holds=false;o.base='已取消';o.payment='未支付';o.closeReason='旧版拆单已合并到 '+target.id;o.cancelledAt=target.created+1;o.cancelledBy='system';merged++;
  }
 }
 if(merged)assertInventory(d);
 return merged;
}

export function invalidOrderItems(d,o){
 const productById=new Map(d.products.map(p=>[p.id,p]));
 return o.items.flatMap(item=>{
  const p=productById.get(item.id);
  if(!p)return [{id:item.id,name:item.name,reason:'商品不存在'}];
  if(!p.on)return [{id:item.id,name:p.name,reason:'商品已下架'}];
  const s=stock(d,o.point,item.id);
  const free=s.physical-s.reserved+(o.holds?item.qty:0);
  if(free<=0)return [{id:item.id,name:p.name,reason:'商品已售罄'}];
  return [];
 });
}
export function cancelInvalidOrder(d,id){
 return A.transaction(d,{module:'订单管理',action:'失效取消订单',permission:null,by:'system',source:'支付前校验',object:id||'新增',point:id?order(d,id).point:null},()=>{
  const o=order(d,id);const invalid=invalidOrderItems(d,o);
  if(!invalid.length)return {o,invalid};
  if(o.base!=='开放'||o.payment!=='未支付')fail('当前订单不可取消');
  o.base='已取消';o.cancelledAt=Date.now();o.closeReason='商品已下架或售罄，订单已取消';o.cancelledBy='system';o.closing=false;
  const existing=new Map((d.cart||[]).map(x=>[x.id,x]));
  for(const item of o.items){
   const found=existing.get(item.id);
   if(found){found.qty=(found.qty||0)+item.qty;found.selected=true;}
   else d.cart.push({id:item.id,qty:item.qty,version:item.version,selected:true});
  }
  release(d,o);log(d,o,'商品已下架或售罄，订单取消，商品退回购物车');
  return {o,invalid};
 });
}
export function pay(d,id){return A.transaction(d,{module:'订单管理',action:'支付结果更新',permission:null,by:'system',source:'支付回调',object:id||'新增',point:undefined},()=>_pay(d,id));}

export function cancel(d,id){if(!d.user||order(d,id).user!=='demo-user')fail('只能取消自己的订单');return A.transaction(d,{module:'订单管理',action:'取消订单',permission:null,by:'demo-user',source:'小程序',object:id||'新增',point:undefined},()=>_cancel(d,id));}

export function pickup(d,id,point){return A.transaction(d,{module:'订单管理',action:'核销交货',permission:'B04.pickup',by:undefined,source:'管理后台',object:id||'新增',point:point},()=>_pickup(d,id,point));}

export function confirmReceipt(d,id){return A.transaction(d,{module:'订单管理',action:'用户确认取货',permission:null,by:'demo-user',source:'小程序',object:id||'新增',point:undefined},()=>_confirmReceipt(d,id));}

export function refund(d,id,reason,forced=false){return A.transaction(d,{module:'订单管理',action:'申请整单退款',permission:forced?'B04.refund':null,by:forced?undefined:'demo-user',source:forced?'管理后台':'小程序',object:id||'新增',point:forced?order(d,id).point:null},()=>_refund(d,id,reason,forced));}

export function review(d,id,approve,reason){return A.transaction(d,{module:'订单管理',action:approve?'同意退款':'驳回退款',permission:'B04.review',by:undefined,source:'管理后台',object:id||'新增',point:id?order(d,id).point:null},()=>_review(d,id,approve,reason));}

export function refundResult(d,id,success){return A.transaction(d,{module:'订单管理',action:'退款结果更新',permission:null,by:'system',source:'支付回调',object:id||'新增',point:undefined},()=>_refundResult(d,id,success));}

export function changeStock(d,point,id,mode,qty,reason,version){return A.transaction(d,{module:'库存管理',action:({add:'入库',short:'登记盘亏',correct:'复盘校正'})[mode],permission:'B03.'+mode,by:undefined,source:'管理后台',object:id||'新增',point:point},()=>_changeStock(d,point,id,mode,qty,reason,version));}
export function importStock(d,point,rows){return A.transaction(d,{module:'库存管理',action:'导入入库',permission:'B03.import',by:undefined,source:'管理后台',object:(rows?.length||0)+' 条',point},()=>{if(!Array.isArray(rows)||!rows.length)fail('请先选择入库文件');const seen=new Set();for(const [index,row] of rows.entries()){const code=String(row.code||'').trim().toUpperCase(),qty=Number(row.qty);if(!/^SP\d{7}$/.test(code))fail(`第 ${index+1} 行商品编码格式不正确`);if(seen.has(code))fail(`第 ${index+1} 行商品编码重复`);seen.add(code);const p=d.products.find(p=>String(p.code||'').toUpperCase()===code);if(!p)fail(`第 ${index+1} 行商品编码不存在`);if(!Number.isSafeInteger(qty)||qty<1||qty>1000000)fail(`第 ${index+1} 行入库数量须为 1–1,000,000 的整数`);const s=stock(d,point,p.id);s.physical+=qty;s.version++;log(d,null,`批量入库 ${code} / ${p.name} +${qty}`);}return rows.length;});}

export function toggleProduct(d,id){return A.transaction(d,{module:'商品管理',action:'变更上下架',permission:'B02.toggle',by:undefined,source:'管理后台',object:id||'新增',point:undefined},()=>_toggleProduct(d,id));}

export function toggleAccount(d,id){return A.transaction(d,{module:'账号管理',action:'变更启用状态',permission:'B07.toggle',by:undefined,source:'管理后台',object:id||'新增',point:undefined},()=>_toggleAccount(d,id));}

export function saveProduct(d,id,values){return A.transaction(d,{module:'商品管理',action:id?'修改商品':'新增商品',permission:id?'B02.update':'B02.create',by:undefined,source:'管理后台',object:id||'新增',point:undefined},()=>_saveProduct(d,id,values));}

export function savePoint(d,id,values){return A.transaction(d,{module:'取货点设置',action:id?'修改取货点':'新增取货点',permission:id?'B06.update':'B06.create',by:undefined,source:'管理后台',object:id||'新增',point:id||undefined},()=>_savePoint(d,id,values));}

export function saveAccount(d,id,values){return A.transaction(d,{module:'账号管理',action:id?'修改账号':'新增账号',permission:id?'B07.update':'B07.create',by:undefined,source:'管理后台',object:id||'新增',point:undefined},()=>_saveAccount(d,id,values));}

export function changePassword(d,oldPassword,newPassword,confirmPassword){return A.transaction(d,{module:'账号管理',action:'修改密码',permission:null,by:undefined,source:'管理后台',object:d.role,point:undefined},()=>_changePassword(d,oldPassword,newPassword,confirmPassword));}

export function requestClose(d,id){return A.transaction(d,{module:'订单管理',action:'关闭订单',permission:'B04.close',by:undefined,source:'管理后台',object:id||'新增',point:id?order(d,id).point:null},()=>_requestClose(d,id));}


export function saveRole(d,id,values){return A.transaction(d,{module:'角色管理',action:id?'修改角色':'新增角色',object:id||values.name,permission:id?'B08.update':'B08.create'},()=>A.saveRole(d,id,values));}
export function deleteRole(d,id){return A.transaction(d,{module:'角色管理',action:'删除角色',object:id,permission:'B08.delete'},()=>A.deleteRole(d,id));}
export function togglePoint(d,id){return A.transaction(d,{module:'取货点设置',action:'变更接单状态',object:id,permission:'B06.toggle',point:id},()=>{const p=d.points.find(p=>p.id===id);if(!p)fail('取货点不存在');p.open=!p.open;});}

export function resetPassword(d,id,password='123456'){return A.transaction(d,{module:'账号管理',action:'重置密码',object:id,permission:'B07.password'},()=>{const a=d.accounts.find(a=>a.id===id);if(!a)fail('账号不存在');if(password!=='123456')fail('重置密码固定为123456');a.password='123456';a.version++;a.authVersion=(a.authVersion||1)+1;});}
