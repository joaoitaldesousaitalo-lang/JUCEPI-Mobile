import {icon} from './navigation.js'
import {norm} from './base-indicadores.js'
import {collections,flip} from './favorites.js'
import {track} from './history.js'
import {directory,button,address,hours,maps,mapBtn,unitsPage,mountUnits} from './unidades.js'
import {about,ombudsman,social} from './institucional.js'
import {accessibility,restoreAccess} from './acessibilidade.js'
import {listenButton,stop} from './leitura-voz.js'

export function statusAt(c,date=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:c.fuso,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date)
 const value=k=>parts.find(p=>p.type===k).value
 if(['Sat','Sun'].includes(value('weekday')))return 'Final de semana'
 const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
 const now=Number(value('hour'))*60+Number(value('minute'))
 if(now<minutes(c.inicio)||now>=minutes(c.fim))return 'Fora do horário habitual'
 if(minutes(c.fim)-now<=30)return 'Próximo ao encerramento · 30 minutos ou menos'
 return 'Dentro do horário habitual'
}
const caution='Horário habitual de atendimento, sujeito a feriados e alterações de expediente.'
const jump=(i,text,section='')=>button('page:'+i+':'+section,text+icon('right'),'class="row"')
const ext=(key,text)=>button('external:'+key,text+icon('external'),'class="btn"')
const phone=n=>'tel:+55'+n.replace(/\D/g,'')
const link=(href,text)=>'<a class="btn" aria-label="'+text+' '+href.split(':')[1]+'" href="'+href+'">'+text+'</a>'
const channels=[['telefone','Telefone principal','Informações gerais','phone'],['suporte','Suporte','Dúvidas sobre serviços','phone'],['celular','Celular','Contato por ligação','phone'],['email','E-mail','Correspondência institucional','mail'],['portal','Portal institucional','Serviços e publicações','external']]
const titles={14:'Central de Atendimento',15:'Encontre uma unidade',16:'Perguntas frequentes',17:'Sobre a JUCEPI',18:'Acessibilidade',19:'Ouvidoria',20:'Acompanhe a JUCEPI'}
export function createSupport(c,data,questions,info,services,app){
 const units=directory(data,c),hq=units.find(u=>u.sede),schedule=c.dias+' '+hours(c)
 const sources={...c,historia:info.historia,missaoFonte:info.missaoFonte,faq:services.find(a=>a.id===12).url}
 const faq=questions.map(q=>({...q,resposta:q.resposta.replace('{horario}',schedule+'. '+caution).replace('{endereco}',address(hq))}))
 const origins=['https://portal.pi.gov.br','https://www.jucepi.pi.gov.br','https://falabr.cgu.gov.br','https://www.instagram.com']
 const approved=new Set([...Object.values(sources).filter(x=>{
  if(typeof x!=='string'||!x.startsWith('https://'))return false
  try{const url=new URL(x);return !url.username&&!url.password&&origins.includes(url.origin)}catch{return false}
 }),...units.map(maps)])
 const checkTime=()=>{const el=document.querySelector('#office-now');if(el)el.textContent=statusAt(c)}
 setInterval(checkTime,60000)
 document.addEventListener('visibilitychange',checkTime)
 function contact(k){
  if(k==='portal')return ext(k,'Abrir portal')
  return k==='email'?link('mailto:'+c.email,'Abrir e-mail'):link(phone(c[k]),'Ligar')
 }
 function hub(){
  return `<section class="identity care-banner"><div><strong>${c.sigla}</strong><h2>${c.nome}</h2><span>${schedule}</span></div>
   <div><b id="office-now" role="status">${statusAt(c)}</b><p>${caution}</p></div></section>
   <div class="quick care-shortcuts" role="group" aria-label="Atalhos de atendimento">
    ${button('page:14:location',icon('pin')+'Como chegar')+button('page:15:',icon('loja')+'Unidades')+button('page:16:',icon('book')+'Perguntas frequentes')+button('page:19:',icon('chat')+'Ouvidoria')}
   </div>
   <h2 id="contacts">Canais de contato</h2><div class="user-grid">${channels.map(([k,name,desc,symbol])=>`<article class="user-card contact"><i>${icon(symbol)}</i><h3>${name}</h3><small>${desc}</small><strong>${c[k]}</strong><div class="user-actions">${contact(k)}${button('copy:'+k,'Copiar','aria-label="Copiar '+name+'"')}</div></article>`).join('')}
   <article class="user-card contact"><i>${icon('chat')}</i><h3>WhatsApp</h3><p>Não há número de WhatsApp confirmado para atendimento direto. Confira os canais publicados pela Junta.</p>${ext('contato','Fale Conosco')}</article></div>
   <section id="location" class="user-card"><h2>${icon('pin')}Como chegar</h2><p>${address(hq)}</p><div class="user-actions">${mapBtn(hq)}${button('address:'+hq.id,'Copiar endereço')}${button('share:'+hq.id,'Compartilhar localização')}</div></section>
   <div class="help-links">${jump(20,'Acompanhe a JUCEPI')+jump(17,'Sobre a JUCEPI')}<button class="row" data-go="juci">Conversar com a Juci ${icon('chat')}</button></div>`
 }
 function questionsPage(){
  return '<div class="user-fields"><input id="faq-search" type="search" aria-label="Pesquisar perguntas" placeholder="Pesquisar perguntas"><select id="faq-category" aria-label="Categoria"><option value="">Todas as categorias</option>'+[...new Set(faq.map(q=>q.categoria))].map(t=>'<option>'+t+'</option>').join('')+'</select></div><div class="user-actions">'+button('expand','Expandir todas')+button('collapse','Recolher todas')+ext('faq','FAQ oficial')+'</div><p id="faq-count" role="status"></p><div id="answers"></div>'
 }
 function mountFAQ(id){
  const input=document.querySelector('#faq-search'),select=document.querySelector('#faq-category')
  const render=()=>{
   stop()
   const list=faq.filter(q=>(!select.value||select.value===q.categoria)&&norm([q.pergunta,q.resposta,q.categoria].join(' ')).includes(norm(input.value)))
   document.querySelector('#faq-count').textContent=list.length+' perguntas'
   document.querySelector('#answers').innerHTML=list.map(q=>`<details class="user-card" id="${q.id}" ${q.id===id?'open':''}><summary><small>${q.categoria}</small>${q.pergunta}</summary><p>${q.resposta}</p><div class="user-actions">${listenButton}${button('shareFAQ:'+q.id,'Compartilhar orientação')}${q.servico!==null?'<button data-go="s'+q.servico+'">Ver serviço</button>':''}${button('ask:'+q.id,'Perguntar à Juci')}</div></details>`).join('')||'<p class="empty">Nenhuma pergunta encontrada. Tente outro termo.</p>'
  }
  input.oninput=select.onchange=render
  render()
 }
 function page(i,id){
  return '<div class="support">'+({14:hub,15:()=>unitsPage(units,id),16:questionsPage,17:()=>about(info,c),18:accessibility,19:()=>ombudsman(info),20:()=>social(c)})[i]()+(i===18?'':'<p class="note">Mapas, redes sociais e portais externos exigem conexão com a internet.</p>')+'</div>'
 }
 async function copy(text){
  try{await navigator.clipboard.writeText(text);app.notify('Copiado com sucesso.')}
  catch{app.modal('Copiar informação','<textarea readonly aria-label="Texto para copiar"></textarea>');const field=document.querySelector('dialog textarea');field.value=text;field.select()}
 }
 async function share(title,text,url){
  if(navigator.share)try{return await navigator.share({title,text,...(url?{url}:{})})}catch(e){if(e.name==='AbortError')return}
  return copy([text,url].filter(Boolean).join('\n'))
 }
 function handle(b){
  const [cmd,k,anchor]=b.dataset.help.split(':')
  const u=units.find(x=>x.id===k),q=faq.find(x=>x.id===k)
  if(cmd==='page'||cmd==='unit'){
   if(b.closest('#chat'))history.replaceState({...history.state,chat:true},'')
   return app.visit(cmd==='unit'?15:+k,cmd==='unit'?k:anchor||null)
  }
  if(cmd==='maps'||cmd==='external'){
   const url=cmd==='maps'?maps(u):sources[k]
   if(approved.has(url))app.external({url})
  }
  if(cmd==='copy')return copy(c[k])
  if(cmd==='address')return copy(address(u))
  if(cmd==='share')return share(u.municipio,address(u),maps(u))
  if(cmd==='shareFAQ')return share(q.pergunta,q.pergunta+'\n'+q.resposta,services.find(s=>s.id===q.servico)?.url)
  if(cmd==='ask')app.ask(q)
  if(cmd==='expand'||cmd==='collapse'){
   stop()
   document.querySelectorAll('#answers details').forEach(el=>el.open=cmd==='expand')
  }
  if(cmd==='star'){
   const on=flip('u',u.id)
   b.setAttribute('aria-pressed',on)
   app.notify(on?'Unidade adicionada aos favoritos.':'Unidade removida dos favoritos.',on?null:()=>{
    if(!collections.u.has(u.id))flip('u',u.id)
    if(b.isConnected)b.setAttribute('aria-pressed',true);else app.refresh()
   })
  }
 }
 function reply(text){
  const q=norm(text)
  const town=units.find(u=>(' '+q.replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+norm(u.municipio)+' '))
  if(/(ranking|indicadores?|empresas abertas|noticias?|comunicados?)\b/.test(q))return null
  if(town&&/atendimento|unidade|posto|onde fica|endereco/.test(q))return [town.nome+' · '+address(town)+'\n'+town.horario+'. '+caution,button('unit:'+town.id,'Consultar unidade')+mapBtn(town)]
  if(/(unidade|atendimento em) (em |de )?[a-z]+/.test(q)&&!town&&!/horario|telefone/.test(q))return ['Não consegui confirmar essa unidade na lista cadastrada.',jump(15,'Consultar unidades')]
  if(/ouvidoria|reclamacao|reclamar|denuncia|elogio/.test(q))return ['Escolha o tipo de manifestação e prossiga no ambiente oficial. Não envie relatos aqui.',jump(19,'Acessar ouvidoria')]
  if(/historia.*(junta|jucepi)|quando.*criada/.test(q))return [info.marcos[0].join(' · '),jump(17,'Consultar história','history-line')]
  if(/leitura em voz|voz alta|aumentar.*(letra|fonte)|acessibilidade/.test(q))return ['Em Acessibilidade, ajuste o texto e a leitura. Use Ouvir texto na resposta ou página desejada.',jump(18,'Abrir acessibilidade')]
  if(/e-?mail/.test(q))return [c.email,contact('email')]
  if(/suporte|telefone|celular|ligar/.test(q)){
   const key=q.includes('suporte')?'suporte':q.includes('celular')?'celular':'telefone'
   return [channels.find(a=>a[0]===key)[1]+' · '+c[key],contact(key)+jump(14,'Ver contatos')]
  }
  if(/whatsapp/.test(q))return ['Não há WhatsApp de atendimento direto confirmado. Consulte a página oficial.',ext('contato','Fale Conosco')]
  if(/horario|aberta agora|aberto agora|expediente|que horas|quando abre/.test(q))return [statusAt(c)+' · '+schedule+'. '+caution,jump(14,'Central de Atendimento')]
  if(/onde fica|como chegar|localizacao|(?:mapa|endereco) da (junta|sede|jucepi)/.test(q))return [address(hq),mapBtn(hq)+jump(15,'Consultar unidades')]
  if(/portal (oficial|institucional)|site da (junta|jucepi)/.test(q))return [c.nome,contact('portal')]
  if(/atendimento|contato|atendente/.test(q))return ['Consulte os canais da Junta. A Juci não transfere chamadas.',jump(14,'Central de Atendimento')]
  return null
 }
 function search(text){
  const q=norm(text)
  if(!q)return ''
  return Object.entries(titles).filter(([k,t])=>norm(t+(k==='14'?' telefone contato suporte e-mail localização horário sede':'' )).includes(q)).map(([k,t])=>jump(k,t)).join('')+
   units.filter(u=>norm(u.municipio+' '+u.endereco).includes(q)).map(u=>button('unit:'+u.id,'Unidade · '+u.municipio,'class="row"')).join('')+
   faq.filter(a=>norm(a.pergunta).includes(q)).map(a=>jump(16,a.pergunta,a.id)).join('')
 }
 return {titles,units,approved,reply,search,page,handle,
  mount(i,id){
   if(i===15){mountUnits(units);if(units.some(u=>u.id===id))track('u-'+id)}
   if(i===16)mountFAQ(id)
  }}
}
