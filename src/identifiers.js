// Public-IP HTTP previews may not expose randomUUID; keep cryptographic randomness.
export function uuid(){
 if(typeof globalThis.crypto.randomUUID==='function')return globalThis.crypto.randomUUID();
 const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&0x0f)|0x40;
 bytes[8]=(bytes[8]&0x3f)|0x80;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}
const pad=(value,length)=>String(value).padStart(length,'0');
const timestampKey=at=>new Date(at).toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}).replace(/\D/g,'');
const dateKey=at=>new Date(at).toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'}).replace(/\D/g,'');
export function businessId(prefix,at=Date.now(),used=[]){
 const date=timestampKey(at);
 for(let i=0;i<20;i++){const bytes=new Uint32Array(1);crypto.getRandomValues(bytes);const id=prefix+date+pad(bytes[0]%100000000,8);if(!used.includes(id))return id;}
 throw Error('编号生成冲突，请重试');
}
export function nextOrderId(d,at=Date.now()){
 const prefix='DD'+dateKey(at);
 const max=Math.max(0,...d.orders.map(o=>{const m=new RegExp(`^${prefix}(\\d{6})$`).exec(o.id);return m?Number(m[1]):0}));
 if(max>=999999)throw Error('当日订单流水号已用尽');
 return prefix+pad(max+1,6);
}
export function nextProductCode(d){
 const max=Math.max(0,...d.products.map(p=>{const m=/^SP(\d{7})$/.exec(String(p.code||''));return m?Number(m[1]):0}));
 if(max>=9999999)throw Error('商品编码流水号已用尽');
 return 'SP'+pad(max+1,7);
}
const pickupCodeSettled=o=>['已完成','已取消','已退款'].includes(o.base);
const pickupCodeNumber=o=>/^\d{8}$/.test(String(o.code||''))?Number(o.code):0;
export function nextPickupCode(d,excludeId=''){
 const used=new Set(d.orders.filter(o=>o.id!==excludeId&&!pickupCodeSettled(o)).map(o=>String(o.code||'')).filter(code=>/^\d{8}$/.test(code)));
 let seq=Number(d.pickupCodeSeq)||0;
 for(let i=0;i<100000000;i++){
  seq=seq>=99999999?1:seq+1;
  const code=pad(seq,8);
  if(!used.has(code)){d.pickupCodeSeq=seq;return code;}
 }
 throw Error('核销码流水号已用尽');
}
export function migratePickupCodes(d){
 if(d.pickupCodeVersion===1)return;
 const active=new Set();
 const orders=[...d.orders].sort((a,b)=>(a.created||0)-(b.created||0));
 for(const o of orders){
  const settled=pickupCodeSettled(o);
  let code=String(o.code||'');
  if(!/^\d{8}$/.test(code)||(!settled&&active.has(code)))code=nextPickupCode(d,o.id);
  o.code=code;
  if(!settled)active.add(code);
 }
 d.pickupCodeSeq=Math.max(Number(d.pickupCodeSeq)||0,...orders.map(pickupCodeNumber));
 d.pickupCodeVersion=1;
}
export function migrateIdentifiers(d){
 migratePickupCodes(d);
 if(d.identifierVersion===2)return;
 const map=new Map(),keys=new Map(),used=new Set();
 for(const o of d.orders){if(o.attempt)used.add(o.attempt);if(o.refundNo)used.add(o.refundNo);}
 const uniqueBusiness=(prefix,at)=>{let id;do{id=businessId(prefix,at,[...used])}while(used.has(id));used.add(id);return id};
 const counters=new Map();
 const sorted=[...d.orders].sort((a,b)=>a.created-b.created);
 for(const o of sorted){
  const old=o.id,date=dateKey(o.created),seq=(counters.get(date)||0)+1;counters.set(date,seq);
  const newId=`DD${date}${pad(seq,6)}`;
  if(old!==newId){o.legacyId=o.legacyId||old;o.id=newId;}
  if(o.paidAt&&!o.attempt)o.attempt=uniqueBusiness('ZF',o.paidAt);
  if((o.refundedAt||o.refundNo)&&!o.refundNo)o.refundNo=uniqueBusiness('TK',o.refundedAt||o.created);
  map.set(old,newId);keys.set('PAY-'+old,o.attempt);keys.set('REF-'+old,o.refundNo);
 }
 for(const bill of d.bills||[]){for(const row of [...(bill.rows||[]),...(bill.missing||[])]){if(map.has(row.id))row.id=map.get(row.id);if(keys.get(row.key))row.key=keys.get(row.key);}bill.fingerprint=null;}
 if(d.productCodeVersion!==2){d.products.forEach((p,index)=>{const code='SP'+pad(index+1,7);if(p.code!==code){p.legacyCode=p.legacyCode||p.code;p.code=code;}});d.productCodeVersion=2;}
 d.identifierVersion=2;d.identifiersReady=true;
}
