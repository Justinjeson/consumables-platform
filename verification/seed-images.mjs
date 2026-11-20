import {writeFileSync} from 'node:fs';
import {fresh} from '../src/domain.js';
import {art,esc} from '../src/ui.js';
for(const p of fresh().products){const shape=art(p).replace(/<svg[^>]*>/,'').replace('</svg>','');const labels=['外观展示','规格尺寸','细节近看','组合展示','商品信息'];for(let n=0;n<5;n++){
 const obj=(x,y,scale)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+shape+'</g>';
 let content=n===0?obj(86,88,3.15):n===1?obj(155,150,2.5)+'<path d="M175 655H625M175 640v30M625 640v30" stroke="#8198a9" stroke-width="3"/><text x="400" y="710" text-anchor="middle" font-size="24" fill="#536d80">'+esc(p.spec)+'</text>':n===2?obj(-80,-100,5):n===3?obj(78,110,2.3)+obj(345,265,2.1):obj(210,90,1.9)+'<rect x="100" y="490" width="600" height="180" rx="24" fill="white"/><text x="135" y="540" font-size="23" fill="#78909f">规格</text><text x="135" y="582" font-size="28" fill="#254555">'+esc(p.spec)+'</text><text x="135" y="630" font-size="23" fill="#78909f">销售单位：'+esc(p.unit)+'</text>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><linearGradient id="bg" x2="0.9" y2="1"><stop stop-color="#f7fafc"/><stop offset="1" stop-color="#e4ecf0"/></linearGradient></defs><rect width="800" height="800" fill="url(#bg)"/><circle cx="680" cy="100" r="210" fill="#fff" opacity=".6"/><g font-family="PingFang SC,Microsoft YaHei,sans-serif"><text x="42" y="61" font-size="22" fill="#8396a3">'+labels[n]+'</text><text x="42" y="108" font-size="31" fill="#274453" font-weight="600">'+esc(p.name)+'</text>'+content+'</g></svg>';
 writeFileSync('public/media/'+p.id+'-'+(n+1)+'.svg',svg);
}}
