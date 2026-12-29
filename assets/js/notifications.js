import {action} from './favorites.js'
import {bucket,read,save} from './storage.js'
import {norm} from './base-indicadores.js'
import {icon} from './navigation.js'
import {approved} from './compartilhamento.js'

let items=[]
const seen=bucket('seen')
export const date=iso=>iso.split('-').reverse().join('/')
export function setNotices(data){items=data}
export function active(today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Fortaleza'})){
 return items.filter(a=>a.dataPublicacao<=today&&a.dataInicio<=today&&(!a.dataEncerramento||today<=a.dataEncerramento))
 .sort((a,b)=>b.prioridade-a.prioridade||b.dataPublicacao.localeCompare(a.dataPublicacao))
}
export const isRead=a=>a.lido||seen.has(a.id)
export function mark(id){
 active().forEach(a=>{if(id===-1||String(a.id)===String(id))seen.add(a.id)})
 save('seen',[...seen])
}
const symbols={Informativo:'info','Atenção':'alert','Manutenção':'tools','Atualização':'update',Urgente:'bell'}
export function notices(list=active()){
 return '<section class="bulletins"><h2>Comunicados importantes</h2>'+(!list.length?'<p>Nenhum comunicado em vigor.</p>':list.map(a=>`
 <article class="bulletin ${a.prioridade>1?'priority':''}" data-type="${a.tipo}">
 <strong>${icon(symbols[a.tipo])} ${a.tipo}${a.prioridade>1?' · Prioritário':''}</strong>
 <small>${a.demonstrativo?'Comunicado demonstrativo · ':''}${a.fonte} · ${date(a.dataPublicacao)} ${a.hora||''}</small>
 <h3>${a.titulo}</h3><p>${a.descricao}</p>
 ${approved(a.urlOficial)?'<button data-news="notice:'+a.id+'">Consultar publicação</button>':''}
 ${isRead(a)?'<small>Lido</small>':'<button data-news="mark:'+a.id+'">Não lido · Marcar como lido</button>'}
 </article>`).join(''))+'</section>'
}

export const version='0.12.1'
// O histórico de atualizações é local. Não reutilizar marcação ou destinos arbitrários.
function validUpdate(a){
 return a&&typeof a.id==='string'&&/^(u-|waiting-)[\w.-]+$/.test(a.id)
  &&typeof a.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(a.date)
  &&[a.title,a.desc,a.type].every(t=>typeof t==='string'&&!/[<>"]/.test(t))
  &&Number.isInteger(a.category)&&a.category>=2&&a.category<=6
  &&typeof a.target==='string'&&/^(about|dashboard|s-\d+)$/.test(a.target)
}
const articlesRead=bucket('readNews')
const cats=['Todas','Não lidas','Institucionais','Notícias','Serviços','Indicadores','Sistema']
const icons=['','','bell','doc','grid','chart','update']
export const permission=()=>!isSecureContext?'Ambiente sem conexão segura':!('Notification' in window&&'serviceWorker' in navigator&&'showNotification' in ServiceWorkerRegistration.prototype)?'Navegador incompatível':({granted:'Concedida',denied:'Negada',default:'Ainda não solicitada'}[Notification.permission])
export async function device(key,notify){
 if(key==='off'){save('device',false);return notify('Notificações do dispositivo desativadas.')}
 try{
  if(key==='enable'&&permission()==='Ainda não solicitada')await Notification.requestPermission()
  if(permission()!=='Concedida')return notify('Permissão: '+permission())
  if(key==='enable'){save('device',true);return notify('Notificações do dispositivo ativadas.')}
  if(!read('device',false))return notify('Ative as notificações do dispositivo antes do teste.')
  await sendDevice({id:'test',title:'Teste local do JUCEPI Mobile',desc:'Notificação demonstrativa deste dispositivo.'})
  notify('Teste solicitado ao navegador.')
 }catch{notify('Não foi possível exibir a notificação neste dispositivo.')}
}
async function sendDevice(a){
 const registration=await navigator.serviceWorker.getRegistration()
 if(!registration?.active)throw Error()
 await registration.showNotification(a.title,{body:a.desc,icon:new URL('assets/icons/192.png',document.baseURI).href,tag:registration.scope+'#'+a.id,data:{id:a.id}})
}
// O primeiro retrato não produz alertas. Alterações posteriores usam IDs estáveis.
export function inbox(articles,services,base,examples,app){
 const news=articles.filter(a=>a.ativo)
 let filter='Todas',query=''
 const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Fortaleza'})
 const options=()=>read('channels',{})
 const state=()=>read('inbox',{})
 function inventory(){
  return [
   ...news.map(a=>({id:'n-'+a.id,title:a.titulo,desc:a.resumo,date:a.dataPublicacao,channel:'news',category:3,target:'n-'+a.id})),
   ...active().map(a=>({id:'c-'+a.id,title:a.titulo,desc:a.descricao,date:a.dataPublicacao,time:a.hora,level:a.prioridade,type:a.tipo,demo:a.demonstrativo,mandatory:a.obrigatorio,channel:'alerts',category:2,target:'c-'+a.id})),
   ...examples.map(a=>({id:'d-'+a.id,title:a.titulo,desc:a.descricao,date:a.data,time:a.hora,level:a.prioridade,type:a.tipo,demo:a.demonstrativo,category:cats.indexOf(a.categoria),channel:({Sistema:'system',Serviços:'services',Indicadores:'data'})[a.categoria],target:a.destino}))]
 }
 function scan(){
  const baseline=read('baseline',{}),first=!baseline.initialized,box=state()
  const old=baseline.versions||{},versions={},updates=Array.isArray(baseline.updates)?baseline.updates:[]
  const changed=[]
  for(let i=updates.length-1;i>=0;i--)if(typeof updates[i]?.id==='string'&&updates[i].id.startsWith('waiting-')&&updates[i].id!=='waiting-'+version)updates.splice(i,1)
  function check(id,value,entry){
   // Somente conteúdo cadastrado, nunca buscas ou formulários.
   let signature=0
   for(const ch of JSON.stringify(value))signature=(Math.imul(signature,31)+ch.charCodeAt(0))>>>0
   versions[id]=signature
   if(first||old[id]===signature||!entry)return
   const event={...entry,date:today(),id:'u-'+id}
   const prior=updates.findIndex(x=>x?.id===event.id)
   if(prior>=0)updates.splice(prior,1)
   updates.unshift(event)
   box[event.id]={read:false}
   changed.push(event)
  }
  services.forEach(s=>check('s'+s.id,s,{title:'Catálogo atualizado · '+s.name,desc:'O cadastro local deste serviço mudou.',channel:'services',category:4,target:'s-'+s.id,type:'Atualização'}))
  if(!base&&old.data)versions.data=old.data
  if(base)check('data',base,{title:'Base de indicadores atualizada',desc:'Confira os indicadores demonstrativos disponíveis no aplicativo.',channel:'data',category:5,target:'dashboard',demo:true,type:'Atualização'})
  check('version',version,{title:'JUCEPI Mobile '+version,desc:'Uma nova versão foi carregada neste dispositivo.',channel:'system',category:6,target:'about',type:'Atualização'})
  for(const a of inventory()){
   if(!box[a.id]||typeof box[a.id]!=='object'){
    box[a.id]={read:first||a.channel==='news'&&articlesRead.has(a.target.slice(2))||a.channel==='alerts'&&seen.has(Number(a.target.slice(2)))}
    if(!box[a.id].read)changed.push(a)
   }
  }
  const next={initialized:true,versions,updates}
  if(JSON.stringify(next)!==JSON.stringify(baseline))save('baseline',next)
  if(changed.length||first)save('inbox',box)
  const fresh=changed.filter(a=>options()[a.channel]!==false)
  if(fresh.length&&read('device',false)&&permission()==='Concedida')sendDevice(fresh.length===1?fresh[0]:{id:'all',title:'JUCEPI Mobile',desc:fresh.length+' novidades locais'}).catch(()=>{})
  return fresh.length
 }
 function rows(){
  const box=state(),channels=options()
  const updates=read('baseline',{}).updates
  const local=Array.isArray(updates)?updates.filter(validUpdate).map(({id,title,desc,date,type,category,channel,target,demo})=>({id,title,desc,date,type,category,channel,target,demo})):[]
  return [...inventory(),...local].filter(a=>channels[a.channel]!==false||a.mandatory)
   .map(a=>({...a,read:box[a.id]?.read!==false,archived:!!box[a.id]?.archived,removed:!!box[a.id]?.removed})).filter(a=>!a.removed)
   .sort((a,b)=>(b.level||1)-(a.level||1)||b.date.localeCompare(a.date)||(b.time||'').localeCompare(a.time||''))
 }
 const unread=()=>rows().filter(a=>!a.read&&!a.archived).length
 function markOne(id,value=true){
  const box=state()
  if(!box[id])box[id]={}
  box[id].read=value
  save('inbox',box)
  if(id.startsWith('n-')||id.startsWith('c-')){
   const article=id.startsWith('n-'),set=article?articlesRead:seen,key=article?id.slice(2):Number(id.slice(2))
   if(value)set.add(key);else set.delete(key)
   save(article?'readNews':'seen',[...set])
  }
 }
 function body(){
  const list=rows().filter(a=>(filter==='Arquivadas'?a.archived:!a.archived&&(filter==='Todas'||filter==='Não lidas'&&!a.read||filter===cats[a.category]))&&norm(a.title+' '+a.desc+' '+cats[a.category]).includes(norm(query)))
  return '<p role="status">'+list.length+' mensagens</p>'+list.map(a=>`<article class="notice ${a.read?'done':''}" data-tone="${a.type||'Informativo'}">
   <div class="notice-icon">${icon(icons[a.category])}</div>
   <div><small>${cats[a.category]} · ${date(a.date)} ${a.time||''}</small>
   <h3>${a.title}</h3><p>${a.desc}</p>
   <small>${a.demo?'Demonstrativa · ':''}${a.read?'Lida':'Não lida'} · ${a.type||'Informativo'} · Prioridade ${a.level>1?'alta':'normal'}</small>
   <div class="user-actions">${action('alertOpen:'+a.id,'Abrir')}${action('alertRead:'+a.id,a.read?'Marcar como não lida':'Marcar como lida')}</div></div>
   ${action('alertMenu:'+a.id,icon('more'),'aria-label="Opções da notificação"')}</article>`).join('')+(list.length?'':'<p class="empty">Nenhuma notificação neste filtro.</p>')
 }
 function page(){
  return '<section class="inbox"><div class="u-head"><strong>'+unread()+' não lidas</strong>'+action('route:9:notifications',icon('bell')+'Configurar')+'</div><p class="note">Mensagens locais neste dispositivo. Publicações anteriores ao primeiro acesso não geram alertas.</p><div class="user-actions">'+action('alertAll','Marcar todas como lidas')+'</div><div class="user-fields"><input id="alert-query" type="search" aria-label="Pesquisar notificações" placeholder="Pesquisar notificações"></div><div class="pills user-tabs">'+[...cats,'Arquivadas'].map(c=>action('alertFilter:'+c,c,'aria-pressed="'+(c===filter)+'"')).join('')+'</div><div id="alert-body">'+body()+'</div></section>'
 }
 function handle(key,id){
  const row=rows().find(a=>a.id===id)
  const box=state()
  if(key==='alertFilter')filter=id
  if(key==='alertAll'){
   for(const a of rows()){box[a.id]={...box[a.id],read:true}}
   save('inbox',box)
   news.forEach(a=>articlesRead.add(a.id));save('readNews',[...articlesRead]);mark(-1)
   app.notify('Notificações marcadas como lidas.')
  }
  if(row){
   if(key==='alertMenu')return app.modal('Opções da notificação',action('alertArchive:'+id,row.archived?'Restaurar':'Arquivar','class="row"')+action('alertDelete:'+id,'Remover','class="row"'))
   if(key==='alertRead'){markOne(id,!row.read);app.notify(row.read?'Marcada como não lida.':'Notificação marcada como lida.')}
   if(key==='alertOpen'){markOne(id);if(row.target.startsWith('c-'))app.refresh();return app.open(row.target)}
   if(key==='alertArchive'||key==='alertDelete'){
    document.querySelector('dialog').close()
    if(key==='alertArchive')box[id].archived=!row.archived
    else{
     box[id].removed=true
     app.notify('Notificação removida.',()=>{const now=state();if(now[id]){now[id].removed=false;save('inbox',now);app.refresh()}})
    }
    save('inbox',box)
   }
  }
  app.refresh()
 }
 function available(){
  const current=read('baseline',{})
  const id='waiting-'+version
  if(!Array.isArray(current.updates)||current.updates.some(a=>a?.id===id))return false
  const item={id,title:'Atualização disponível',desc:'Feche e reabra as abas do JUCEPI Mobile para concluir a atualização.',date:today(),category:6,channel:'system',target:'about',type:'Atualização'}
  current.updates.unshift(item)
  save('baseline',current)
  save('inbox',{...state(),[id]:{read:false}})
  if(options().system!==false&&read('device',false)&&permission()==='Concedida')sendDevice(item).catch(()=>{})
  return true
 }
 return {available,scan,page,unread,handle,markOne,
  launch(id){if(rows().some(a=>a.id===id))handle('alertOpen',id);else app.open('alerts')},
  mount(){
   const input=document.querySelector('#alert-query')
   input.value=query
   input.oninput=()=>{query=input.value;document.querySelector('#alert-body').innerHTML=body()}
   document.querySelector('.inbox [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  }}
}
