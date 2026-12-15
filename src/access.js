import {uuid} from './identifiers.js';
export const menus = [
 {id:'B04',name:'订单管理',actions:{pickup:'核销交货',review:'审核退款',refund:'发起整单退款',close:'关闭未付款订单'}},
 {id:'B02',name:'商品管理',actions:{create:'新增',import:'导入',update:'修改',toggle:'上架 / 下架'}},
 {id:'B03',name:'库存管理',actions:{add:'新增入库',import:'导入入库',short:'登记盘亏',correct:'复盘校正'}},
 {id:'B05',name:'统计与对账',actions:{import:'导入账单',export:'导出'}},
 {id:'B06',name:'取货点设置',actions:{create:'新增',update:'修改',toggle:'开启 / 暂停接单'}},
 {id:'B07',name:'账号管理',actions:{create:'新增',update:'修改',toggle:'启用 / 停用',password:'重置密码'}},
 {id:'B08',name:'角色管理',actions:{view:'查看',create:'新增',update:'修改'}},
 {id:'B09',name:'操作日志',actions:{export:'导出'}},
 {id:'B10',name:'字典维护',actions:{create:'新增',update:'修改',delete:'删除'}}
];
export const allPermissions=menus.flatMap(m=>[m.id,...Object.keys(m.actions).map(k=>m.id+'.'+k)]);
export function migrateAccess(d){
 if(!d.roles)d.roles=[{id:'admin',name:'运营管理员',description:'负责日常运营与权限配置',permissions:[...allPermissions],version:1},{id:'staff',name:'取货员',description:'查看授权点位订单并核销交货',permissions:['B04','B04.pickup'],version:1}];
 const adminRole=d.roles.find(r=>r.id==='admin');if(adminRole)for(const permission of ['B08.view','B10','B10.create','B10.update','B10.delete'])if(!adminRole.permissions.includes(permission))adminRole.permissions.push(permission);
 d.auditLogs||=[];
 for(const a of d.accounts){a.roleId||=a.role||'staff';a.version||=1;delete a.dataScope;delete a.points;}
}
export const actor=d=>d.accounts.find(a=>a.id===d.role);
export const roleOf=(d,a=actor(d))=>d.roles?.find(r=>r.id===a?.roleId);
export function can(d,permission){migrateAccess(d);const a=actor(d),r=roleOf(d,a);return !!(a?.active&&r?.permissions.includes(permission.split('.')[0])&&r.permissions.includes(permission));}
export function requirePermission(d,permission){if(!can(d,permission))throw Error('无权执行此操作，请联系权限管理员');}
export function inScope(d,point){migrateAccess(d);const a=actor(d);return !!(a?.active&&d.points.some(p=>p.id===point));}
export function requireScope(d,point){migrateAccess(d);if(!inScope(d,point))throw Error('当前账号无此取货点权限');}
export function assertManagers(d){if(!d.accounts.some(a=>a.active&&['B07','B07.update','B08','B08.update'].every(k=>roleOf(d,a)?.permissions.includes(k))))throw Error('至少保留一个启用且能够管理账号和角色的账号');}
export function validateGrant(d,permissions){if(permissions.some(k=>!can(d,k)))throw Error('不能授予超过本人拥有的权限');}
export function saveRole(d,id,values){
 const name=values.name?.trim(),description=values.description?.trim()||'';
 if(!name||name.length>30||description.length>200)throw Error('角色名称为1–30字，说明最多200字');
 if(d.roles.some(r=>r.id!==id&&r.name===name))throw Error('角色名称已存在');
 const permissions=[...new Set(values.permissions||[])];
 if(!permissions.length||permissions.some(k=>!allPermissions.includes(k)))throw Error('请选择有效的菜单权限');
 if(permissions.some(k=>k.includes('.')&&!permissions.includes(k.split('.')[0])))throw Error('操作权限必须同时勾选所属菜单');
 validateGrant(d,permissions);
 const r=d.roles.find(r=>r.id===id);if(id&&!r)throw Error('角色不存在');
 if(r&&values.version!==r.version)throw Error('角色已被更新，请重新打开');
 if(r)Object.assign(r,{name,description,permissions,version:r.version+1});else d.roles.push({id:uuid(),name,description,permissions,version:1});
 assertManagers(d);return r||d.roles.at(-1);
}
export function deleteRole(d,id){if(d.accounts.some(a=>a.roleId===id))throw Error('该角色已关联账号，请先调整账号角色后再删除');const index=d.roles.findIndex(r=>r.id===id);if(index<0)throw Error('角色不存在');d.roles.splice(index,1);assertManagers(d);}
const hash=s=>{let v=2166136261;for(let i=0;i<s.length;i++)v=Math.imul(v^s.charCodeAt(i),16777619);return (v>>>0).toString(16);};
export function sanitized(value,key=''){
 if(/password|token|secret|fingerprint/i.test(key))return value?'已设置（敏感内容不记录）':null;
 if(key==='image')return value?'图片摘要 '+hash(value):null;
 if(key==='gallery')return (value||[]).map((v,i)=>'第'+(i+1)+'张 · '+hash(v));
 if(typeof value==='string'&&value.startsWith('data:image'))return '图片摘要 '+hash(value);
 if(Array.isArray(value))return value.map(v=>sanitized(v));
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([k])=>!['history','auditLogs','events','fingerprint'].includes(k)).map(([k,v])=>[k,sanitized(v,k)]));
 return value;
}
export function snapshot(d){return Object.fromEntries(['products','stock','points','accounts','roles','orders','bills'].map(k=>[k,sanitized(d[k])]));}
const fieldNames={products:'商品',stock:'库存',points:'取货点',accounts:'账号',roles:'角色',orders:'订单',name:'名称',spec:'规格',unit:'单位',price:'售价（分）',category:'分类',on:'上架状态',image:'封面',gallery:'商品图',version:'数据版本',physical:'账面库存',reserved:'订单占用',short:'盘亏状态',observedPhysical:'实盘数量',address:'地址',hours:'营业时间',phone:'联系电话',open:'接单状态',active:'启用状态',login:'登录账号',roleId:'角色',dataScope:'数据范围',password:'密码',permissions:'权限',description:'说明',base:'订单状态',payment:'支付状态',refund:'退款状态',freezes:'冻结原因',holds:'库存占用',reason:'退款原因',rejectReason:'驳回原因',paidAt:'支付时间',refundedAt:'退款时间',pickedAt:'取货时间',pickedBy:'操作人',pickupSource:'取货方式',closing:'关单处理中',closedAt:'关闭时间',cancelledAt:'取消时间',closeReason:'关闭原因',id:'编号',refundNo:'商户退款号',attempt:'商户交易号',created:'创建时间',deadline:'支付截止',code:'取货码'};
export const fieldLabel=k=>k.split('.').map(x=>fieldNames[x]||x).join(' / ');
function diff(before,after,path='',out=[]){
 if(JSON.stringify(before)===JSON.stringify(after))return out;
 if(Array.isArray(before)&&Array.isArray(after)&&[...before,...after].every(v=>v&&typeof v==='object'&&v.id)){
  const ids=new Set([...before,...after].map(v=>v.id));for(const id of ids)diff(before.find(v=>v.id===id),after.find(v=>v.id===id),path+'.'+id,out);return out;
 }
 if(before&&after&&!Array.isArray(before)&&!Array.isArray(after)&&typeof before==='object'&&typeof after==='object'){
  for(const k of new Set([...Object.keys(before),...Object.keys(after)]))diff(before[k],after[k],path?path+'.'+k:k,out);return out;
 }
 out.push({field:fieldLabel(path),before:before??null,after:after??null});return out;
}
export function audit(d,{module,action,object,source='管理后台',result='成功',before,after,message='',by}){
 migrateAccess(d);const a=actor(d);const changes=before&&after?diff(before,after):[];
 d.auditLogs.unshift({id:uuid(),at:Date.now(),actorId:by||a?.id||'system',actorName:by==='anonymous'?'未登录':by==='system'?'系统任务':by==='demo-user'?'顾青':a?.name||'未登录',roleName:source==='管理后台'?(roleOf(d)?.name||'—'):'—',module,action,object:String(object||'—'),source,result,message,changes});
 return d.auditLogs[0];
}
const running=new WeakSet();
export function transaction(d,meta,fn){
 migrateAccess(d);if(running.has(d))return fn();
 const original=structuredClone(d),before=snapshot(d);running.add(d);
 try{if(meta.permission)requirePermission(d,meta.permission);if(meta.point)requireScope(d,meta.point);const result=fn();const after=snapshot(d);if(JSON.stringify(before)===JSON.stringify(after)&&!['修改密码','重置密码'].includes(meta.action))return result;const log=audit(d,{...meta,before,after});if(meta.action==='修改密码'||meta.action==='重置密码')log.changes.push({field:'密码',before:'已设置（敏感内容不记录）',after:'已修改（敏感内容不记录）'});return result;}
 catch(error){restore(d,original);audit(d,{...meta,result:/无权|权限/.test(error.message)?'拒绝':'失败',message:error.message});throw error;}
 finally{running.delete(d);}
}

function restore(target,source){for(const k of Object.keys(target))if(!(k in source))delete target[k];for(const [k,v] of Object.entries(source)){if(Array.isArray(v)&&Array.isArray(target[k])&&v.every(x=>x&&typeof x==='object'&&x.id)){const old=target[k];target[k]=v.map(x=>{const prev=old.find(y=>y.id===x.id);if(prev){restore(prev,x);return prev;}return x;});}else if(v&&typeof v==='object'&&!Array.isArray(v)&&target[k]&&typeof target[k]==='object'&&!Array.isArray(target[k]))restore(target[k],v);else target[k]=v;}}
