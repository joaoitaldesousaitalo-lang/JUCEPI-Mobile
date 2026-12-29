import {collections,flip} from './favorites.js'
import {track} from './history.js'
import {icon} from './navigation.js'
import {labels,months,fmt,norm,change,ordered,top,btn,select,createModel} from './base-indicadores.js'
import {specs,compareSpec,graph,chartBox,snapshot} from './graficos.js'
import {mapPanel,startMap} from './mapa-piaui.js'
import {star,favorite,list,listHead} from './rankings.js'
import {comparison,comparator} from './comparador.js'

const $=s=>document.querySelector(s)
let library
function loadCharts(){
 if(window.Chart)return Promise.resolve()
 if(!library)library=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=new URL('../vendor/chart.umd.js',import.meta.url)
  script.onload=()=>window.Chart?resolve():reject()
  script.onerror=reject
  document.head.append(script)
 }).catch(error=>{library=null;throw error})
 return library
}
const demo='Dados demonstrativos para apresentação.'
const tabs=['Visão Geral','Municípios','Mapa','Rankings','Comparar']
const links=["https://joaoitaldesousaitalo-lang.github.io/Ranking_Municipal-JUCEPI/index.html","https://joaoitaldesousaitalo-lang.github.io/Ranking_Municipal-JUCEPI/agilidade.html","https://painelempresarial.jucepi.pi.gov.br/"]
const panels=['Ranking Municipal','Ranking de Agilidade','Painel Empresarial']
const descriptions=['Consulte o desempenho dos municípios piauienses.','Consulte informações sobre a agilidade dos municípios.','Acesse o painel empresarial da JUCEPI.']
const help=['Aberturas no período selecionado.','Encerramentos no período selecionado.','Aberturas menos encerramentos.','Municípios do recorte territorial. Porte e setor não alteram o número de municípios.','Total de horas dos processos válidos dividido pela quantidade desses processos.','Diferença entre aberturas atuais e anteriores, dividida pelas anteriores, em percentual.']
const keys=Object.keys(labels)
const download=(url,name)=>{
 const a=document.createElement('a')
 a.href=url;a.download=name;a.click()
}
const other=()=>'<section class="other-panels"><h2>Outros painéis e rankings</h2><div>'+panels.map((t,i)=>btn('external:'+i,'<span><strong>'+t+'</strong><small>'+(i<2?'Projeto demonstrativo externo':'Canal da JUCEPI')+'</small>'+descriptions[i]+'</span>'+icon('external'))).join('')+'</div></section>'
function kpis(r,month){
 return '<div class="kpis">'+keys.map((k,i)=>{
  const diff=change(r[k],r.prev?.[k])
  const trend=diff===null?'':diff>0?'↑ ':diff<0?'↓ ':'→ '
  const series=r.months.map(t=>t[k])
  const peak=Math.max(1,...series.map(Math.abs))
  const spark=i<3&&!month?'<svg class="spark" viewBox="0 0 110 38" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="3" points="'+series.map((n,j)=>[j*10,19-n*16/peak].join(',')).join(' ')+'"/></svg>':''
  return `<article class="pi-box"><div>${icon(['loja','down','chart','home','calendar','update'][i])}<span>${labels[k]}</span>${btn('saveMetric:'+k,icon('star'),'aria-label="Favoritar '+labels[k]+'" aria-pressed="'+collections.i.has(k)+'"')}${btn('info:'+i,icon('info'),'aria-label="Sobre '+labels[k]+'"')}</div>
  <strong data-num="${r[k]??''}" data-unit="${k}">${fmt(r[k],k)}</strong>${spark}
  <small class="${diff===null||diff===0?'':(diff>0)!==['closed','hours'].includes(k)?'gain':'loss'}">${trend}${fmt(diff,'growth')}</small></article>`
 }).join('')+'</div>'
}
function highlights(m,f){
 const r=m.total
 const lead=k=>{const a=ordered(m.rows,k)[0];return a.name+' ('+fmt(a[k])+')'}
 return '<section class="pi-box insights"><h3>Destaques do período</h3><ul><li>Mais aberturas: '+lead('open')+'</li><li>Maior saldo: '+lead('balance')+'</li><li>Setor com mais aberturas: '+r.sector+(r.open?' ('+fmt(Math.max(...r.sectors)*100/r.open,'growth')+')':'')+'</li><li>Mês com mais aberturas: '+(r.open?months[top(r.months.map(t=>t.open))]:'Sem aberturas')+'</li><li>Variação das aberturas: '+fmt(r.growth,'growth')+'</li></ul><small>'+demo+'</small></section>'
}
export function createDashboard(d,cities,ranks,app){
 cities.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
 const model=createModel(d,cities)
 const defaults={year:d.years.at(-1),month:0,city:'',sector:'',size:''}
 const initial=model(defaults)
 const city=id=>cities.find(r=>r.id===id)
 const state={rank:'open',indicator:'open',sort:'name',direction:'best',limit:20,ids:ordered(initial.all,'open').slice(0,2).map(r=>r.id),place:'',query:''}
 const dialog=$('dialog')
 let f={...defaults},tab=0,id=null,m,charts=[],definitions=[],selected=[],expanded,frame
 const title=()=>[f.month?months[f.month-1]+' de '+f.year:f.year,city(id||(tab===4?'':f.city))?.name||(tab===4?'Comparação municipal':'Piauí'),f.size,f.sector].filter(Boolean).join(' · ')
 const fields=()=>({year:['Ano',d.years.map(y=>[y,y])],month:['Mês',[[0,'Ano inteiro'],...months.map((s,i)=>[i+1,s])]],city:['Município',[['','Todos os municípios'],...cities.map(r=>[r.id,r.name])]],size:['Porte empresarial',[['','Todos os portes'],...d.sizes.map(s=>[s,s])]],sector:['Setor econômico',[['','Todos os setores'],...d.sectors.map(s=>[s,s])]]})
 function filters(values){
  app.modal('Filtrar indicadores','<div class="pi-fields">'+Object.entries(fields()).filter(([k])=>k!=='city'||(!id&&tab!==4)).map(([k,[label,valuesList]])=>select(k,label,valuesList,values[k])).join('')+'</div>'+btn('apply','Aplicar filtros','class="btn"')+btn('clear','Limpar filtros'))
  dialog.classList.add('pi-drawer')
  dialog.lastElementChild.textContent='Cancelar'
 }
 function dispose(){
  charts.forEach(c=>c.destroy())
  charts=[]
  clearTimeout(frame)
 }
 dialog.addEventListener('close',()=>{
  if(dialog.open)return
  dialog.classList.remove('pi-drawer','big-graph')
  expanded?.destroy();expanded=null
 })
 function rowsForExport(){
  if(tab===4&&!id)return selected
  if(tab===3&&!id){
   const rows=ordered(m.rows,state.rank,state.rank==='hours').filter(r=>norm(r.name+' '+r.id).includes(norm(state.query)))
   return state.direction==='reverse'?rows.reverse():rows
  }
  return m.rows
 }
 function summary(){
  const line=r=>[r.name||'Total',...keys.filter(k=>k!=='cities').map(k=>labels[k]+': '+fmt(r[k],k)),r.sector].join(' · ')
  return ['JUCEPI Mobile — Piauí em Números',demo,title(),...(tab===4&&!id?selected:[m.total]).map(line),'Fonte empresarial: '+d.origem+' · Território: IBGE 2025'].join('\n')
 }
 function csv(){
  const data=[['JUCEPI Mobile',demo,title(),d.origem,'IBGE 2025'],['Código IBGE','Município','Aberturas','Encerramentos','Saldo','Crescimento (%)','Tempo médio (h)','Setor predominante','Processos válidos'],
   ...rowsForExport().map(r=>[r.id,r.name,r.open,r.closed,r.balance,...[r.growth,r.hours].map(n=>n===null?'Sem base de comparação':n.toFixed(2).replace('.',',')),r.sector,r.valid])]
  const text=data.map(line=>line.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')
  const url=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'}))
  download(url,'jucepi-demonstrativo.csv')
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 async function report(){
  const paper=document.createElement('div')
  paper.id='pi-report'
  const figs=definitions.length?definitions:specs(m,d,f).slice(0,2)
  paper.innerHTML='<h1>JUCEPI Mobile · Piauí em Números</h1><h2>'+title()+'</h2><p>'+demo+' '+new Date().toLocaleString('pt-BR')+'</p><p>Fonte empresarial: '+d.origem+' · Território: IBGE 2025</p>'+
  (tab===4&&!id?comparison(selected):'<p>'+keys.map(k=>labels[k]+': '+fmt(m.total[k],k)).join(' · ')+'</p>')+
  figs.map(s=>'<img alt="'+s[0]+'" src="'+snapshot(s,title())+'">').join('')+
  '<table><thead><tr><th colspan="6">'+demo+' '+title()+'</th></tr><tr><th>Município</th><th>Abertas</th><th>Encerradas</th><th>Saldo</th><th>Crescimento</th><th>Tempo</th></tr></thead><tbody>'+
  rowsForExport().map(r=>'<tr><td>'+r.name+'</td>'+['open','closed','balance','growth','hours'].map(k=>'<td>'+fmt(r[k],k)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
  document.body.append(paper)
  try{
   await Promise.all([...paper.querySelectorAll('img')].map(img=>img.decode()))
   window.print()
  }catch{app.notify('Não foi possível preparar a impressão.')}
  finally{paper.remove()}
 }
 function town(){
  const r=m.total,info=city(id)
  const pos=ordered(m.all,state.rank,state.rank==='hours').findIndex(a=>a.id===id)+1
  return '<section class="pi-box"><div class="headline"><h2>'+info.name+'</h2>'+star(info)+'</div><p>Código IBGE '+id+' · '+(pos?pos+'º lugar':'Sem classificação')+' · '+ranks.find(x=>x.key===state.rank).title+'</p>'+btn('compare:'+id,'Comparar município')+'</section>'+kpis(r,f.month)+
   '<details class="pi-box"><summary>Comparar com o período anterior</summary><div class="scroll-table"><table><thead><tr><th>Indicador</th><th>Atual</th><th>Anterior</th></tr></thead><tbody>'+
   keys.filter(k=>k!=='cities').map(k=>'<tr><th>'+labels[k]+'</th><td>'+fmt(r[k],k)+'</td><td>'+fmt(r.prev?.[k],k)+'</td></tr>').join('')+'</tbody></table></div></details>'
 }
 function fillList(){
  $('#municipal').innerHTML=list(m.rows,tab===3,state,state.query)
 }
 function view(){
  dispose()
  const filter={...f,city:id||(tab===4?'':f.city)}
  m=model(filter)
  selected=state.ids.map(code=>m.all.find(r=>r.id===code)).filter(Boolean)
  const compare=tab===4&&!id
  definitions=id?specs(m,d,f).filter((_,i)=>i===0||i===2):tab===0?specs(m,d,f):compare&&selected.length>=2?[compareSpec(selected)]:[]
  const content=id?town():[
   ()=>kpis(m.total,f.month)+highlights(m,f),
   ()=>listHead(false,state,ranks),
   ()=>mapPanel(state),
   ()=>listHead(true,state,ranks),
   ()=>comparator(m.all,state.ids,selected)
  ][tab]()
  const chips=Object.keys(filter).filter(k=>filter[k]!==defaults[k]&&!(id&&k==='city')).map(k=>btn('drop:'+k,(k==='month'?months[f.month-1]:k==='city'?city(f.city).name:f[k])+' ×')).join('')
  return `<div id="pi">
   <div class="pi-bar"><div><strong>${title()}</strong><p>${demo}</p><small>Fonte empresarial · ${d.origem} | Território · IBGE 2025</small></div>
   <div class="pi-actions">${btn('filters',icon('edit')+'Filtros','class="btn"')}${btn('share',icon('share')+'Compartilhar')}${btn('export',icon('down')+'Exportar')}</div></div>
   ${chips?'<div class="pills">'+chips+'</div>':''}
   ${id?'':'<div class="pills pi-tabs">'+tabs.map((t,i)=>btn('tab:'+i,t,'aria-pressed="'+(tab===i)+'"')).join('')+'</div>'}
   <p class="note">Variações em relação ao ${f.month?'mês':'ano'} anterior. ${!id&&tab===0?'O gráfico anual mantém os outros filtros e exibe todos os anos.':''}</p>
   ${content}
   <div class="pi-graphs">${definitions.map(chartBox).join('')}</div>
   ${!id&&[0,3].includes(tab)?other():''}</div>`
 }
 function mount(){
  const root=$('#pi')
  if(!root)return
  if($('#municipal')){
   $('#cityQuery').value=state.query
   $('#cityQuery').oninput=e=>{state.query=e.target.value;state.limit=20;fillList()}
   fillList()
  }
  if($('#territory'))startMap(m,state)
  if(definitions.length)loadCharts().then(()=>{
   if(root.isConnected)root.querySelectorAll('.plot canvas').forEach((canvas,i)=>charts.push(graph(canvas,definitions[i])))
  }).catch(()=>{if(root.isConnected)app.notify('Gráficos indisponíveis. Consulte as tabelas acessíveis.')})
  const nodes=root.querySelectorAll('[data-num]')
  if(!document.body.classList.contains('reduce')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const start=performance.now()
   function tick(){
    const now=performance.now()
    const t=Math.min(1,Math.max(0,(now-start)/480))
    nodes.forEach(el=>{
     const {num,unit}=el.dataset
     if(num!=='')el.textContent=fmt(['growth','hours'].includes(unit)?num*t:Math.round(num*t),unit)
    })
    if(t<1)frame=setTimeout(tick,32)
   }
   frame=setTimeout(tick,32)
  }
  root.onchange=e=>{
   const key=e.target.dataset.field
   if(!key)return
   if(key.startsWith('pick')){
    state.ids[+key.slice(4)]=e.target.value
    state.ids=state.ids.filter(Boolean)
   }else state[key]=e.target.value
   refresh()
   root.ownerDocument.querySelector('[data-field="'+key+'"]')?.focus({preventScroll:true})
  }
  const active=$('.pi-tabs [aria-pressed=true]')
  if(active)active.parentElement.scrollLeft=Math.max(0,active.offsetLeft-active.parentElement.offsetLeft-45)
 }
 function refresh(){
  $('main').innerHTML=view()
  mount()
 }
 function compare(value){
  state.ids=[value,...state.ids.filter(x=>x!==value)].slice(0,4)
  app.go(null,4)
 }
 async function handle(b){
  const [key,value,year]=b.dataset.pi.split(':')
  const i=Number(value)
  if(b.closest('#chat')){
   if(key==='external')return app.external(links[i])
   if(d.years.includes(+year))f.year=+year
   if(key==='tab'){f.city='';state.rank='open'}
   return app.go(key==='town'?value:null,key==='tab'?i:1,true)
  }
  if(['print','zoomchart','png'].includes(key)&&!window.Chart){
   try{await loadCharts()}catch{return app.notify('Não foi possível carregar os gráficos.')}
   if(!b.isConnected)return
  }
  if(key==='tab'&&tab!==i)return app.go(null,i)
  if(key==='tab')return
  if(key==='town')return app.go(value,tab)
  if(key==='compare')return compare(value)
  if(key==='saveMetric'){
   const on=flip('i',value)
   b.setAttribute('aria-pressed',on)
   app.notify(on?'Indicador adicionado aos favoritos.':'Indicador removido.',on?null:()=>{if(!collections.i.has(value))flip('i',value);app.refresh()})
   return
  }
  if(key==='info')track('i-'+keys[i])
  if(key==='filters')return filters(f)
  if(key==='clear')return filters(defaults)
  if(key==='apply'){
   dialog.querySelectorAll('[data-field]').forEach(el=>{const k=el.dataset.field;f[k]=typeof defaults[k]==='number'?Number(el.value):el.value})
   dialog.close()
  }else if(key==='drop')f[value]=defaults[value]
  else if(key==='remove')state.ids.splice(i,1)
  else if(key==='resetCompare')state.ids=[]
  else if(key==='more'){state.limit+=20;return fillList()}
  else if(key==='star'){
   const on=favorite(value)
   app.notify(on?'Município adicionado aos favoritos.':'Município removido dos favoritos.',on?null:()=>{if(!collections.m.has(value))favorite(value);app.refresh()})
   if($('#municipal'))return fillList()
  }
  else if(key==='info')return app.modal(labels[keys[i]],'<p>'+help[i]+'</p><p>'+demo+'</p>')
  else if(key==='external')return app.external(links[i])
  else if(key==='zoomchart'){
   app.modal(definitions[i][0],'<p>'+demo+' '+title()+'</p><div class="plot"><canvas></canvas></div>'+btn('png:'+i,'Salvar PNG'))
   dialog.classList.add('big-graph')
   expanded=graph(dialog.querySelector('canvas'),definitions[i])
   return
  }else if(key==='png')return download(snapshot(definitions[i],title()),'jucepi-demonstrativo-'+i+'.png')
  else if(['export','share'].includes(key)&&tab===4&&!id&&selected.length<2)return app.notify('Selecione ao menos dois municípios.')
  else if(key==='export')return app.modal('Exportar dados','<p>'+demo+'</p>'+btn('csv','Baixar CSV','class="btn"')+btn('print','Imprimir / Salvar PDF','class="btn"'))
  else if(key==='csv'){dialog.close();return csv()}
  else if(key==='print'){dialog.close();return report()}
  else if(key==='share'){
   const text=summary()
   try{
    if(navigator.share)return await navigator.share({title:'Piauí em Números',text})
    await navigator.clipboard.writeText(text)
    app.notify('Resumo copiado')
   }catch(e){if(e.name!=='AbortError'){app.modal('Copiar resumo','<textarea readonly></textarea>');dialog.querySelector('textarea').value=text;dialog.querySelector('textarea').select()}}
   return
  }else return
  refresh()
 }
 return {compare,dispose,mount,handle,links,initial,defaults,
  render(route){
   if(tab!==route.tab){state.query='';state.limit=20}
   tab=route.tab||0;id=route.id||null
   return view()
  },
  reply(text){
   const q=norm(text)
   const request=q.replace(/\b(em |de )?20\d{2}\b/g,'').replace(/[?.!]+$/,'').trim()
   const cityName=request.replace(/^(quero |gostaria de )?(ver |consultar |mostrar )?(os )?(dados |indicadores )?(de |do |da )?/,'')
   let found=cities.find(r=>norm(r.name)===cityName)
   if(!found&&/quantas empresas|saldo empresarial|indicadores/.test(request)){
    const named=request.match(/\b(?:em|de|para) (.+)$/)?.[1]
    found=cities.find(r=>norm(r.name)===named)
    if(named&&!found&&!['piaui','todo o piaui'].includes(named))return ['Selecione um município para conferir os dados demonstrativos.',btn('tab:1','Consultar municípios')]
   }
   if(!found&&!/painel empresarial|comparar.*municip|mapa|ranking municipal|municipio.*mais empresas|quantos municipios|saldo empresarial|quantas empresas.*(fech|encerr|abert|abrir)|piaui em numeros/.test(q))return null
   const requested=q.match(/\b(20\d{2})\b/)?.[1]
   if(requested&&!d.years.includes(+requested))return ['Não há indicadores para '+requested+' na base demonstrativa.',btn('tab:0','Ver períodos disponíveis')]
   const year=requested?+requested:f.year
   const current=model({...f,year,city:''})
   const a=found?current.all.find(r=>r.id===found.id):current.total
   const reference=[f.month?months[f.month-1]+' de '+year:year,found?.name||'Piauí',f.sector,f.size].filter(Boolean).join(' · ')
   let target='tab:0',answer=''
   if(found){target='town:'+found.id;answer=found.name+' · Aberturas: '+fmt(a.open)+' · Encerramentos: '+fmt(a.closed)+' · Saldo: '+fmt(a.balance)}
   else if(/painel empresarial/.test(q)){target='external:2';answer='Consulte o painel empresarial da JUCEPI no ambiente externo.'}
   else if(/comparar.*municip/.test(q)){target='tab:4';answer='Escolha de dois a quatro municípios para comparar.'}
   else if(/mapa/.test(q)){target='tab:2';answer='Explore a malha dos '+a.cities+' municípios do Piauí.'}
   else if(/ranking municipal|municipio.*mais empresas/.test(q)){target='tab:3';const lead=ordered(current.all,'open')[0];answer='Mais aberturas na simulação: '+lead.name+' · '+fmt(lead.open)+'. O ranking institucional está em Outros painéis.'}
   else if(/quantos municipios/.test(q))answer='Municípios do Piauí: '+fmt(a.cities)+' (IBGE).'
   else if(/saldo empresarial/.test(q))answer='Saldo empresarial: '+fmt(a.balance)
   else if(/quantas empresas.*(fech|encerr)/.test(q))answer='Empresas encerradas: '+fmt(a.closed)
   else if(/quantas empresas.*(abert|abrir)|piaui em numeros/.test(q))answer='Empresas abertas: '+fmt(a.open)
   else return null
   return [answer+'\n'+reference+' · '+d.origem+' · Território IBGE 2025. '+demo,btn(target.replace(/^(tab|town):(.+)$/,'$1:$2:'+year),target==='external:2'?'Acessar painel oficial':'Abrir Piauí em Números')]
  }
 }
}
