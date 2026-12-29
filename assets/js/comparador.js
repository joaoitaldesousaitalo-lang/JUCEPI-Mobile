import {btn,fmt,labels,select} from './base-indicadores.js'
export function comparison(rows){
 return '<div class="scroll-table" tabindex="0"><table><caption>Comparação municipal · ★ melhor valor entre os selecionados</caption><thead><tr><th>Indicador</th>'+rows.map(r=>'<th>'+r.name+'</th>').join('')+'</tr></thead><tbody>'+
 ['open','closed','balance','growth','hours','sector'].map(k=>{
  const nums=rows.map(r=>r[k]).filter(Number.isFinite)
  const best=['hours','closed'].includes(k)?Math.min(...nums):Math.max(...nums)
  return '<tr><th>'+(labels[k]||'Setor predominante')+'</th>'+rows.map(r=>'<td>'+(r[k]===best?'<strong>★ </strong>':'')+(k==='sector'?r.sector:fmt(r[k],k))+'</td>').join('')+'</tr>'
 }).join('')+'</tbody></table></div>'
}
export function comparator(all,ids,selected){
 return '<section class="pi-box"><h2>Comparar municípios</h2><p>Escolha de dois a quatro municípios. Os seletores substituem o filtro municipal.</p><div class="pi-fields">'+
 Array.from({length:Math.min(4,ids.length+1)},(_,i)=>'<div>'+select('pick'+i,'Município '+(i+1),[['','Selecionar'],...all.filter(r=>!ids.includes(r.id)||ids[i]===r.id).map(r=>[r.id,r.name])],ids[i])+(ids[i]?btn('remove:'+i,'Remover'):'')+'</div>').join('')+'</div>'+
 btn('resetCompare','Limpar comparação')+(selected.length>=2?comparison(selected):'<p>Selecione pelo menos dois municípios para gerar os resultados.</p>')+'</section>'
}
