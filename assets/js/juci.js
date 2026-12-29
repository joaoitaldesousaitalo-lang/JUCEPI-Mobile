import {listenButton,stop} from './leitura-voz.js'
import {personalReply} from './preferences.js'
import {createEngine} from './juci-engine.js'
import {icon} from './navigation.js'
import {favorites,toggle,read,save} from './favorites.js'
import {byId,allowed,share} from './services.js'

const avatar='<img alt="" src="assets/imagens/juci-avatar.svg">'
const button=(action,text,label='')=>`<button type="button" data-chat="${action}" ${label?'aria-label="'+label+'"':''}>${text}</button>`
const menu=['abrir','alterar','baixar','certidao','protocolo','taxas','atendimento','ajuda']
const offline='Você está offline. Posso ajudar com orientações disponíveis neste dispositivo. O acesso aos serviços externos exige internet.'

export function createChat(data,services,app){
 const chat=document.querySelector('#chat')
 const find=s=>chat.querySelector(s)
 const get=id=>data.find(v=>v.id===id)
 const recognize=createEngine(data)
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 const hello=document.querySelector('#hello')
 let last,misses=0,recognition,pending,timeout,notice,turn=0
 const choices=ids=>'<div class="choices">'+ids.map(id=>button('ask:'+id,id==='ajuda'?'Outras dúvidas':get(id).label)).join('')+'</div>'
 const home=button('menu','Voltar ao menu principal')
 chat.innerHTML=`
 <div class="chat-head">
 ${button('dismiss',icon('arrow'),'Voltar')}${avatar}
 <div><strong id="juci-name">Juci</strong><span>Assistente Virtual da JUCEPI</span><small>Disponível</small></div>
 ${button('options',icon('more'),'Opções')}${button('dismiss',icon('close'),'Fechar conversa')}
 </div>
 <div class="chat-options" hidden>${button('new','Nova conversa')+button('wipe','Limpar conversa')+home+button('start','Retornar ao início')}</div>
 <div class="chat-warning">Atendimento automatizado demonstrativo. Não informe senhas ou dados pessoais.</div>
 <div class="chat-offline" role="status" hidden>${offline}</div>
 <div class="log" role="log" aria-label="Conversa com a Juci" aria-live="polite" tabindex="0"></div>
 <div class="chat-info" role="status"></div>
 <div class="chat-confirm" hidden></div>
 <div class="suggest" hidden>${choices(menu)}</div>
 <form>
 ${button('suggest','+','Sugestões')}
 <textarea rows="1" maxlength="500" aria-label="Digite sua dúvida, até 500 caracteres" placeholder="Digite sua dúvida..."></textarea>
 ${Speech?button('mic',icon('mic'),'Usar microfone'):''}
 <button class="send" aria-label="Enviar mensagem">${icon('send')}</button>
 </form>`
 const log=find('.log'),input=find('textarea'),options=find('.chat-options'),panel=find('.chat-confirm')
 const tips=find('.suggest')
 // Alinha o início de respostas longas para não cortar a orientação.
 function bottom(){
  const row=log.lastElementChild
  if(!row)return
  log.scrollTop=log.scrollHeight
  const delta=row.getBoundingClientRect().top-log.getBoundingClientRect().top
  if(delta<0)log.scrollTop+=delta-10
 }
 function status(text){
  clearTimeout(notice)
  find('.chat-info').textContent=text
  notice=setTimeout(()=>find('.chat-info').textContent='',3000)
 }
 function confirm(text,action,label){
  cancelVoice()
  options.hidden=tips.hidden=true
  panel.hidden=false
  panel.innerHTML='<p></p>'+button(action,label)+button('cancel','Cancelar')
  panel.querySelector('p').textContent=text
  panel.querySelector('button').focus()
 }
 function card(s){
  return `<div class="chat-card"><strong>${icon(s.icon)}${s.name}</strong><p>${s.description}</p>
  ${button('view:'+s.id,'Ver orientações')}
  ${allowed(s)?button('out:'+s.id,(s.access==='direto'?'Acessar serviço oficial':'Consultar orientações oficiais')+icon('external')):''}
  ${button('fav:'+s.id,'')}${allowed(s)?button('share:'+s.id,'Compartilhar orientação oficial'):''}</div>`
 }
 function refresh(){
  chat.querySelectorAll('[data-chat^="fav:"]').forEach(b=>{
   const on=favorites.has(+b.dataset.chat.split(':')[1])
   b.setAttribute('aria-pressed',on)
   b.innerHTML=icon('star')+(on?'Remover dos favoritos':'Adicionar aos favoritos')
  })
 }
 // Apenas marcação institucional gerada localmente. Toda fala entra por textContent.
 function message(text,extra='',user=false,rate=false){
  const row=document.createElement('div')
  row.className=user?'line mine':'line'
  row.innerHTML=(user?'':avatar)+'<div class="bubble"><div class="speech"></div>'+extra+
   (rate?'<div class="rating">Esta resposta foi útil? '+button('yes','Sim')+button('no','Não')+'</div>':'')+
   '<div class="stamp">'+(!user?listenButton+button('copy','Copiar resposta'):'')+'<time></time></div></div>'
  row.querySelector('.speech').textContent=text
  row.querySelector('time').textContent=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
  log.append(row)
  refresh()
  bottom()
 }
 function welcome(){
  const h=new Date().getHours()
  const greet=h<5||h>=18?'Boa noite':h<12?'Bom dia':'Boa tarde'
  message(greet+'! Eu sou a Juci, assistente virtual da JUCEPI.\n\nEstou aqui para ajudar você a encontrar informações e serviços da Junta Comercial do Estado do Piauí.\n\nComo posso ajudar hoje?',choices(menu))
 }
 function answer(ids,follow){
  if(!ids.length){
   misses++
   const help=misses>1?'Vamos tentar outro caminho. Você pode consultar os canais oficiais de atendimento no portal da JUCEPI.':'Não consegui identificar sua dúvida com segurança. Você pode escolher uma das opções abaixo ou escrever de outra maneira.'
   message(help,(misses>1?card(byId(services,13)):'')+home+button('central','Consultar serviços')+choices(['perguntas','contato']))
   return
  }
  misses=0
  if(ids.length>1){
   message('Encontrei mais de um assunto. Qual deles você quer consultar?',choices(ids))
   return
  }
  const item=get(ids[0])
  const s=byId(services,item.service)
  const variants={oi:'Olá! Em que posso orientar você hoje?',obrigado:'Foi um prazer ajudar. Se quiser, escolha outro assunto.'}
  let text=turn++%2&&variants[item.id]||item.answer
  if(follow&&s)text=s.guidance
  if(item.id==='taxas'&&last?.service!=null&&last.id!=='taxas')text='Sobre “'+last.label+'”, consulte a tabela oficial para verificar os valores aplicáveis.'
  if(item.category!=='Conversa')last=item
  const more={servicos:button('central','Consultar serviços'),favoritos:button('favorites','Ver favoritos'),acessibilidade:button('access','Abrir acessibilidade')}
  message(text,(s?card(s):'')+(more[item.id]||'')+choices(item.related),false,item.category!=='Conversa'&&item.id!=='certidao')
 }
 function send(text,id){
  text=text.trim().slice(0,500)
  if(!text)return
  if(pending)return status('Aguarde a resposta da Juci.')
  cancelVoice()
  tips.hidden=options.hidden=panel.hidden=true
  message(text,'',true)
  input.value=''
  input.style.height=''
  const ids=id?[id]:recognize(text,last)
  pending=document.createElement('div')
  pending.className='typing'
  pending.innerHTML=avatar+'<span aria-label="Juci está digitando"><i></i><i></i><i></i></span>'
  log.append(pending)
  bottom()
  timeout=setTimeout(()=>{
   pending.remove()
   pending=null
   const direct=ids.length===1&&get(ids[0])
   const editorial=app.support?.reply(text)||(direct?.route?[direct.answer,`<button data-user="${direct.route}">${direct.label}</button>`]:personalReply(text)||app.dashboard?.reply(text)||app.news?.chatReply(text))
   if(editorial){
    last=null
    misses=0
    message(...editorial,false,true)
   }else answer(ids,!id&&last?.id===ids[0])
  },420)
 }
 function reset(){
  stop()
  clearTimeout(timeout)
  pending=last=null
  misses=turn=0
  input.value=''
  input.style.height=''
  log.replaceChildren()
  welcome()
  input.focus()
 }
 find('form').onsubmit=e=>{e.preventDefault();send(input.value)}
 input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value)}
 }
 input.oninput=()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,106)+'px'}
 function cancelVoice(){
  const active=recognition
  recognition=null
  active?.abort()
  panel.hidden=true
 }
 function listen(){
  if(!navigator.onLine)return status(offline)
  try{
   const rec=recognition=new Speech()
   rec.lang='pt-BR'
   rec.onresult=e=>{
    if(rec!==recognition)return
    input.value=e.results[0][0].transcript.slice(0,500)
    input.oninput()
    input.focus()
    status('Confira o texto e toque em enviar para confirmar.')
   }
   rec.onerror=()=>{if(rec===recognition)status('Não foi possível ouvir. Você pode digitar normalmente.')}
   rec.onend=()=>{if(rec===recognition){recognition=null;panel.hidden=true}}
   panel.innerHTML='Ouvindo… '+button('cancel','Cancelar')
   panel.hidden=false
   rec.start()
  }catch{recognition=null;panel.hidden=true;status('Microfone indisponível. Use a digitação.')}
 }
 function close(){
  stop()
  cancelVoice()
  options.hidden=tips.hidden=true
  chat.close()
 }
 function dismiss(){
  close()
  if(history.state?.chat)history.replaceState({...history.state,chat:false},'')
 }
 chat.oncancel=e=>{e.preventDefault();dismiss()}
 chat.onclick=async e=>{
  const b=e.target.closest('[data-chat]')
  if(!b)return
  const [action,id]=b.dataset.chat.split(':')
  const s=byId(services,+id)
  if(action!=='options')options.hidden=true
  if(action==='dismiss')dismiss()
  if(action==='start'){dismiss();document.querySelector('nav button').click()}
  if(action==='options'){options.hidden=!options.hidden;tips.hidden=true;if(!options.hidden)options.querySelector('button').focus()}
  if(action==='suggest'){tips.hidden=!tips.hidden;bottom();if(!tips.hidden)tips.querySelector('button').focus()}
  if(action==='ask')send(b.textContent,id)
  if(action==='menu'){clearTimeout(timeout);pending?.remove();pending=last=null;misses=0;message('Escolha um assunto para continuar.',choices(menu))}
  if(action==='new'||action==='wipe')confirm('Apagar as mensagens desta conversa e começar novamente?','reset','Confirmar')
  if(action==='cancel'||action==='reset'){cancelVoice();if(action==='reset')reset()}
  if(action==='mic'&&!navigator.onLine)return status(offline)
  if(action==='mic')confirm('O navegador poderá usar serviços externos para processar sua voz. A Juci não armazena áudio. Deseja continuar?','listen','Ativar microfone')
  if(action==='listen')listen()
  if(action==='view')app.navigate(1,s.id)
  if(action==='central'||action==='favorites')app.navigate(action==='central'?1:2)
  if(action==='access')app.navigate(18)
  if(action==='out'){
   if(!navigator.onLine)status(offline)
   else app.external(s)
  }
  if(action==='share')share(s,status,app.modal)
  if(action==='fav'){
   toggle(s.id)
   refresh()
   app.sync()
   status(favorites.has(s.id)?'Adicionado aos favoritos':'Removido dos favoritos')
  }
  if(action==='copy'){
   const speech=b.closest('.bubble').querySelector('.speech')
   try{await navigator.clipboard.writeText(speech.textContent);status('Resposta copiada')}
   catch{const range=document.createRange();range.selectNodeContents(speech);getSelection().removeAllRanges();getSelection().addRange(range);status('Selecione Copiar no navegador.')}
  }
  if(action==='yes'||action==='no'){
   const counts=read('votes',{yes:0,no:0})
   counts[action]++
   save('votes',counts)
   const box=b.closest('.rating')
   box.setAttribute('role','status')
   box.textContent=action==='yes'?'Agradecemos sua avaliação!':'Vamos tentar de outra forma. Você pode reformular sua pergunta ou consultar os canais de atendimento.'
   if(action==='no')box.insertAdjacentHTML('beforeend',choices(['contato']))
   bottom()
  }
 }
 function connection(){
  find('.chat-offline').hidden=navigator.onLine
  if(!navigator.onLine)cancelVoice()
 }
 function resize(){
  if(!chat.open)return
  chat.style.setProperty('--height',(window.visualViewport?.height||innerHeight)+'px')
  chat.style.setProperty('--offset',(window.visualViewport?.offsetTop||0)+'px')
  bottom()
 }
 window.visualViewport?.addEventListener('resize',resize)
 window.visualViewport?.addEventListener('scroll',resize)
 window.addEventListener('offline',connection)
 window.addEventListener('online',connection)
 function hideHint(){hello.hidden=true;save('greeted',true)}
 hello.lastElementChild.onclick=hideHint
 if(!read('greeted',false)){
  hello.hidden=false
  save('greeted',true)
  window.addEventListener('scroll',hideHint,{once:true})
  setTimeout(hideHint,9000)
 }
 return {ask(q){this.open();send(q.pergunta,q.juci)},clear(){close();reset()},close,open(){
  stop()
  hideHint()
  if(!log.childElementCount)welcome()
  chat.showModal()
  connection()
  refresh()
  resize()
  if(matchMedia('(min-width:760px)').matches)input.focus()
  else find('.chat-head button').focus()
  bottom()
 }}
}
