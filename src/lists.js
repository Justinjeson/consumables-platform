import {esc as e} from './ui.js';
const states=new Map();
export function queryState(key){if(!states.has(key))states.set(key,{filters:{},page:1,size:10,total:0});return states.get(key);}
export function validateDates(from,to){
 if(!from&&!to)return '';
 if(!from||!to)return '请完整选择开始日期和结束日期';
 const valid=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
 if(!valid(from)||!valid(to))return '请选择有效日期';
 if(from>to)return '开始日期不能晚于结束日期';
 const [year,month,day]=from.split('-').map(Number),maxDay=new Date(Date.UTC(year+1,month,0)).getUTCDate();
 const end=[year+1,String(month).padStart(2,'0'),String(Math.min(day,maxDay)).padStart(2,'0')].join('-');
 return to>end?'日期区间最多跨一年，请缩小范围':'';
}
export function inDateRange(at,filters){if(!filters.from)return true;if(!at)return false;const date=new Date(at).toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});return date>=filters.from&&date<=filters.to;}
export function paginated(key,rows){const state=queryState(key);state.total=rows.length;const pages=Math.max(1,Math.ceil(rows.length/state.size));state.page=Math.max(1,Math.min(state.page,pages));return rows.slice((state.page-1)*state.size,state.page*state.size);}
export function resetPage(key){queryState(key).page=1;}
export function selectedValues(value){return Array.isArray(value)?value.filter(Boolean):String(value||'').split(',').map(item=>item.trim()).filter(Boolean);}
function treeNodesMarkup(nodes,name,selected,level=0){
 return nodes.map(node=>{
  const value=node.value??node.name;
  const children=node.children||[];
  const childrenHtml=children.length?'<div class="query-tree-children">'+treeNodesMarkup(children,name,selected,level+1)+'</div>':'';
  return '<div class="query-tree-node level-'+level+'"><label><input type="checkbox" name="'+e(name)+'" value="'+e(value)+'" '+(selected.includes(value)?'checked':'')+'><span>'+e(node.label??node.name??value)+'</span></label>'+childrenHtml+'</div>';
 }).join('');
}
export function filtersMarkup(key,{keyword=null,textFields=[],fields=[],dateLabel}={}){
 const f=queryState(key).filters,texts=(keyword?[{name:'keyword',label:keyword,placeholder:'请输入'+keyword}]:[]).concat(textFields);
 const fieldHtml=fields.map(field=>{
  if(field.type==='tree'){
   const selected=selectedValues(f[field.name]);
   const summary=selected.length?'已选 '+selected.length+' 项':'全部'+field.label;
   return '<div class="query-field query-tree-field" data-tree-field="'+e(field.name)+'"><span>'+e(field.label)+'</span><details class="query-tree-picker"><summary><b data-tree-summary>'+e(summary)+'</b><i>⌄</i></summary><div class="query-tree-panel"><div class="query-tree-panel-head"><b>'+e(field.label)+'</b><div class="query-tree-actions"><button type="button" data-tree-clear="'+e(field.name)+'">清除</button><button type="button" data-tree-done>完成</button></div></div>'+treeNodesMarkup(field.tree||[],field.name,selected)+'</div></details></div>';
  }
  return '<label class="query-field"><span>'+e(field.label)+'</span><select name="'+field.name+'"><option value="">全部'+e(field.label)+'</option>'+field.options.map(o=>{const [value,label]=Array.isArray(o)?o:[o,o];return '<option value="'+e(value)+'" '+(f[field.name]===value?'selected':'')+'>'+e(label)+'</option>';}).join('')+'</select></label>';
 }).join('');
 return '<form class="list-query" data-query="'+key+'">'+texts.map(field=>'<label class="query-field query-keyword"><span>'+e(field.label)+'</span><input name="'+field.name+'" type="search" value="'+e(f[field.name]||'')+'" placeholder="'+e(field.placeholder||('请输入'+field.label))+'"></label>').join('')+fieldHtml+(dateLabel?'<label class="query-field date-range"><span>'+e(dateLabel)+' · 最多一年</span><div><input type="date" name="from" aria-label="开始日期" value="'+e(f.from||'')+'"><i>至</i><input type="date" name="to" aria-label="结束日期" value="'+e(f.to||'')+'"></div></label>':'')+'<div class="query-buttons"><button type="submit" class="btn btn-primary">查询</button><button type="button" class="btn btn-secondary" data-query-reset="'+key+'">重置</button></div><p class="query-error" role="alert"></p></form>';
}
export function pagerMarkup(key){const s=queryState(key),pages=Math.max(1,Math.ceil(s.total/s.size)),first=s.total?(s.page-1)*s.size+1:0,last=Math.min(s.page*s.size,s.total);return '<nav class="list-pagination" data-pager="'+key+'" aria-label="列表分页"><span>共 '+s.total+' 条 · '+first+'–'+last+' 条</span><label>每页 <select data-page-size="'+key+'" aria-label="每页条数">'+[10,20,50].map(n=>'<option '+(s.size===n?'selected':'')+'>'+n+'</option>').join('')+'</select> 条</label><div><button data-list-page="'+key+'" data-number="1" '+(s.page===1?'disabled':'')+'>首页</button><button data-list-page="'+key+'" data-number="'+(s.page-1)+'" '+(s.page===1?'disabled':'')+'>上一页</button><b>'+s.page+' / '+pages+'</b><button data-list-page="'+key+'" data-number="'+(s.page+1)+'" '+(s.page===pages?'disabled':'')+'>下一页</button><button data-list-page="'+key+'" data-number="'+pages+'" '+(s.page===pages?'disabled':'')+'>末页</button></div></nav>';}
function syncTreeSummary(field){
 const selected=field.querySelectorAll('input[type="checkbox"]:checked').length;
 const summary=field.querySelector('[data-tree-summary]');
 if(summary) summary.textContent=selected?'已选 '+selected+' 项':'全部'+((summary.dataset.label)||'分类');
}
export function bindLists(render){
 document.querySelectorAll('[data-query]').forEach(form=>form.onsubmit=ev=>{
  ev.preventDefault();
  const filters={};
  for(const [key,value] of new FormData(form).entries()){
   const next=typeof value==='string'?value.trim():value;
   if(Object.prototype.hasOwnProperty.call(filters,key)){
    if(!Array.isArray(filters[key])) filters[key]=[filters[key]];
    if(next!=='') filters[key].push(next);
   }else filters[key]=next;
  }
  form.querySelectorAll('[data-tree-field]').forEach(field=>{
   const key=field.dataset.treeField;
   if(!(key in filters)) filters[key]=[];
   else if(!Array.isArray(filters[key])) filters[key]=[filters[key]];
  });
  const error=validateDates(filters.from,filters.to);
  if(error){form.querySelector('.query-error').textContent=error;return;}
  const state=queryState(form.dataset.query);state.filters=filters;state.page=1;render();
 });
 document.querySelectorAll('[data-query-reset]').forEach(b=>b.onclick=()=>{const state=queryState(b.dataset.queryReset);state.filters={};state.page=1;render();});
 document.querySelectorAll('[data-list-page]').forEach(b=>b.onclick=()=>{queryState(b.dataset.listPage).page=Number(b.dataset.number);render();});
 document.querySelectorAll('[data-page-size]').forEach(select=>select.onchange=()=>{const state=queryState(select.dataset.pageSize);state.size=Number(select.value);state.page=1;render();});
 document.querySelectorAll('[data-tree-field]').forEach(field=>{
  const summary=field.querySelector('[data-tree-summary]');
  if(summary) summary.dataset.label=field.querySelector(':scope > span')?.textContent||'分类';
  field.querySelectorAll('input[type="checkbox"]').forEach(input=>input.onchange=()=>syncTreeSummary(field));
  field.querySelector('[data-tree-clear]')?.addEventListener('click',()=>{field.querySelectorAll('input[type="checkbox"]').forEach(input=>{input.checked=false;});syncTreeSummary(field);});
  field.querySelector('[data-tree-done]')?.addEventListener('click',()=>{const picker=field.querySelector('.query-tree-picker');if(picker)picker.open=false;});
  syncTreeSummary(field);
 });
}
