import {presentation} from './apresentacao.js'
import {createSupport} from './atendimento.js'
import {attachReaders,reader,stop} from './leitura-voz.js'
import {createPersonal} from './central.js'
import {prefs,loadPrefs,apply} from './preferences.js'
import {createDashboard} from './indicadores.js'
import {createChat} from './juci.js'
import {icon,nav,pages,carousel} from './navigation.js'
import {cards,filter,search,tiles,detail,back,byId,categories,allowed,share} from './services.js'
import {favorites,toggle,save} from './favorites.js'
import {createNews} from './noticias.js'
import {active} from './notifications.js'

const $=s=>document.querySelector(s)
const main=$('main'), dialog=$('dialog')
let startTour,contacts,metricsObserver,metricsFrame,support,personal,articles,examples,indicatorBase
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const btn=(go,label)=>`<button class="btn" data-go="${go}">${label}</button>`
const round=(go,label,k,extra='')=>`<button aria-label="${label}" data-go="${go}">${icon(k)}${extra}</button>`
const art=i=>`<img draggable="false" alt="" src="assets/imagens/${i}.svg">`
const link=(go,label)=>`<button class="row" data-go="${go}">${label}${icon('right')}</button>`
document.querySelectorAll('.brand').forEach(b=>b.innerHTML=`<svg viewBox="0 0 44 42" aria-hidden="true"><path fill="white" d="M4 5h32l-5 8H0zM19 16h12L20 36H8z"/><path fill="#ffcf44" d="M33 16h10L32 36H22z"/></svg><strong>JUCEPI</strong> Mobile`)
loadPrefs()
let services,news,page,chat,dashboard
const banners=[
 ['Abra sua empresa','Conheça os primeiros passos para empreender no Piauí.','Saiba mais','s0'],
 ['Serviços digitais','Acesse os serviços da Junta Comercial de onde estiver.','Acessar serviços','p1'],
 ['Piauí em Números','Conheça os indicadores empresariais do nosso estado.','Explorar dados','stats']
]
function numbers(){
 if(!dashboard)return '<p>Indicadores indisponíveis.</p>'
 const t=dashboard.initial.total
 const metrics=[['Empresas abertas',t.open],['Empresas encerradas',t.closed],['Saldo empresarial',t.balance],['Municípios',t.cities]]
 return '<p class="note">'+dashboard.defaults.year+' · Dados demonstrativos para apresentação.</p><div class="metrics">'+metrics.map(([label,n])=>`<div><strong data-value="${n}">${n.toLocaleString('pt-BR')}</strong>${label}</div>`).join('')+'</div>'
}
function home(){
 return `<section class="hero" aria-label="Destaques">
 ${banners.map(([title,desc,label,go],i)=>`<article hidden><div><h2>${title}</h2><p>${desc}</p>${btn(go,label+icon('arrow'))}</div>${art(i)}</article>`).join('')}
 <div class="controls">${banners.map(([name])=>`<button class="dot" aria-label="${name}"></button>`).join('')}<button class="toggle"></button></div></section>
 <div class="columns"><section><h2>Serviços mais acessados</h2><div class="grid">${cards([...[0,1,2].map(n=>byId(services,n)),{id:'cert',icon:'doc',name:'Certidões'},byId(services,4),{...byId(services,5),name:'Taxas e preços'},{...byId(services,7),name:'Atendimento presencial'},{...byId(services,7),icon:'phone',id:'help',name:'Atendimento'},{id:'all',icon:'grid',name:'Todos os serviços'}])}</div></section>
 <aside><section class="juci">${art('juci-avatar')}<div><h2>Olá, eu sou a Juci!</h2><p>Sua assistente virtual da JUCEPI</p>${btn('juci',icon('chat')+'Conversar agora')}</div></section>
 <section class="stats"><h2>${icon('chart')}Piauí em Números</h2>${numbers()}${btn('stats','Ver indicadores'+icon('arrow'))}</section></aside></div>
 ${news.home()}`
}
function moreMenu(){
 const groups=[
 ['Institucional',[['m0','Sobre a JUCEPI'],['historyLine','História'],['units','Unidades de atendimento'],['social','Redes sociais'],['p5','Notícias JUCEPI'],['stats','Piauí em Números']]],
 ['Atendimento',[['shelp','Central de Atendimento'],['m1','Telefones e contatos'],['m2','Localização'],['ombudsman','Ouvidoria'],['m3','Perguntas frequentes']]],
 ['Aplicativo',[['layout','Personalizar início'],['m4','Acessibilidade'],['m5','Configurações'],['recent','Acessados recentemente'],['m6','Central de Privacidade'],['m7','Sobre o aplicativo']]]
 ]
 return '<div class="user-grid more-menu">'+groups.map(([title,rows])=>'<section class="user-card"><h2>'+title+'</h2>'+rows.map(([key,label])=>link(key,label)).join('')+'</section>').join('')+'</div>'
}
let current,category='Todos',timer
const queries=new Map()
function notify(text,undo){
 clearTimeout(timer)
 const toast=$('#toast')
 toast.textContent=text
 if(undo){
  const button=document.createElement('button')
  button.textContent='Desfazer'
  button.onclick=()=>{toast.replaceChildren();undo()}
  toast.append(button)
 }
 timer=setTimeout(()=>toast.replaceChildren(),undo?7500:3200)
}
function catalog(){
 const list=filter(services,$('.search input').value,category)
 $('#total').textContent=list.length+' de '+services.length+' serviços'
 $('#list').innerHTML=tiles(list)
 document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===category))
}
function central(){
 return link('shelp','Central de Atendimento')+'<div class="pills filters" role="group" aria-label="Categorias">'+categories.map(c=>'<button data-cat="'+c+'">'+c+'</button>').join('')+'</div><section id="list"></section>'+personal.recent()
}
// Consultas ficam apenas em memória. A pilha guarda rota, filtro e posição.
function visit(i,id=null,q='',tab=0){
 const prev=history.state
 if($('.search input'))queries.set(prev.key,$('.search input').value)
 history.replaceState({...prev,y:scrollY,category},'')
 history.pushState({i,id,tab,key:prev.key+1,category:'Todos'},'')
 show(history.state,q)
}
function show(state,q=queries.get(state.key)||''){
 dialog.close()
 chat?.close()
 category=state.category
 current=state.i===1?byId(services,state.id):null
 if(state.i===6)news.read(state.id)
 personal.record(state)
 render(state.i,q)
 main.focus({preventScroll:true})
 window.scrollTo(0,state.y||0)
 if(state.i===9&&state.id)document.getElementById('set-'+state.id)?.scrollIntoView({block:'start'})
 if([14,16,17].includes(state.i)&&state.id){
  const anchor=document.getElementById(state.id)
  if(anchor&&!state.y){anchor.tabIndex=-1;anchor.focus({preventScroll:true});anchor.scrollIntoView({block:'start'})}
 }
 if(state.chat)chat?.open()
}
function render(i,q=''){
 page=i
 metricsObserver?.disconnect()
 cancelAnimationFrame(metricsFrame)
 stop()
 document.body.classList.toggle('personal-view',!!personal.titles[i]||!!support.titles[i]||i===4)
 const hint=$('#hello')
 if(i!==0)hint.hidden=true
 if(main.contains(hint))document.body.append(hint)
 dashboard?.dispose()
 const h=new Date().getHours()
 const greeting=h<12&&h>=5?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite'
 $('#actions').innerHTML=round('m4','Acessibilidade','access')+round('p3','Notificações','bell')
 $('#head').innerHTML=support.titles[i]?'<div>'+back+'<h1>'+support.titles[i]+'</h1>'+(i===14?'Como podemos ajudar você?':'')+'</div>':personal.titles[i]?'<div>'+back+'<h1>'+personal.titles[i]+'</h1></div>':i===8?'<div>'+back+'<h1>Piauí em Números</h1>Panorama empresarial do estado</div>':i>=5?'<div>'+back+'<h1>'+(i===7?'Favoritos':'Notícias JUCEPI')+'</h1></div>'+(i===5?search.replaceAll('serviços','notícias e comunicados').replace('Qual serviço você procura?','Pesquisar notícias e comunicados'):''):current?back+'<h1>Central de Serviços</h1>':i===1?
 '<div>'+back+'<h1>Central de Serviços</h1>Encontre o serviço que você precisa<div id="total" role="status"></div></div>'+search:(i?`<h1>${pages[i]}</h1>`:`<div><h1>${greeting}!</h1>Como podemos ajudar você hoje?</div>`)+(i<2?search:'')
 const heading=$('#head h1')
 heading.id='page-name'
 main.setAttribute('aria-labelledby',heading.id)
 document.title=(current?.name||(!i?'Início':heading.textContent))+' | JUCEPI Mobile'
 $('nav').innerHTML=nav(i===7?2:i>=5?4:i)
 main.innerHTML=support.titles[i]?support.page(i,history.state.id):personal.titles[i]?personal.screen(i):current?detail(current,services):[
 ()=>personal.compose(home()),
 central,
 null,null,
 moreMenu,
 news.hub,
 ()=>news.reader(history.state.id),
 null,
 ()=>dashboard?dashboard.render(history.state):'<p>Dados indisponíveis. Recarregue com conexão.</p>'
 ][i]()
 if(current&&[7,12,20,13].includes(current.id)){
  const routes={7:['shelp','Central de Atendimento'],12:['m3','Perguntas frequentes'],20:['ombudsman','Ouvidoria'],13:['m0','Sobre a JUCEPI']}
  $('.sheet').insertAdjacentHTML('afterbegin',link(...routes[current.id]))
 }
 support.mount(i,history.state.id)
 attachReaders()
 personal.mount(i)
 if(i===8)dashboard?.mount()
 if(i===5){
  $('.search input').value=q
  $('.search input').oninput=news.update
  news.update()
  $('#topics [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 if(i===0){
  const invitation=main.querySelector('.juci>div')
  if(invitation)invitation.append(hint)
  else hint.hidden=true
  carousel($('.hero'),prefs.pause||prefs.reduce||reduced.matches)
  news.start(prefs.pause||prefs.reduce||reduced.matches)
  $('input').placeholder='Serviços, notícias e unidades'
  $('input').setAttribute('aria-label','Pesquisar serviços, notícias, atendimento e unidades')
  $('input').oninput=e=>{
   const q=e.target.value
   const found=filter(services,q),stories=news.search(q)+support.search(q)
   $('#results').innerHTML=q.trim()?((found.length||!stories?cards(found):'')+stories):''
  }
  const observer=metricsObserver=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return
   observer.disconnect()
   const start=performance.now()
   function animate(t){
    const f=prefs.reduce||reduced.matches?1:Math.max(0,Math.min(1,(t-start)/280))
    main.querySelectorAll('[data-value]').forEach(el=>el.textContent=Math.round(el.dataset.value*f).toLocaleString('pt-BR'))
    if(f<1)metricsFrame=requestAnimationFrame(animate)
   }
   metricsFrame=requestAnimationFrame(animate)
  })
  if($('.metrics'))observer.observe($('.metrics'))
 }
 if(!current&&i===1){
  $('input').oninput=catalog
  $('input').value=q
  catalog()
  $('.filters [aria-pressed=true]').scrollIntoView({inline:'nearest',block:'nearest'})
 }
 if(!i&&q){$('input').value=q;$('input').dispatchEvent(new Event('input'))}
 window.scrollTo(0,0)
}
let dialogOpener
function modal(title,body){
 if(!dialog.open)dialogOpener=document.activeElement
 dialog.innerHTML=round('back','Fechar','close')+`<h2 id="title">${title}</h2>${body}`+btn('back','Voltar')
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function external(service){
 if(!service?.url?.startsWith('https://'))return notify('Endereço indisponível.')
 if(!allowed(service)&&!dashboard?.links.includes(service.url)&&!support?.approved.has(service.url))return
  if(!navigator.onLine)return notify('Conecte-se à internet para acessar o site oficial.')
  modal('Acesso externo','<p>Você será direcionado para um ambiente externo.</p><strong>'+new URL(service.url).hostname+'</strong><p><a class="btn" target="_blank" rel="noopener noreferrer" >Continuar</a></p>')
  dialog.querySelector('a').href=service.url
  dialog.lastElementChild.textContent='Cancelar'
  dialog.querySelector('a').onclick=event=>{
   if(!navigator.onLine){event.preventDefault();notify('Sem conexão')}
   dialog.close()
  }
}
// Delegação mantém os controles das páginas dinâmicas no mesmo fluxo.
document.addEventListener('click',async e=>{
 const listen=e.target.closest('[data-listen]')
 if(listen)return reader(listen)
 const help=e.target.closest('[data-help]')
 if(help)return support.handle(help)
 const user=e.target.closest('[data-user]')
 if(user)return personal.handle(user)
 const pi=e.target.closest('[data-pi]')
 if(pi)return dashboard?.handle(pi)
 const story=e.target.closest('[data-news]')
 if(story)return news.handle(story)
 const chip=e.target.closest('[data-cat]')
 if(chip){
  category=chip.dataset.cat
  catalog()
  chip.scrollIntoView({block:'nearest',inline:'nearest'})
  return
 }
 const go=e.target.closest('[data-go]')?.dataset.go
 if(!go){
  if(!e.target.closest('.search')&&page===0&&$('#results'))$('#results').innerHTML=''
  return
 }
 const id=Number(go.slice(1))
 const route={shelp:[14],units:[15],historyLine:[17,'history-line'],social:[20],ombudsman:[19],m0:[17],m1:[14,'contacts'],m2:[14,'location'],m3:[16],m4:[18],m5:[9],m6:[10]}
 if(route[go])return visit(...route[go])
 if(go==='return')history.back()
 else if(go==='scert')visit(1,null,'certidões')
 else if(go==='clear'){
  const input=$('.search input')
  input.value=''
  input.dispatchEvent(new Event('input'))
  input.focus()
 }
 else if(go==='layout')visit(11)
 else if(go==='recent')visit(13)
 else if(go==='share')share(current,notify,modal)
 else if(go==='copy'){
  const field=dialog.querySelector('input')
  try{await navigator.clipboard.writeText(field.value);dialog.close();notify('Link copiado')}
  catch{field.select();dialog.querySelector('p').textContent='Copie o link selecionado manualmente.'}
 }
 else if(go==='external'&&allowed(current))external(current)
 else if(go==='back')dialog.close()
 else if(go==='sall'||/^p\d$/.test(go)){
  visit(go==='sall'?1:id)
 }else if(go==='stats')visit(8)
 else if(go==='juci')chat?chat.open():notify('A Juci não está disponível neste momento.')
 else if(go[0]==='s'){
  visit(1,id)
 }else if(go[0]==='f'){
  toggle(id)
  const button=e.target.closest('button')
  button.setAttribute('aria-pressed',favorites.has(id))
  notify(favorites.has(id)?'Serviço adicionado aos favoritos.':'Serviço removido dos favoritos.',favorites.has(id)?null:()=>{if(!favorites.has(id))toggle(id);personal.refresh()})
  if(page===2||(!current&&category==='Favoritos')){
   if(page===2)render(2)
   else catalog()
   main.focus({preventScroll:true})
  }
 }
 else if(go==='m7')about()
 else if(go==='tour'){const opener=dialogOpener;dialog.close();startTour(opener)}
})
function about(){
 modal('Sobre o aplicativo','<p>JUCEPI Mobile — A Junta na Palma da Sua Mão</p><strong>Versão demonstrativa</strong><p>Este aplicativo é um protótipo em desenvolvimento destinado à demonstração de funcionalidades digitais. Alguns indicadores utilizam dados demonstrativos. Para serviços oficiais, consulte os canais institucionais da JUCEPI.</p><p>Sem login ou sincronização entre dispositivos.</p><h3>Modo de demonstração</h3><p>Conheça o aplicativo em dez passos, sem alterar seus dados.</p>'+btn('tour','Iniciar apresentação')+'<button data-user="install">Como instalar</button>')
}
$('.skip').onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView()}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open&&$('#results'))$('#results').innerHTML=''
})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js',{scope:'./',updateViaCache:'none'}).catch(()=>notify('A consulta offline não pôde ser ativada neste navegador.'))
async function load(name){
 const r=await fetch('./dados/'+name+'.json')
 if(!r.ok)throw Error()
 return r.json()
}
try{
 const [contactData,units,faq,institution,catalogData,stories,alerts,local]=await Promise.all([
  'contatos','unidades','perguntas-frequentes','institucional','servicos','noticias','comunicados','notificacoes'
 ].map(load))
 contacts=contactData
 articles=stories
 examples=local
 news=createNews(articles,alerts,{
  notify,modal,mark:id=>personal.mark(id),
  font(delta){prefs.size=Math.min(140,Math.max(90,prefs.size+delta));save('prefs',prefs);apply()},
  navigate(i,id,fromChat){
   if(fromChat)history.replaceState({...history.state,chat:true},'')
   visit(i,id)
  },
  refresh(){
   const y=scrollY
   render(page,$('.search input')?.value)
   scrollTo(0,y)
  }
 })
 support=createSupport(contacts,units,faq,institution,catalogData,{notify,modal,external,visit,refresh:()=>personal.refresh(),ask:q=>chat?chat.ask(q):notify('Juci indisponível')})
 services=catalogData
}catch{
 main.innerHTML='<p>Não foi possível carregar os dados locais. Verifique a conexão e tente novamente.</p><button class="btn">Tentar novamente</button>'
 main.querySelector('button').onclick=()=>location.reload()
}
function connection(){ $('#offline').hidden=navigator.onLine }
window.addEventListener('online',connection)
window.addEventListener('offline',connection)
connection()
if(services){
 try{
  const [base,towns,ranking]=await Promise.all(['indicadores','municipios','ranking'].map(load))
  indicatorBase=base
  dashboard=createDashboard(base,towns,ranking,{
   notify,modal,refresh:()=>personal.refresh(),external:url=>external({url}),
   go(id,tab,fromChat){
    if(fromChat)history.replaceState({...history.state,chat:true},'')
    visit(8,id,'',tab)
   }
  })
 }catch{notify('Não foi possível carregar os indicadores.')}
 try{
  chat=createChat(await load('juci-conhecimento'),services,{
   external,modal,news,dashboard,support,
   navigate(i,id=null){
    history.replaceState({...history.state,chat:true},'')
    chat.close()
    visit(i,id)
   },
   sync(){
    if([0,2,7,13].includes(page)||current){
     const pos=scrollY
     render(page,$('.search input')?.value)
     scrollTo(0,pos)
    }else if(page===1)catalog()
   }
  })
 }catch{document.querySelector('.float').hidden=true}
 personal=createPersonal({units:support.units,notify,visit,modal,render,about,clearChat:()=>chat?.clear()},services,articles,indicatorBase,examples,dashboard)
 startTour=presentation({services,articles,dashboard,support,contacts,chat})
 history.scrollRestoration='manual'
 if(!Number.isInteger(history.state?.key))history.replaceState({i:0,id:null,key:0,category:'Todos'},'')
 window.addEventListener('popstate',e=>{
  if($('#tour').open)$('#tour [data-tour=exit]').click()
  if(!Number.isInteger(e.state?.key))history.replaceState({i:0,key:0,category:'Todos'},'')
  show(history.state)
 })
 show(history.state)
 $('#splash').hidden=true
 // Reavalia a vigência inclusive ao voltar de uma aba suspensa.
 const signature=()=>JSON.stringify(active().map(a=>a.id))
 let visibleNotices=signature()
 function checkDates(){
  const next=signature()
  if(next===visibleNotices)return
  visibleNotices=next
  personal.scan()
  const y=scrollY
  render(page,$('.search input')?.value)
  scrollTo(0,y)
 }
 setInterval(checkDates,60000)
 document.addEventListener('visibilitychange',checkDates)
}
