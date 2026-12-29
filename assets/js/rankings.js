import {labels,change,fmt,norm,btn,select,ordered} from './base-indicadores.js'
import {collections,flip} from './favorites.js'
import {icon} from './navigation.js'
const stars=collections.m
export const favorite=id=>flip('m',id)
export const star=r=>btn('star:'+r.id,icon('star'),'aria-label="Favoritar '+r.name+'" aria-pressed="'+stars.has(r.id)+'"')
export const medal=n=>n>3?n+'º':`<svg aria-hidden="true" viewBox="0 0 32 40"><path d="M6 22v17l10-5 10 5V22" fill="#1479d1"/><circle cx="16" cy="15" r="15" fill="${['#fed56b','#d2ddea','#edb38c'][n-1]}"/><text x="16" y="21" font-size="17" text-anchor="middle" fill="#162c48">${n}</text></svg>`
export function listHead(rank,state,options){
 return '<section class="pi-box"><h2>'+(rank?'Rankings Empresariais':'Consulta municipal')+'</h2>'+
 (rank?'<p>Indicadores econômicos simulados. O ranking institucional está nos painéis externos.</p>':'')+
 '<div class="pi-fields"><label>Buscar município<input type="search" id="cityQuery" placeholder="Nome ou código IBGE"></label>'+
 (rank?select('rank','Indicador',options.map(x=>[x.key,x.title]),state.rank)+select('direction','Ordenação',[['best','Melhores primeiro'],['reverse','Inverter posições']],state.direction):
 select('sort','Ordenação',[['name','Ordem alfabética'],['stars','Apenas favoritos'],...Object.entries(labels).filter(([k])=>k!=='cities')],state.sort))+'</div><div id="municipal"></div></section>'
}
export function list(rows,rank,state,query){
 const k=rank?state.rank:state.sort
 const metric=labels[k]?k:'open'
 const sorted=labels[k]?ordered(rows,k,k==='hours'):rows.filter(r=>k!=='stars'||stars.has(r.id))
 const matches=sorted.map((r,i)=>({r,pos:i+1})).filter(({r})=>norm(r.name+' '+r.id).includes(norm(query)))
 if(rank&&state.direction==='reverse')matches.reverse()
 return '<p role="status">'+matches.length+' resultados · '+labels[metric]+'</p>'+matches.slice(0,state.limit).map(({r,pos})=>
 `<div class="pi-town ${rank&&pos<=3?'podium':''}">
 ${rank?'<b aria-label="Posição '+pos+'">'+medal(pos)+'</b>':star(r)}
 <div><strong>${r.name}</strong><small>IBGE ${r.id}</small></div>
 <div><strong>${fmt(r[metric],metric)}</strong>${rank?'<small>Variação: '+fmt(change(r[metric],r.prev?.[metric]),'growth')+'</small>':''}</div>
 ${btn('town:'+r.id,'Ver detalhes')}</div>`).join('')+
 (matches.length>state.limit?btn('more','Carregar mais'):'')+(!matches.length&&k==='growth'?' Sem base de comparação ou nenhum resultado.':'')
}
