import {icon,carousel} from './navigation.js'
import {save,bucket} from './storage.js'
import {collections,flip} from './favorites.js'
import {active,notices,date,setNotices} from './notifications.js'
import {portal,openPortal,shareNews} from './compartilhamento.js'

const saved=collections.n,seen=bucket('readNews')
const norm=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const matches=(a,q)=>norm(q).split(/\s+/).every(term=>norm([a.titulo,a.resumo,a.categoria,a.descricao,a.tipo,a.dataPublicacao,...(a.palavrasChave||[])].join(' ')).includes(term))
const action=(key,label,attrs='')=>`<button data-news="${key}" ${attrs}>${label}</button>`
const readBtn=a=>action('read:'+a.id,'Ler notícia '+icon('arrow'),'class="btn"')
const meta=a=>`<small>${a.categoria} · <time datetime="${a.dataPublicacao}">${date(a.dataPublicacao)}</time> · ${a.fonte}</small>`
const picture=(a,lazy=true)=>`<img draggable="false" width="640" height="360" loading="${lazy?'lazy':'eager'}" decoding="async" src="${a.imagem}" alt="${a.textoAlternativo}">`
const status=a=>seen.has(a.id)?'Lida':'Não lida'
const tools=a=>`<div class="story-tools">${action('save:'+a.id,icon('bookmark')+(saved.has(a.id)?'Salva':'Salvar'),'aria-pressed="'+saved.has(a.id)+'"')}${action('share:'+a.id,icon('share')+'Compartilhar')}</div>`
const card=a=>`<article class="story">${picture(a)}<div>${meta(a)}<span class="read-state">${status(a)}</span><h3>${a.titulo}</h3><p>${a.resumo}</p>${tools(a)}${readBtn(a)}</div></article>`
const grid=items=>'<div class="stories">'+items.map(card).join('')+'</div>'
const portalBtn=action('portal','Portal oficial '+icon('external'))
const savedBtn=action('saved',icon('bookmark')+'Notícias salvas')
const categories=['Todas','Institucional','Economia','Empreendedorismo','Eventos','Capacitação','Serviços','Comunicados']
const shortcuts=items=>items.map(a=>action('read:'+a.id,'<span>'+meta(a)+'<br>'+a.titulo+'</span>'+icon('right'),'class="row"')).join('')
export function createNews(data,alerts,app){
 setNotices(alerts)
 const items=data.filter(a=>a.ativo).sort((a,b)=>b.dataPublicacao.localeCompare(a.dataPublicacao))
 const get=id=>items.find(a=>a.id===id)
 function home(){
  if(!items.length)return action('hub','Notícias JUCEPI')
  return `<section class="front-news"><div class="headline"><h2>Notícias JUCEPI</h2>${action('hub','Ver todas '+icon('arrow'))}</div>
  <div class="spotlight" role="region" aria-label="Notícias em destaque" tabindex="0">
  ${items.map((a,i)=>`<article ${i?'hidden':''}>${picture(a)}<div>${meta(a)}<h3>${a.titulo}</h3>${readBtn(a)}</div></article>`).join('')}
  <div class="controls"><button class="prev" aria-label="Notícia anterior">${icon('right')}</button>
  ${items.map((a,i)=>'<button class="dot" aria-label="Notícia '+(i+1)+'"></button>').join('')}
  <button class="next" aria-label="Próxima notícia">${icon('right')}</button><button class="toggle"></button></div></div></section>`
 }
 function hub(){
  const filters=categories.filter(c=>['Todas','Comunicados'].includes(c)||items.some(a=>a.categoria===c))
  return `<div class="headline">${savedBtn}${portalBtn}</div><div class="pills" id="topics">${filters.map(c=>action('topic:'+c,c)).join('')}</div><p id="hits" role="status"></p><div id="feed"></div>`
 }
 function update(){
  const q=document.querySelector('.search input').value
  const topic=history.state.topic||'Todas'
  document.querySelectorAll('#topics button').forEach(b=>b.setAttribute('aria-pressed',topic===b.textContent))
  const list=items.filter(a=>(topic==='Todas'||topic===a.categoria)&&matches(a,q))
  const alerts=active().filter(a=>(topic==='Todas'||topic==='Comunicados')&&matches({...a,categoria:'Comunicados'},q))
  const total=list.length+alerts.length
  document.querySelector('#hits').textContent=total+(total===1?' resultado':' resultados')
  const lead=list.find(a=>a.destaque)||list[0]
  document.querySelector('#feed').innerHTML=(lead?'<div class="lead">'+card(lead)+'</div>'+grid(list.filter(a=>a!==lead)):'')+
   (alerts.length?notices(alerts):'')+(total?'':'<p class="empty">Nenhum resultado. Tente outro termo ou categoria.</p>')
 }
 function reader(id){
  const a=get(id)
  if(!a)return '<p>Publicação indisponível.</p>'+action('hub','Voltar às notícias')
  const others=items.filter(b=>b!==a).sort((x,y)=>Number(y.categoria===a.categoria)-Number(x.categoria===a.categoria))
  return `<article class="reader sheet">${meta(a)}<h2>${a.titulo}</h2>
  <div class="headline">${tools(a)}<div>${action('minus','A−','aria-label="Diminuir fonte"')}${action('plus','A+','aria-label="Aumentar fonte"')}</div></div>
  ${picture(a,false)}<small>${a.creditoImagem||''}</small>
  <h3>Resumo do aplicativo</h3><p>${a.resumo}</p>
  ${action('official:'+a.id,'Ler publicação completa no portal '+icon('external'),'class="btn"')}</article>
  <section><h2>Notícias relacionadas</h2>${grid(others.slice(0,3))}</section>`
 }
 function chatReply(text){
  const q=norm(text)
  if(/comunicados?\b/.test(q)){
   const list=active()
   return [list.length?'Estes são os comunicados disponíveis no aplicativo.':'Não há comunicados em vigor no aplicativo.',list.map(a=>'<div class="chat-card"><strong>'+a.titulo+'</strong>'+date(a.dataPublicacao)+' · '+(a.demonstrativo?'Comunicado demonstrativo':a.tipo)+'<p>'+a.descricao+'</p></div>').join('')+action('alerts','Ver avisos')]
  }
  const list=items.filter(a=>[...a.palavrasChave,...a.titulo.split(/[^A-Za-zÀ-ÿ0-9]+/)].some(k=>{
   const word=norm(k)
   return (word.length>=4||/^\d{3,}$/.test(word))&&q.includes(word)&&(!/^\d{4}$/.test(word)||/taxas|reajuste|noticia|novidade|evento/.test(q))
  }))
  const topic=/noticia|novidade|enaj|supermercado|reajuste|taxas.*\d{4}/.test(q)
  if(!topic)return null
  return ['Estas são as publicações disponíveis no aplicativo. Consulte o portal para conferir atualizações.',(list.length?list:items).slice(0,3).map(a=>'<div class="chat-card"><strong>'+a.titulo+'</strong>'+meta(a)+readBtn(a)+'</div>').join('')+action('hub','Notícias JUCEPI')+portalBtn]
 }
 function handle(b){
  const [key,id]=b.dataset.news.split(':')
  const a=get(id)
  const go=(i,id=null)=>app.navigate(i,id,!!b.closest('#chat'))
  switch(key){
   case 'hub':return go(5)
   case 'saved':return go(7)
   case 'services':return go(2)
   case 'alerts':return go(3)
   case 'read':return go(6,id)
   case 'portal':
    if(!navigator.onLine&&b.closest('#chat')){
     b.closest('#chat').querySelector('.chat-offline').hidden=false
     return
    }
    return openPortal(portal,app.modal,app.notify)
   case 'official':return openPortal(a.urlOficial,app.modal,app.notify)
   case 'notice':return openPortal(active().find(n=>String(n.id)===id)?.urlOficial,app.modal,app.notify)
   case 'share':return shareNews(a,app.modal,app.notify)
   case 'topic':
    history.replaceState({...history.state,topic:id},'')
    update()
    return b.scrollIntoView({inline:'nearest',block:'nearest'})
   case 'plus':case 'minus':return app.font(key==='plus'?10:-10)
   case 'save':
    flip('n',id)
    app.notify(saved.has(id)?'Notícia salva com sucesso.':'Notícia removida das salvas.',saved.has(id)?null:()=>{if(!saved.has(id))flip('n',id);app.refresh()})
    b.setAttribute('aria-pressed',saved.has(id))
    b.innerHTML=icon('bookmark')+(saved.has(id)?'Salva':'Salvar')
    return
   case 'mark':app.mark(id);return app.refresh()
  }
 }
 return {home,hub,reader,update,chatReply,handle,
  read(id){if(get(id)){seen.add(id);save('readNews',[...seen])}},
  search(q){
   return shortcuts(items.filter(a=>matches(a,q)))+active().filter(a=>matches({...a,categoria:'Comunicados'},q))
    .map(a=>action('alerts',(a.demonstrativo?'Comunicado demonstrativo':'Comunicado')+' · '+a.titulo,'class="row"')).join('')
  },
  start(paused){carousel(document.querySelector('.spotlight'),paused,7000)}
 }
}
