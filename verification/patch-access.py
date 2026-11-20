from pathlib import Path
import re
p=Path('src/domain.js');s=p.read_text();s="import * as A from './access.js';\nimport {businessId} from './identifiers.js';\n"+s
s=re.sub(r'export const admin=d=>.*?;\};',"export const admin=d=>A.requirePermission(d,'B08.update');",s)
s=re.sub(r'export const scope=\(d,point\)=>.*?;\};',"export const scope=(d,point)=>A.requireScope(d,point);",s)
s=s.replace('if(forced)admin(d);','').replace('admin(d);','')
s=s.replace('id:'+chr(96)+'HC'+chr(36)+'{++d.seq}'+chr(96),"id:businessId('DD',Date.now(),d.orders.map(o=>o.id))")
s=s.replace('code:String(680000+d.seq)', 'code:String(680000+(++d.seq))')
s=s.replace("o.attempt="+chr(96)+'PAY-'+chr(36)+'{o.id}'+chr(96),"o.attempt=businessId('ZF',Date.now(),ledger(d).map(r=>r.key))")
s=s.replace("o.refundNo="+chr(96)+'RF-'+chr(36)+'{o.id}-'+chr(36)+'{o.history.length}'+chr(96),"o.refundNo=businessId('TK',Date.now(),ledger(d).map(r=>r.key))")
s=s.replace("o.payment='成功';o.closing=false;", "o.payment='成功';o.attempt||=businessId('ZF',Date.now(),ledger(d).map(r=>r.key));o.closing=false;")
s=s.replace("key:o.attempt||'PAY-'+o.id", "key:o.attempt").replace("key:'REF-'+o.id", "key:o.refundNo")
start=s.index('export function toggleAccount(');end=s.index('\nexport function ledger',start)
s=s[:start]+"export function toggleAccount(d,id){const a=d.accounts.find(a=>a.id===id);if(!a)fail('账号不存在');a.active=!a.active;a.version++;A.assertManagers(d);log(d,null,a.name+' '+(a.active?'启用':'停用'));}\n"+s[end:]
start=s.index(" if(!['admin','staff'].includes(values.role))");end=s.index(" if(a)Object.assign(a,next);",start)
s=s[:start]+''' const roleId=values.roleId||values.role,role=d.roles.find(r=>r.id===roleId);if(!role)fail('请选择有效角色');
 A.validateGrant(d,role.permissions);
 const dataScope=values.dataScope||'selected',points=[...new Set(values.points||[])];
 if(!['all','selected'].includes(dataScope)||points.some(id=>!d.points.some(p=>p.id===id))||(dataScope==='selected'&&!points.length))fail('请设置有效的取货点数据范围');
 const me=A.actor(d);if(me.dataScope!=='all'&&(dataScope==='all'||points.some(id=>!me.points.includes(id))))fail('不能授予超出本人范围的取货点');
 if(!a&&(!values.password||values.password.length<8||values.password.length>64))fail('初始密码为8–64位');
 if(values.password&&(values.password.length<8||values.password.length>64))fail('新密码为8–64位');
 if(a&&values.version!==undefined&&values.version!==a.version)fail('账号已更新，请重新打开');
 if(a&&values.password)A.requirePermission(d,'B07.password');
 const next={name,login,roleId,role:roleId,dataScope,points,version:(a?.version||0)+1,...(values.password?{password:values.password}:{})};
'''+s[end:]
s=s.replace(' log(d,null,'+chr(96)+'保存后台账号', ' A.assertManagers(d);log(d,null,'+chr(96)+'保存后台账号')
s=s.replace("scope(d,point);const code=", "A.requirePermission(d,'B04.pickup');scope(d,point);const code=")
s=s.replace("if(!a||!a.active||password!==", "if(!a||!a.active||!A.roleOf(d,a)?.permissions.length||password!==")
configs={
'createOrder':('订单管理',"'创建订单'","null","'demo-user'","'小程序'"),
'pay':('订单管理',"'支付结果更新'","null","'system'","'支付回调'"),
'cancel':('订单管理',"'取消订单'","null","'demo-user'","'小程序'"),
'pickup':('订单管理',"'核销交货'","'B04.pickup'","undefined","'管理后台'"),
'confirmReceipt':('订单管理',"'用户确认取货'","null","'demo-user'","'小程序'"),
'refund':('订单管理',"'申请整单退款'","forced?'B04.refund':null","forced?undefined:'demo-user'","forced?'管理后台':'小程序'"),
'review':('订单管理',"approve?'同意退款':'驳回退款'","'B04.review'","undefined","'管理后台'"),
'refundResult':('订单管理',"'退款结果更新'","null","'system'","'支付回调'"),
'changeStock':('库存管理',"({add:'入库',short:'登记盘亏',correct:'复盘校正'})[mode]","'B03.'+mode","undefined","'管理后台'"),
 'toggleProduct':('商品管理',"'变更上下架'","'B02.toggle'","undefined","'管理后台'"),
 'toggleAccount':('账号管理',"'变更启用状态'","'B07.toggle'","undefined","'管理后台'"),
 'saveProduct':('商品管理',"id?'修改商品':'新增商品'","id?'B02.update':'B02.create'","undefined","'管理后台'"),
 'savePoint':('取货点设置',"id?'修改取货点':'新增取货点'","id?'B06.update':'B06.create'","undefined","'管理后台'"),
 'saveAccount':('账号管理',"id?'修改账号':'新增账号'","id?'B07.update':'B07.create'","undefined","'管理后台'"),
 'changePassword':('账号管理',"'修改密码'","null","undefined","'管理后台'"),
 'requestClose':('订单管理',"'关闭订单'","'B04.close'","undefined","'管理后台'"),
 'resolvePayment':('订单管理',"'查询支付结果'","'B04.query'","undefined","'管理后台'"),
}
for name,(module,action,perm,by,source) in configs.items():
 m=re.search(r'export function '+name+r'\(([^\n]+?)\)',s)
 args={'createOrder':'d,values','refund':'d,id,reason,forced=false'}.get(name,m.group(1).strip())
 forward='d,values' if name=='createOrder' else ','.join(x.split('=')[0].strip() for x in args.split(','))
 s=s.replace('export function '+name+'(', 'function _'+name+'(',1)
 point='point' if name in ['pickup','changeStock'] else 'id?order(d,id).point:null' if name in ['review','requestClose','resolvePayment'] else 'forced?order(d,id).point:null' if name=='refund' else 'undefined'
 obj='values.point' if name=='createOrder' else "id||'新增'" if 'id' in args.split(',') else 'd.role'
 s+=f"\nexport function {name}({args}){{return A.transaction(d,{{module:'{module}',action:{action},permission:{perm},by:{by},source:{source},object:{obj},point:{point}}},()=>_{name}({forward}));}}\n"
s+='''
export function saveRole(d,id,values){return A.transaction(d,{module:'角色管理',action:id?'修改角色':'新增角色',object:id||values.name,permission:id?'B08.update':'B08.create'},()=>A.saveRole(d,id,values));}
export function deleteRole(d,id){return A.transaction(d,{module:'角色管理',action:'删除角色',object:id,permission:'B08.delete'},()=>A.deleteRole(d,id));}
export function togglePoint(d,id){return A.transaction(d,{module:'取货点设置',action:'变更接单状态',object:id,permission:'B06.toggle',point:id},()=>{const p=d.points.find(p=>p.id===id);if(!p)fail('取货点不存在');p.open=!p.open;});}
'''
p.write_text(s)
