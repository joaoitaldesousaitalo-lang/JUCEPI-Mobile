import {action,arrows,move} from './favorites.js'
import {read,save} from './storage.js'
import {activities} from './history.js'
import {active,notices} from './notifications.js'
import {icon} from './navigation.js'
const sections={hero:'Banners institucionais',services:'Serviços mais acessados',juci:'Assistente virtual Juci',numbers:'Piauí em Números',recent:'Acessados recentemente',news:'Últimas notícias',preferred:'Meus serviços favoritos',towns:'Meus municípios',alerts:'Comunicados'}
const defaults=[...Object.keys(sections).slice(0,6),'alerts']
const quick={
 's-0':['Abrir empresa','loja'],'s-4':['Consultar protocolo','search'],cert:['Certidões','doc'],'s-5':['Tabela de preços','coin'],news:['Notícias','book'],dashboard:['Indicadores','chart'],'s-7':['Atendimento','phone'],towns:['Municípios favoritos','home'],juci:['Assistente Juci','chat']
}
const shortcuts=()=>[...new Set(read('shortcuts',[]))].filter(k=>Object.hasOwn(quick,k)).slice(0,6)
function layout(){
 const prefs=read('layout',{})
 const names=Object.keys(sections)
 const order=[...new Set([...(Array.isArray(prefs.order)?prefs.order:[]),...names])].filter(k=>names.includes(k))
 return {order,show:Array.isArray(prefs.show)?prefs.show:defaults}
}
function controls(short){
 const {order,show}=layout(),chosen=short?shortcuts():show
 const list=short?[...chosen,...Object.keys(quick).filter(k=>!chosen.includes(k))]:order
 return list.map((k,i)=>`<div class="arrange" draggable="${!short||chosen.includes(k)}" data-arrange="${k}">
 ${!short||chosen.includes(k)?'<span class="grip" aria-hidden="true">'+icon('more')+'</span>':''}
 <label><input type="checkbox" data-choice="${k}" ${chosen.includes(k)?'checked':''}>${short?quick[k][0]:sections[k]}</label>
 ${!short||chosen.includes(k)?arrows('move',k,i,short?chosen.length:list.length):''}</div>`).join('')
}
export function editor(short){
 return '<div class="edit-layout"><section class="user-card"><h2>'+(short?'Escolha até seis atalhos':'Seções da página inicial')+'</h2><p>Arraste ou use as setas. As mudanças são salvas neste dispositivo.</p>'+controls(short)+'<div class="user-actions">'+action('confirm:'+(short?'shortcuts':'layout'),'Restaurar padrão')+action('route:0','Ver início','class="btn"')+'</div></section><section class="user-card"><h2>Prévia</h2><div class="preview">'+(short?quickCards():layout().order.filter(k=>layout().show.includes(k)).map(k=>'<p>'+sections[k]+'</p>').join(''))+'</div></section></div>'
}
function quickCards(){
 return '<div class="quick">'+shortcuts().map(k=>action('open:'+(k==='s-7'?'support':k),icon(quick[k][1])+quick[k][0])).join('')+'</div>'
}
export function arrange(short,k,delta,target){
 const data=layout(),list=short?shortcuts():data.order
 move(list,list.indexOf(k),target?list.indexOf(target):list.indexOf(k)+delta)
 save(short?'shortcuts':'layout',short?list:data)
}
export function mountEditor(short,refresh,notify){
 const root=document.querySelector('.edit-layout')
 let source
 root.onchange=e=>{
  const k=e.target.dataset.choice
  if(!k)return
  const data=layout(),chosen=short?shortcuts():data.show
  if(short&&chosen.length===6&&e.target.checked){e.target.checked=false;return notify('Escolha até seis atalhos.')}
  const next=e.target.checked?[...chosen,k]:chosen.filter(v=>v!==k)
  save(short?'shortcuts':'layout',short?next:{...data,show:next})
  refresh()
  document.querySelector('[data-choice="'+k+'"]')?.focus({preventScroll:true})
 }
 // Alça de arraste com Pointer Events para telas sensíveis ao toque.
 root.onpointerdown=e=>{
  if(!e.target.closest('.grip'))return
  const from=e.target.closest('[data-arrange]')
  source=from.dataset.arrange
  root.setPointerCapture(e.pointerId)
  from.classList.add('moving')
  root.onpointermove=evt=>{
   const dest=document.elementFromPoint(evt.clientX,evt.clientY)?.closest('[data-arrange]')
   root.querySelector('.drop')?.classList.remove('drop')
   if(dest?.draggable)dest.classList.add('drop')
   if(evt.clientY<64||evt.clientY>innerHeight-96)scrollBy(0,evt.clientY<64?-18:18)
  }
  root.onpointercancel=root.onpointerup=evt=>{
   const dest=root.querySelector('.drop')
   from.classList.remove('moving');dest?.classList.remove('drop')
   root.onpointermove=root.onpointerup=root.onpointercancel=null
   if(evt.type==='pointerup'&&dest){arrange(short,source,0,dest.dataset.arrange);refresh()}
   source=null
  }
 }
 root.ondragstart=e=>{source=e.target.closest('[data-arrange]')?.dataset.arrange;if(source)e.dataTransfer.setData('text/plain',source)}
 root.ondragover=e=>e.preventDefault()
 root.ondrop=e=>{
  e.preventDefault()
  const target=e.target.closest('[data-arrange]')?.dataset.arrange
  if(source&&target){arrange(short,source,0,target);refresh()}
 }
}
export function recentBlock(lib,onlyServices=false){
 const recent=activities().filter(v=>lib.items.has(v.id)&&(!onlyServices||v.id.startsWith('s-'))).slice(0,5)
 return recent.length?'<section class="recent"><div><h2>Acessados recentemente</h2>'+action('route:13','Ver histórico')+'</div><div class="pills">'+recent.map(({id})=>action('open:'+id,lib.items.get(id).title)).join('')+'</div></section>':''
}
export function compose(original,lib){
 const box=document.createElement('template')
 box.innerHTML=original
 const part=selector=>box.content.querySelector(selector)?.outerHTML||''
 const data=layout()
 const favoriteSection=(title,kind)=>{
  const keys=lib.ordered().filter(k=>k.startsWith(kind+'-')).slice(0,6)
  return '<section><h2>'+title+'</h2><div class="pills">'+keys.map(k=>action('open:'+k,lib.items.get(k).title)).join('')+action('tab:'+kind,'Ver favoritos')+'</div></section>'
 }
 const mandatory=active().filter(a=>a.obrigatorio)
 const content={hero:part('.hero'),services:part('.columns>section'),juci:part('.juci'),numbers:part('.stats'),news:part('.front-news'),recent:recentBlock(lib),preferred:favoriteSection(sections.preferred,'s'),towns:favoriteSection(sections.towns,'m'),alerts:notices(active())}
 const order=data.order.filter(k=>data.show.includes(k))
 const custom=shortcuts().length>0
 const group=order.join('|').includes('services|juci|numbers')
 if(group){content.services=part('.columns');content.juci=content.numbers=''}
 const head='<section class="my-shortcuts"><div class="headline"><h2>Meus atalhos</h2>'+action('route:12','Editar atalhos '+icon('edit'))+'</div>'+(custom?quickCards():'<p class="note">Escolha até seis atalhos para acessar seus serviços favoritos.</p>')+'</section>'
 if(!custom&&order.includes('services')){
  if(group)content.services=content.services.replace('</section>','</section>'+head)
  else content.services+=head
 }
 return (mandatory.length&&!order.includes('alerts')?notices(mandatory):'')+(shortcuts().length?head:'')+order.map(k=>content[k]).join('')+(!custom&&!order.includes('services')?head:'')+action('route:11','Personalizar início','class="row"')
}
