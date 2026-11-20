from pathlib import Path
p=Path('app.js');s=p.read_text()
def dec(t):return t.replace('§',chr(96)).replace('€{',chr(36)+'{')
def line(prefix,new):
 global s
 rows=s.splitlines();ids=[i for i,x in enumerate(rows) if x.startswith(prefix)];assert len(ids)==1,(prefix,ids);rows[ids[0]]=dec(new);s='\n'.join(rows)+'\n'
def rep(a,b):
 global s
 a=dec(a);assert a in s,a[:90];s=s.replace(a,dec(b))
rep('function dialog(phone=false){',Path('verification/stock-fragments.txt').read_text()+"function dialog(phone=false){\n if(ui.modal==='shortage-next')return shortageDialog();")
line(" if(ui.modal==='stock')"," if(ui.modal==='stock')return stockDialog();")
line(" if(a==='save-stock')",''' if(a==='save-stock'){const id=value('stockProduct'),raw=value('stockQty'),qty=Number(raw),reason=value('stockReason');if(id!==ui.product)failUI('商品已变化，请重新打开');if(raw==='')failUI('请输入实际数量');if(ui.demo==='short'){if(!Number.isInteger(qty)||qty<0||qty>=D.stock(d,ui.point,id).physical)failUI('实盘数量须为小于账面库存的非负整数');if(!reason.trim())failUI('请填写盘亏原因');ui.stockPending={id,qty,reason,version:ui.stockVersion};confirmAction('确认登记库存盘亏','当前点 '+shortageOrders().length+' 笔未完成订单将暂停取货；该商品在所有点暂停新销售。之后需处理订单、复盘并重新上架。','save-shortage-confirm');return;}const mode=ui.demo;if(commit(()=>D.changeStock(d,ui.point,id,mode,qty,reason,ui.stockVersion),'库存已更新')&&mode==='correct'){toast('库存已校正；需要销售时请到商品管理上架');}return;}
 if(a==='save-shortage-confirm'){const p=ui.stockPending;if(commit(()=>D.changeStock(d,ui.point,p.id,'short',p.qty,p.reason,p.version),'盘亏已登记，相关订单已暂停取货')){ui.modal='shortage-next';render();}return;}
 if(a==='stock-followup'){ui.product=x.id;ui.modal='shortage-next';render();return;}
 if(a==='affected-orders'){ui.affectedProduct=ui.product;ui.affectedPoint=ui.point;go('B04');return;}
 if(a==='clear-affected'){ui.affectedProduct=null;ui.affectedPoint=null;render();return;}
 if(a==='return-shortage'){ui.product=ui.affectedProduct;ui.point=ui.affectedPoint;ui.affectedProduct=null;go('B03');ui.modal='shortage-next';render();return;}''')
rep("'admin-close','admin-close-confirm'", "'admin-close','admin-close-confirm','save-shortage-confirm'")
rep('data-action="shortage">登记短缺','data-action="shortage">库存盘点异常')
rep('库存口径：可售 = 实物 − 占用。校正受版本号保护；短缺会统一下架商品，并冻结该点受影响未完成订单。','账面库存是系统记录，订单占用是尚未交付的数量。现场数量偏少时登记盘亏；异常处理完成后复盘校正并重新上架。')
rep('<th>实物</th><th>占用</th><th>可售</th>', '<th>账面库存</th><th>订单占用</th><th>可销售量</th>')
rep('€{s.physical-s.reserved}</b>', '€{s.short?0:s.physical-s.reserved}</b>')
rep("€{s.short?badge('短缺冻结'):badge('正常')}","€{s.short?badge('盘亏待处理'):badge('正常')}")
rep('<button class="table-action" data-action="stock-correct" data-id="€{p.id}">校正</button>','<button class="table-action" data-action="€{s.short?\'stock-followup\':\'stock-correct\'}" data-id="€{p.id}">€{s.short?\'处理异常\':\'盘点校正\'}</button>')
rep(" bindGallery({paused:!!ui.modal});", " bindGallery({paused:!!ui.modal});\n if(ui.modal==='stock'){shortagePreview();document.querySelector('[name=stockQty]')?.addEventListener('input',shortagePreview);}")
# Preserve chosen SKU for the next step after follow-up.
rep("ui.product=x.id||d.products[0].id;", "ui.product=x.id||ui.product||d.products[0].id;")
p.write_text(s)
