import {installGuide} from './apresentacao.js'
import {restoreAccess} from './acessibilidade.js'
import {library,flip} from './favorites.js'
import {read} from './storage.js'
import {inbox,device,permission,notices,active} from './notifications.js'
import {prefs,changeSwitch,loadPrefs,settingsPage,privacy,setPreference,reset} from './preferences.js'
import {forget,track} from './history.js'
import {compose,editor,mountEditor,arrange,recentBlock} from './personalization.js'

export function createPersonal(app,services,articles,base,examples,dashboard){
 const lib=library(services,articles,dashboard,app.units)
 const $=s=>document.querySelector(s)
 const {notify,visit,modal}=app
 const page=()=>history.state.i
 function refresh(){
  const y=scrollY,focus=document.activeElement?.dataset.user
  app.render(page(),$('.search input')?.value)
  window.scrollTo(0,y)
  if(focus)document.querySelector('[data-user="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
 }
 function open(key){
  const a=lib.items.get(key)
  if(a){
   if(a.kind==='u')visit(15,a.id)
   if(a.kind==='s')visit(1,a.id)
   if(a.kind==='n')visit(6,a.id)
   if(a.kind==='m')visit(8,a.id,'',1)
   if(a.kind==='i'){
    visit(8)
    const node=document.querySelector('[data-unit="'+a.id+'"]')
    node?.closest('article').scrollIntoView({block:'center'})
    track(key)
   }
   return
  }
  if(key.startsWith('c-')){
   const item=active().find(x=>String(x.id)===key.slice(2))
   if(item)modal('Comunicado',notices([item]))
   badges()
   return
  }
  if(key==='about')return visit(9,'app')
  if(key==='juci')return $('.float').click()
  if(key==='cert')return visit(1,null,'certidões')
  if(key==='towns')return visit(2,null,'','m')
  const dest={news:5,alerts:3,support:14,dashboard:8,layout:11,services:1}
  visit(dest[key]??3)
 }
 const alerts=inbox(articles,services,base,examples,{notify,modal,open,refresh})
 let fresh=alerts.scan()
 function badges(){
  const n=alerts.unread()
  for(const button of document.querySelectorAll('[data-go=p3]')){
   button.querySelector('.unread')?.remove()
   button.setAttribute('aria-label','Avisos, '+n+' não lidas')
   if(n)button.insertAdjacentHTML('beforeend','<b class="unread '+(fresh?'pop':'')+'">'+(n>99?'99+':n)+'</b>')
  }
  fresh=0
 }
 function record(state){
  if(state.i===1&&state.id!==null&&state.id!==undefined&&lib.items.has('s-'+state.id))track('s-'+state.id)
  if(state.i===6&&lib.items.has('n-'+state.id)){track('n-'+state.id);alerts.markOne('n-'+state.id)}
  if(state.i===8&&state.id&&lib.items.has('m-'+state.id))track('m-'+state.id)
  else if(state.i===8&&!state.tab)track('i-open')
 }
 const titles={2:'Favoritos',3:'Notificações',7:'Favoritos',9:'Configurações',10:'Central de Privacidade',11:'Personalizar início',12:'Meus atalhos',13:'Acessados recentemente'}
 function screen(i){
  switch(i){
   case 2:case 7:return lib.page(i===7?'n':history.state.tab||'all')
   case 3:return alerts.page()
   case 9:return settingsPage()
   case 10:return privacy()
   case 11:case 12:return editor(i===12)
   case 13:return lib.history()
  }
 }
 function mount(i){
  badges()
  if(i===2||i===7)lib.mount()
  if(i===3)alerts.mount()
  if(i===9||i===18)$('#theme').onchange=e=>{setPreference('theme',e.target.value);notify('Preferências atualizadas.')}
  if(i===11||i===12)mountEditor(i===12,refresh,notify)
 }
 function favorite(k){
  const a=lib.items.get(k)
  if(!a)return
  const on=flip(a.kind,a.id)
  refresh()
  notify(on?'Adicionado aos favoritos.':'Removido dos favoritos.',on?null:()=>{if(!lib.has(k))flip(a.kind,a.id);refresh()})
 }
 const confirmNames={all:'todos os dados locais do JUCEPI Mobile',favorites:'os favoritos',visual:'as preferências e o layout',notifications:'as configurações de notificações',history:'o histórico de atividades',reading:'os estados de leitura e arquivamento',feedback:'os contadores de avaliação',default:'as configurações personalizadas',layout:'a organização personalizada',shortcuts:'os atalhos personalizados'}
 async function handle(b){
  const [key,id,arg]=b.dataset.user.split(':')
  if(b.closest('#chat')&&key!=='install')history.replaceState({...history.state,chat:true},'')
  if(key.startsWith('alert'))return alerts.handle(key,id)
  if(key==='route')return visit(+id,arg||null)
  if(key==='open')return open(id)
  if(key==='explore')return visit(({n:5,m:8,i:8,u:15})[id]||1,null,'',id==='m'?1:0)
  if(key==='compare')return dashboard.compare(id)
  if(key==='tab'){
   if(page()!==2||b.closest('#chat'))return visit(2,null,'',id)
   history.replaceState({...history.state,tab:id},'')
   refresh()
   return
  }
  if(key==='fav')return favorite(id)
  if(key==='reorder')lib.reorder(id,+arg)
  if(key==='pin')lib.pin(id)
  if(key==='move')arrange(page()===12,id,+arg)
  if(key==='switch'||key==='tracking'){
   if(id==='speech')setPreference('speech',prefs.speech===false)
   else changeSwitch(id||'tracking')
   notify('Preferências atualizadas.')
  }
  if(key==='defaultSize')setPreference('size',100)
  if(key==='defaultAccess'){restoreAccess();notify('Acessibilidade restaurada.')}
  if(key==='scale')setPreference('size',Math.min(140,Math.max(90,prefs.size+Number(id))))
  if(key==='forget')forget(id)
  if(key==='about')return app.about()
  if(key==='install')return modal('Instalar o aplicativo','<img class="install-icon" src="assets/icons/192.png" alt="JUCEPI Mobile">'+installGuide()+'<p>A disponibilidade depende do navegador e de uma conexão segura.</p>')
  if(key==='device'){
   if(id==='check')notify('Permissão: '+permission())
   else await device(id,notify)
  }
  if(key==='update'){
   try{
    const reg=await navigator.serviceWorker.getRegistration()
    await reg.update()
    if(reg.waiting)waiting()
    return notify(reg.waiting||reg.installing?'Atualização encontrada. Feche e reabra o aplicativo.':'Nenhuma atualização disponível.')
   }catch{return notify('Não foi possível verificar atualizações neste navegador ou conexão.')}
  }
  if(key==='confirm'&&Object.hasOwn(confirmNames,id)){
   modal('Confirmar alteração','<p>Deseja apagar '+confirmNames[id]+' neste navegador? Essa ação não pode ser desfeita.</p><button class="btn" data-user="reset:'+id+'">Confirmar</button>')
   $('dialog').lastElementChild.textContent='Cancelar'
   return
  }
  if(key==='reset'){
   $('dialog').close()
   if(id==='history')forget(null)
   else reset(id)
   if(id==='reading')alerts.scan()
   if(id==='all'){
    app.clearChat()
    notify('Dados locais apagados.')
    setTimeout(()=>location.reload(),750)
    return
   }
   notify(id==='history'?'Histórico apagado.':'Configurações restauradas.')
  }
  refresh()
 }
 function scan(){fresh=alerts.scan();badges()}
 window.addEventListener('jucepi-sync',()=>{loadPrefs();refresh()})
 function waiting(){
  if(alerts.available()){fresh=1;badges();if(page()===3)refresh()}
 }
 if(navigator.serviceWorker)navigator.serviceWorker.ready.then(reg=>{
  if(reg.waiting)waiting()
  reg.addEventListener('updatefound',()=>{
   const next=reg.installing
   next?.addEventListener('statechange',()=>{
    if(next.state==='installed'&&navigator.serviceWorker.controller)waiting()
   })
  })
 }).catch(()=>{})
 navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='jucepi-open')alerts.launch(e.data.id)})
 if(location.hash.startsWith('#aviso=')){
  const id=decodeURIComponent(location.hash.slice(7))
  history.replaceState(history.state,'',location.pathname+location.search)
  setTimeout(()=>alerts.launch(id),0)
 }
 return {mark:id=>alerts.markOne('c-'+id),screen,record,mount,handle,titles,refresh,badges,scan,favorite,
  compose:html=>compose(html,lib),recent:()=>recentBlock(lib,true)}
}
