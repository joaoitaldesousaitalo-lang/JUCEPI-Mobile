import {collections} from './favorites.js'
import {icon} from './navigation.js'
import {norm} from './base-indicadores.js'
import {stop,listenButton} from './leitura-voz.js'

export const button=(key,label,attrs='')=>`<button type="button" data-help="${key}" ${attrs}>${label}</button>`
export const address=u=>u.endereco+' · '+u.bairro+', '+u.municipio+' – '+(u.estado||'PI')+' · CEP '+u.cep
export const maps=u=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address(u).replaceAll(' · ',', '))
export const hours=c=>c.inicio.replace(':','h')+' às '+c.fim.replace(':','h')
export function directory(data,c){
 return data.map(u=>u.referencia?{...u,...c.sede,telefone:c.telefone,horario:hours(c),sede:true}:u)
  .sort((a,b)=>a.municipio.localeCompare(b.municipio,'pt-BR'))
}
export const mapBtn=u=>button('maps:'+u.id,icon('pin')+'Google Maps','class="btn"')
export function card(u){
 const saved=collections.u.has(u.id)
 return `<article class="user-card unit" id="unit-${u.id}">
 <div class="u-head"><small>${u.nome}</small>${button('star:'+u.id,icon('star'),'aria-label="Favoritar unidade de '+u.municipio+'" aria-pressed="'+saved+'"')}</div>
 <h3>${u.municipio}</h3><p>${address(u)}</p><p>${u.horario}${u.telefone?' · '+u.telefone:''}</p>
 <div class="user-actions">${mapBtn(u)}${button('address:'+u.id,'Copiar endereço')}${button('share:'+u.id,icon('share')+'Compartilhar')}${listenButton}${u.id===history.state.id?'':button('unit:'+u.id,'Ver unidade')}</div></article>`
}
export function unitsPage(units,id){
 const u=units.find(a=>a.id===id)
 if(u)return '<section>'+card(u)+'<p class="note">Fonte · JUCEPI. Verificação em '+u.verificado.split('-').reverse().join('/')+'.</p>'+button('external:fonte','Conferir no portal')+button('page:15','Todas as unidades')+'</section>'
 return `<div class="user-fields"><input type="search" id="unit-search" aria-label="Pesquisar município" placeholder="Pesquisar município"><select id="unit-sort" aria-label="Ordenar municípios"><option value="1">A a Z</option><option value="-1">Z a A</option></select></div>
 <div class="pills user-tabs" id="unit-filters">${['Todas','Sede','Interior'].map((name,i)=>button('filter:'+i,name,'aria-pressed="'+(!i)+'"')).join('')}</div>
 <p class="note">Horário habitual de atendimento, sujeito a feriados e alterações de expediente.</p>
 <p role="status" id="unit-count"></p><div class="user-grid" id="unit-list"></div>${button('external:fonte','Fonte · Endereços e horários da JUCEPI')}`
}
export function mountUnits(units){
 const search=document.querySelector('#unit-search')
 if(!search)return
 const sort=document.querySelector('#unit-sort'),filters=document.querySelector('#unit-filters')
 let mode=0
 function update(){
  stop()
  const list=units.filter(u=>(mode===0||(mode===1)===!!u.sede)&&norm(u.municipio).includes(norm(search.value)))
  if(sort.value==='-1')list.reverse()
  document.querySelector('#unit-count').textContent=list.length+' de '+units.length+' unidades'
  document.querySelector('#unit-list').innerHTML=list.map(card).join('')||'<p class="empty">Nenhuma unidade encontrada. Tente outro município ou filtro.</p>'
 }
 filters.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  mode=+b.dataset.help.split(':')[1]
  for(const el of filters.children)el.setAttribute('aria-pressed',el===b)
  update()
 }
 search.oninput=sort.onchange=update
 update()
}
