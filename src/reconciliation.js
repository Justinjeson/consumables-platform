import {uuid} from './identifiers.js';
import {validateDates,inDateRange} from './lists.js';
export function parseCSV(text){
 const rows=[];let row=[],cell='',quoted=false;
 text=text.replace(/^\ufeff/,'');
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else if(!quoted&&cell)throw Error('CSV 引号格式不正确');else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell.trim());cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=c;}
 if(quoted)throw Error('CSV 引号未闭合');row.push(cell.trim());if(row.some(Boolean))rows.push(row);
 const headers=rows.shift()||[],expected=['交易号','类型','订单号','金额分','交易时间','微信支付交易号'];
 if(headers.length!==6||headers.some((h,i)=>h!==expected[i]))throw Error('账单列不正确，请下载六列模板，保留表头');
 return rows.map((r,i)=>{if(r.length!==6)throw Error('第 '+(i+2)+' 行列数不正确');if(!/^\d+$/.test(r[3]))throw Error('第 '+(i+2)+' 行金额必须是整数分');const at=Date.parse(r[4]);if(!Number.isFinite(at))throw Error('第 '+(i+2)+' 行交易时间无效');return {key:r[0],type:r[1],id:r[2],amount:Number(r[3]),at,channelNo:r[5]};});
}
export function compareBills(local,channel,{from,to}={}){
 const err=validateDates(from,to);if(err)throw Error(err);if(!from||!to)throw Error('请选择账单覆盖的开始和结束日期');
 const seen=new Set();for(const r of channel){if(!r.key?.trim()||!r.id?.trim())throw Error('商户交易号和订单号不能为空');if(seen.has(r.key))throw Error('账单包含重复商户交易号');seen.add(r.key);if(!['收款','退款'].includes(r.type)||!Number.isSafeInteger(r.amount)||r.amount<0)throw Error('账单类型或金额不正确');if(!Number.isFinite(r.at)||!inDateRange(r.at,{from,to}))throw Error('账单交易日期不在所选覆盖范围内');}
 const system=local.filter(r=>inDateRange(r.at,{from,to}));const all=[...new Set([...system.map(r=>r.key),...channel.map(r=>r.key)])];
 const rows=all.map(key=>{const s=system.find(r=>r.key===key),w=channel.find(r=>r.key===key),differences=[];if(!s)differences.push('仅微信有');else if(!w)differences.push('仅系统有');else{if(s.amount!==w.amount)differences.push('金额差异');if(s.type!==w.type)differences.push('类型差异');if(s.id!==w.id)differences.push('订单号差异');}return {key,system:s?structuredClone(s):null,channel:w?structuredClone(w):null,differences,result:differences.length?differences.join('、'):'一致',delta:s&&w?s.amount-w.amount:null,at:s?.at||w?.at};});
 return {id:uuid(),rows,from,to,at:Date.now(),status:rows.some(r=>r.differences.length)?'存在差异':'所选范围一致',count:channel.length,systemCount:system.length};
}
