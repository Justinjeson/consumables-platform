import {uuid} from './identifiers.js';
import {roleOf} from './access.js';
import * as D from './domain.js';
export const orderFilters=['全部','待支付','支付确认中','关单处理中','待取货','退款审核中','退款已驳回','退款中','履约冻结','已完成','已退款','已取消'];
export function matchesState(o,state){
 if(state==='全部')return true;
 if(state==='退款已驳回')return o.refund==='已驳回'&&o.base==='开放';
 return D.status(o)===state;
}
export function stateLabels(o){return [...new Set([D.status(o),...orderFilters.filter(s=>s==='退款已驳回').filter(s=>matchesState(o,s))])];}
// Add only absent review cases. Existing user-created orders and catalog are retained.
export function addStateExamples(d){
 const result={added:0,skipped:[]},role=d.role,user=d.user;
 const admin=d.accounts.find(a=>a.active&&['B04.pickup','B04.review','B04.close','B04.query'].every(k=>roleOf(d,a)?.permissions.includes(k)));
 if(!admin)throw new Error('需要启用的管理员账号');
 d.role=admin.id;d.user=true;
 try{
  for(const state of orderFilters.slice(1)){
   if(d.orders.some(o=>matchesState(o,state)))continue;
   const point=d.points.find(pt=>pt.open&&d.products.some(p=>p.on&&!D.stock(d,pt.id,p.id).short&&D.available(d,pt.id,p.id)>0));
   const p=point&&d.products.find(p=>p.on&&!D.stock(d,point.id,p.id).short&&D.available(d,point.id,p.id)>0);
   if(!p){result.skipped.push(state);continue;}
   const o=D.createOrder(d,{point:point.id,items:[{id:p.id,qty:1,version:p.version}],name:'顾青',phone:'13800000000',key:uuid()});
   if(state==='支付确认中')D.startPay(d,o.id);
   else if(state==='关单处理中'){D.startPay(d,o.id);D.requestClose(d,o.id);}
   else if(state==='已取消'){
    D.cancel(d,o.id);
   }else if(state!=='待支付'){
    D.pay(d,o.id);
    if(state==='已完成')D.pickup(d,o.id,o.point);
    if(state==='履约冻结'){o.freezes.push('缺货冻结');D.log(d,o,'备货发现短缺，整单冻结，等待退款处理');}
    if(state.startsWith('退款')||state==='已退款'){
     D.refund(d,o.id,'采购计划调整');
     if(state==='退款已驳回')D.review(d,o.id,false,'请核对采购计划后重新提交申请');
     else if(state!=='退款审核中'){D.review(d,o.id,true,'');if(state==='已退款')D.refundResult(d,o.id,true);}
    }
   }
   result.added++;
  }
  D.assertInventory(d);return result;
 }finally{d.role=role;d.user=user;}
}
