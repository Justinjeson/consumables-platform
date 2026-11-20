import test from 'node:test';
import assert from 'node:assert/strict';
import {uuid} from '../src/identifiers.js';
import {fresh} from '../src/domain.js';
import {addStateExamples} from '../src/order-states.js';

test('公网 HTTP 缺少 randomUUID 时仍可初始化订单与日志',()=>{
 const descriptor=Object.getOwnPropertyDescriptor(globalThis.crypto,'randomUUID');
 Object.defineProperty(globalThis.crypto,'randomUUID',{value:undefined,configurable:true});
 try{
  const ids=Array.from({length:500},()=>uuid());
  assert.equal(new Set(ids).size,500);
  for(const id of ids)assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const d=fresh();
  assert.ok(d.orders.length>0);
  assert.ok(d.auditLogs.length>0);
  assert.ok(addStateExamples(d).added>0);
 }finally{
  if(descriptor)Object.defineProperty(globalThis.crypto,'randomUUID',descriptor);
  else delete globalThis.crypto.randomUUID;
 }
});
