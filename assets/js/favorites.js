import {bucket,read,save} from './storage.js'
import {activities} from './history.js'
import {icon} from './navigation.js'
import {fmt,labels,norm} from './base-indicadores.js'
export {read,save}
export const favorites=bucket('favorites')
export const collections={s:favorites,n:bucket('savedNews'),m:bucket('municipios'),i:bucket('indicators'),u:bucket('units')}
if(favorites.delete(6)){favorites.add(7);save('favorites',[...favorites])}
const keys={s:'favorites',n:'savedNews',m:'municipios',i:'indicators',u:'units'}
export const kinds={all:'Todos',s:'Serviços',n:'Notícias',m:'Municípios',i:'Indicadores',u:'Unidades'}
export const action=(cmd,text,attrs='')=>`<button type="button" data-user="${cmd}" ${attrs}>${text}</button>`
export function flip(kind,id){
 const set=collections[kind],key=kind+'-'+id
 const dates=read('added',{})
 if(set.has(id)){
  set.delete(id)
  delete dates[key]
 }else{
  set.add(id)
  dates[key]=Date.now()
 }
 save('added',dates)
 save(keys[kind],[...set])
 return set.has(id)
}
export function toggle(id){return flip('s',id)}
export function arrows(type,id,index,length){
 return '<div class="moves">'+action(type+':'+id+':-1','↑','aria-label="Mover para cima" '+(!index?'disabled':''))+action(type+':'+id+':1','↓','aria-label="Mover para baixo" '+(index===length-1?'disabled':''))+'</div>'
}
export function move(arr,from,to){
 if(from>=0&&to>=0&&to<arr.length)arr.splice(to,0,...arr.splice(from,1))
 return arr
}
export function library(services,articles,dashboard,units=[]){
 const total=dashboard?.initial.total
 const period=dashboard?.defaults.year+' · Dados demonstrativos'
 const all=[
  ...services.map(s=>({kind:'s',id:s.id,title:s.name,desc:s.description,icon:s.icon})),
  ...articles.filter(n=>n.ativo).map(n=>({kind:'n',id:n.id,title:n.titulo,desc:n.categoria+' · '+n.dataPublicacao.split('-').reverse().join('/'),icon:'doc'})),
  ...(dashboard?.initial.all||[]).map(m=>({kind:'m',id:m.id,title:m.name,desc:period+' · IBGE '+m.id,icon:'home',numbers:[['Abertas',m.open],['Encerradas',m.closed],['Saldo',m.balance],['Crescimento',m.growth,'growth']]})),
  ...units.map(u=>({kind:'u',id:u.id,title:u.municipio,desc:u.nome+' · '+u.endereco+' · '+u.horario,icon:'pin'})),
  ...(total?Object.keys(labels).map(k=>({kind:'i',id:k,title:labels[k],icon:'chart',desc:period+' · '+fmt(total[k],k)})):[])
 ]
 const items=new Map(all.map(a=>[a.kind+'-'+a.id,a]))
 const has=k=>{const a=items.get(k);return a&&collections[a.kind].has(a.id)}
 const pinned=bucket('pinned')
 let tab='all',sort='manual',query=''
 function ordered(){
  const order=read('ordering',[]),dates=read('added',{})
  const pos=k=>order.includes(k)?order.indexOf(k):Infinity
  return [...items.keys()].filter(has).sort((a,b)=>Number(pinned.has(b))-Number(pinned.has(a))||
   (sort==='az'?items.get(a).title.localeCompare(items.get(b).title,'pt-BR'):sort==='manual'?pos(a)-pos(b):0)||
   (Number(dates[b])||0)-(Number(dates[a])||0))
 }
 function card(k,index,length,hist){
  const a=items.get(k)
  return `<article class="user-card">
   <div class="u-head"><span>${icon(a.icon)}${kinds[a.kind]}</span>${hist?'':action('pin:'+k,pinned.has(k)?'Fixado':'Fixar','aria-pressed="'+pinned.has(k)+'"')}</div>
   <h3>${a.title}</h3><p>${a.desc}</p>
   ${a.numbers?'<div class="city-values">'+a.numbers.map(([name,n,unit])=>'<span>'+name+'<b>'+fmt(n,unit)+'</b></span>').join('')+'</div>':''}
   ${hist?'<small>'+ (hist.date?new Date(hist.date).toLocaleString('pt-BR'):'Acesso anterior à atualização')+'</small>':''}
   <div class="user-actions">${action('open:'+k,a.kind==='m'?'Ver detalhes':a.kind==='n'?'Ler notícia':'Abrir','class="btn"')}
   ${a.kind==='m'?action('compare:'+a.id,'Comparar'):''}
   ${action('fav:'+k,has(k)?'Remover dos favoritos':'Favoritar')}
   ${hist?action('forget:'+k,'Remover do histórico'):sort==='manual'&&!query?arrows('reorder',k,index,length):''}</div></article>`
 }
 const subset=()=>ordered().filter(k=>(tab==='all'||k.startsWith(tab+'-'))&&norm(items.get(k).title).includes(norm(query)))
 function body(){
  const list=subset()
  if(list.length)return list.map((k,i)=>card(k,i,list.length)).join('')
  const empty={u:'Marque uma unidade de atendimento com a estrela para guardá-la aqui.',all:'Salve serviços, notícias, municípios ou indicadores para encontrá-los aqui.',s:'Você ainda não possui serviços favoritos. Salve os que mais utiliza.',n:'Você ainda não salvou notícias para ler depois.',m:'Marque a estrela ao lado do município para guardá-lo aqui.',i:'Escolha um indicador na visão geral e toque na estrela.'}
  return '<div class="empty">'+(query?'Nenhum favorito encontrado.':'<p>'+empty[tab]+'</p>'+action('explore:'+tab,'Explorar '+(tab==='all'?'serviços':kinds[tab].toLowerCase()),'class="btn"'))+'</div>'
 }
 function page(kind){
  if(kind!==undefined&&kind!==tab){tab=kind;query=''}
  const list=ordered()
  return '<div class="pills user-tabs">'+Object.entries(kinds).map(([k,name])=>action('tab:'+k,name+' ('+list.filter(x=>k==='all'||x.startsWith(k+'-')).length+')','aria-pressed="'+(k===tab)+'"')).join('')+'</div>'+
   '<div class="user-fields"><input id="fav-query" type="search" placeholder="Pesquisar favoritos" aria-label="Pesquisar favoritos"><select id="fav-sort" aria-label="Ordenar favoritos">'+[['manual','Ordem personalizada'],['az','Nome · A a Z'],['date','Inclusão mais recente']].map(([v,t])=>'<option value="'+v+'" '+(sort===v?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div id="fav-body" class="user-grid">'+body()+'</div>'
 }
 function mount(){
  const q=document.querySelector('#fav-query')
  if(!q)return
  q.value=query
  q.oninput=()=>{query=q.value;document.querySelector('#fav-body').innerHTML=body()}
  document.querySelector('#fav-sort').onchange=e=>{sort=e.target.value;document.querySelector('#fav-body').innerHTML=body()}
  document.querySelector('.user-tabs [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
 }
 return {items,has,ordered,body,page,mount,
  pin(k){if(pinned.has(k))pinned.delete(k);else pinned.add(k);save('pinned',[...pinned])},
  reorder(k,step){
   const list=ordered(),filtered=subset(),target=filtered[filtered.indexOf(k)+step]
   if(!target)return
   if(pinned.has(target))pinned.add(k);else pinned.delete(k)
   save('pinned',[...pinned])
   save('ordering',move(list,list.indexOf(k),list.indexOf(target)))
  },
  history(){
   const list=activities().filter(a=>items.has(a.id))
   return '<div class="user-actions">'+action('tracking',read('tracking',true)?'Desativar histórico':'Ativar histórico')+action('confirm:history','Limpar histórico')+'</div><div class="user-grid">'+(list.map(a=>card(a.id,0,0,a)).join('')||'<p class="empty">Nenhum acesso registrado.</p>')+'</div>'
  }
 }
}
