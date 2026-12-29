import {icon} from './navigation.js'
import {favorites,read,save} from './favorites.js'

// Lista fechada, independente dos endereços do catálogo.
const approved=new Set([
  "https://portal.pi.gov.br/jucepi/abertura-alteracao-e-baixa-de-empresa/",
  "https://portal.pi.gov.br/jucepi/certidoes/",
  "https://portal.pi.gov.br/jucepi/tabela-de-precos/",
  "https://portal.pi.gov.br/jucepi/manuais-de-servicos/",
  "https://portal.pi.gov.br/jucepi/perguntas-frequentes/",
  "https://portal.pi.gov.br/jucepi/endereco-e-horario-de-atendimento/",
  "https://portal.pi.gov.br/jucepi/autenticacao-de-livros/",
  "https://portal.pi.gov.br/jucepi/atualizacao-cadastral-de-mei/",
  "https://portal.pi.gov.br/jucepi/legislacao/",
  "https://portal.pi.gov.br/jucepi/documentos/",
  "https://portal.pi.gov.br/jucepi/ouvidoria/",
  "https://www.jucepi.pi.gov.br/",
  "https://www.piauidigital.pi.gov.br/",
  "https://cnae.ibge.gov.br/",
  "https://painelempresarial.jucepi.pi.gov.br/"
])
export const allowed=s=>s.status==='disponível' && approved.has(s.url)
export const categories=['Todos','Empresas','Documentos','Consultas','Atendimento','Informações','Favoritos']
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function filter(list,q,cat='Todos'){
 const words=normalize(q).split(/\s+/)
 return list.filter(s=>{
  const haystack=normalize([s.name,s.category,s.description,s.tags].join(' '))
  return (cat==='Todos'||cat===s.category||(cat==='Favoritos'&&favorites.has(s.id)))&&words.every(w=>haystack.includes(w))
 })
}
export const search=`<div class="search">${icon('search')}<input type="search" aria-label="Pesquisar serviços" placeholder="Qual serviço você procura?"><button data-go="clear" aria-label="Limpar pesquisa">${icon('close')}</button><div id="results" aria-live="polite"></div></div>`
const empty='<div class="empty">'+icon('search')+'<h3>Nenhum serviço encontrado</h3>Experimente outro termo ou filtro.</div>'
export const cards=list=>list.length?list.map(s=>`<button class="service" data-go="s${s.id}"><i>${icon(s.icon)}</i>${s.name}${(s.id==='cert'?[3,9,10].some(id=>favorites.has(id)):favorites.has(s.id))?'<span class="pin" aria-label="Favorito">★</span>':''}</button>`).join(''):empty
export const favorite=s=>`<button class="save" data-go="f${s.id}" aria-label="Favorito · ${s.name}" aria-pressed="${favorites.has(s.id)}">${icon('star')}</button>`
export const tiles=list=>list.length?'<div class="tiles">'+list.map(s=>`
 <article class="tile">
 <button data-go="s${s.id}"><span class="kind">${icon(s.icon)}${s.category}</span>
 <strong>${s.name}</strong><span>${s.description}</span>
 <span class="destination">${icon('external')}${s.access==='direto'?'Serviço oficial':s.access==='geral'?'Orientação geral':'Orientações oficiais'}</span></button>
 ${favorite(s)}</article>`).join('')+'</div>':empty
export const byId=(list,id)=>list.find(s=>s.id===id)
export const back='<button data-go="return" class="return">'+icon('arrow')+'Voltar</button>'
export function detail(s,list){
 const direct=s.access==='direto'
 return `<section class="detail"><div class="sheet"><span class="kind">${icon(s.icon)}${s.category}</span>
 <h2>${s.name}</h2><p>${s.description}</p>
 <div class="tools">${favorite(s)}<button data-go="share">${icon('share')}Compartilhar</button></div>
 <h3>Sobre o serviço</h3><p>${s.about} ${direct?'O acesso é feito no ambiente oficial.':'A página de orientação explica onde buscar informações sobre este serviço.'}</p>
 <h3>Como acessar</h3><p>${s.guidance}</p>
 <h3>Informações importantes</h3><p>${s.access==='geral'?'Orientação geral no portal institucional. O endereço específico ainda não foi confirmado. ':''}O protótipo não recebe solicitações nem credenciais. Confira as informações atualizadas no site de destino.</p>
 <button class="btn" data-go="external" ${allowed(s)?'':'disabled'}>${allowed(s)?direct?'Acessar serviço oficial':'Consultar orientações oficiais':'Indisponível'}${icon('external')}</button>
 </div><aside><h2>Serviços relacionados</h2>${tiles(list.filter(t=>t.category===s.category&&t!==s).slice(0,3))}</aside></section>`
}
export async function share(s,notify,modal){
 if(!allowed(s))return notify('Endereço indisponível')
 if(navigator.share){
  try{
   await navigator.share({title:s.name,text:s.name+' — '+s.description,url:s.url})
   return notify('Compartilhamento concluído')
  }catch(e){if(e.name==='AbortError')return}
 }
 modal('Compartilhar',`<p>${s.name}</p><input readonly aria-label="Link oficial" value="${s.url}"><button class="btn" data-go="copy">Copiar link</button>`)
}
