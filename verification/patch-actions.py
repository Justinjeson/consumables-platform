from pathlib import Path
p=Path('app.js');s=p.read_text()
def dec(t):return t.replace('§',chr(96)).replace('€{',chr(36)+'{')
def line(prefix,new):
 global s
 rows=s.splitlines();ids=[i for i,x in enumerate(rows) if x.startswith(prefix)];assert len(ids)==1,(prefix,ids);rows[ids[0]]=dec(new);s='\n'.join(rows)+'\n'
def rep(a,b):
 global s
 a=dec(a);assert a in s,a[:90];s=s.replace(a,dec(b))
rep("function act(a,x={}){try{\n ui.error='';","function act(a,x={}){try{\n syncLatest();ui.error='';")
rep("'admin-refund','abnormal-refund'","'admin-refund','abnormal-refund','admin-pay-query','admin-query-result','admin-close','admin-close-confirm'")
line(" if(a==='verify')",''' if(a==='verify'){const o=visibleOrders().find(o=>o.id===x.id);if(!o)failUI('无此订单权限');ui.oid=o.id;ui.scanValue=o.code;ui.point=o.point;ui.scanReady=D.status(o)==='待取货';ui.scanFeedback='已定位订单，请核对商品规格和数量';ui.modal='scan';render();return;}''')
line(" if(a==='scan')",''' if(a==='scan'){if(account().role==='staff')ui.point=account().points[0];ui.scanValue='';ui.scanReady=false;ui.scanFeedback='';ui.oid=null;ui.modal='scan';render();requestAnimationFrame(()=>document.querySelector('[name="scanCode"]')?.focus());return;}''')
line(" if(a==='lookup-code')",''' if(a==='lookup-code'){ui.scanValue=value('scanCode');ui.point=value('scanPoint');ui.scanReady=false;ui.oid=null;ui.scanFeedback='';const o=D.lookupPickup(d,ui.scanValue,ui.point);ui.oid=o.id;ui.scanReady=D.status(o)==='待取货';ui.scanFeedback=ui.scanReady?'识别成功，请核对商品和数量':'已识别凭证，当前订单不可核销';if(!ui.scanReady)ui.error=o.base==='已完成'?'此单已于 '+time(o.pickedAt)+' 核销，请勿重复交货':'订单当前为'+D.status(o)+'，不能核销';render();return;}''')
line(" if(a==='confirm-pickup')",''' if(a==='confirm-pickup'){const o=D.lookupPickup(d,value('scanCode'),value('scanPoint'));if(o.id!==ui.oid)failUI('凭证已变更，请重新查询');if(commit(()=>D.pickup(d,o.id,o.point),'核销成功')){ui.scanReady=false;ui.modal='pickup-done';render();}return;}''')
line(" if(a==='review-approve')",''' if(a==='review-approve'){if(commit(()=>D.review(d,ui.oid,true,''),'已同意退款，等待微信支付处理')){scheduleRefund(currentOrder());ui.modal='refund-result';render();}return;}''')
line(" if(a==='admin-refund')",''' if(a==='admin-refund'){ui.oid=x.id||ui.oid;ui.forcedRefund=true;ui.modal='refund';render();return;}''')
line(" if(a==='submit-refund')",''' if(a==='submit-refund'){const reason=value('refundReason'),forced=ui.view==='admin'&&ui.forcedRefund;if(commit(()=>D.refund(d,ui.oid,reason,forced),'整单退款申请已提交，取货已暂停')&&forced){scheduleRefund(currentOrder());ui.modal='refund-result';render();}return;}''')
line(" if(a==='abnormal-refund')",''' if(a==='abnormal-refund'){ui.oid=x.id||ui.oid;if(currentOrder().abnormalRefund==='待退回'){if(!commit(()=>D.startAbnormalRefund(d,ui.oid),'已发起原路退回'))return;scheduleRefund(currentOrder(),true);}ui.modal='abnormal-result';render();return;}
 if(a==='admin-pay-query'){ui.oid=x.id||ui.oid;ui.modal='admin-pay-query';render();return;}
 if(a==='admin-close'){ui.oid=x.id||ui.oid;confirmAction('关闭未付款订单','先确认原支付结果。结果未知时保留占用，确认未付款才关闭。','admin-close-confirm');return;}
 if(a==='admin-close-confirm'){if(commit(()=>D.requestClose(d,ui.oid),'关单请求已处理')){ui.modal=currentOrder().closing?'admin-pay-query':'admin-order';render();}return;}
 if(a==='admin-query-result'){if(commit(()=>D.resolvePayment(d,ui.oid,ui.queryResult||'success'),'支付结果已更新')){ui.modal='admin-order';render();}return;}
 if(a==='review-reject'){const reason=value('reviewReason');if(commit(()=>D.review(d,ui.oid,false,reason),'退款申请已驳回')){ui.modal='admin-order';render();}return;}
 if(a==='confirm-receipt'){ui.oid=x.id||ui.oid;const o=currentOrder();if(!d.user||o?.user!=='demo-user'||D.status(o)!=='待取货')failUI('当前订单不能确认取货');confirmAction('确认已取到全部商品','请在收到本单全部商品并核对无误后确认。确认后订单完成，不可再申请整单退款。','confirm-receipt-submit');return;}
 if(a==='confirm-receipt-submit'){commit(()=>D.confirmReceipt(d,ui.oid),'已确认取货，订单已完成');return;}
 if(a==='seed-states'){const result=addStateExamples(d);save();ui.modal=null;toast('已补充 '+result.added+' 笔状态订单'+(result.skipped.length?'；库存不足部分未补充':''));return;}''')
rep("if(!currentOrder())failUI('订单不存在');ui.modal=a;", "ui.oid=x.id||ui.oid;if(!currentOrder())failUI('订单不存在');if(a==='refund-result'&&currentOrder().refund==='退款中'&&!currentOrder().refundDueAt)scheduleRefund(currentOrder());ui.modal=a;")
rep("if(a==='apply-scenarios'){ui.payScenario=value('scenarioPay');ui.queryResult=value('scenarioQuery');ui.refundResult=value('scenarioRefund');", "if(a==='apply-scenarios'){ui.payScenario=value('scenarioPay');ui.queryResult=value('scenarioQuery');ui.refundResult=value('scenarioRefund');for(const o of d.orders){if(['退款中','退款异常'].includes(o.refund))scheduleRefund(o);if(o.abnormal&&o.abnormalRefund!=='待退回'&&o.abnormalRefund!=='已退回')scheduleRefund(o,true);}")
rep("€{btn('创建待支付订单','seed-unpaid')}","€{btn('补齐订单状态','seed-states')}€{btn('创建待支付订单','seed-unpaid')}")
rep("btn('申请整单退款','refund','','secondary')", "btn('申请整单退款','refund','','secondary')+(valid?btn('确认取货','confirm-receipt','','primary'):'')")
rep("€{btn(D.status(o)==='待取货'?'取货凭证':'查看详情','order',§data-id=\"€{o.id}\"§)}", "€{btn(D.status(o)==='待取货'?'取货凭证':'查看详情','order',§data-id=\"€{o.id}\"§)}€{D.status(o)==='待取货'?btn('确认取货','confirm-receipt',§data-id=\"€{o.id}\"§,'primary'):''}")
rep("§haocai-demo:€{code.dataset.code}§", "§haocai-pickup:€{code.dataset.code}§")
rep(" bindGallery({paused:!!ui.modal});", " bindGallery({paused:!!ui.modal});\n const scanForm=document.querySelector('[data-scan-form]');if(scanForm)scanForm.onsubmit=ev=>{ev.preventDefault();act('lookup-code');};")
rep("if(el)el.oninput=()=>{ui.scanReady=false;", "if(el)el.oninput=()=>{ui.scanValue=value('scanCode');ui.scanReady=false;ui.oid=null;document.querySelector('.pickup-review')?.remove();")
line('function save(){',"function save(){const previous=localStorage.getItem(STORE),role=previous?JSON.parse(previous).role:d.role;const serialized=JSON.stringify({...d,role});if(serialized!==previous)localStorage.setItem(STORE,serialized);}")
rep("session:sessionStorage.getItem('haocai-admin-session')===d.role", "session:!!sessionStorage.getItem('haocai-admin-session')")
rep("function account(){return d.accounts.find(a=>a.id===d.role);}","function account(){return d.accounts.find(a=>a.id===(sessionStorage.getItem('haocai-admin-session')||d.role));}")
s+='''\nwindow.addEventListener('storage',event=>{if(event.key===STORE){syncLatest();render();}});
setInterval(()=>{if(navigator.locks)navigator.locks.request('haocai-background',{ifAvailable:true},lock=>{if(lock)automaticResults();});else automaticResults();},650);
'''
p.write_text(s)
