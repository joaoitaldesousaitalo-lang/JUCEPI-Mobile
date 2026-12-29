import {button} from './unidades.js'
import {icon} from './navigation.js'
const official=(key,text)=>button('external:'+key,text+icon('external'),'class="row"')
export function about(info,c){
 return `<div class="institution">
 <section class="identity"><strong>${c.sigla}</strong><h2>${c.nome}</h2><span>CNPJ ${c.cnpj}</span></section>
 <section class="user-card"><h2>Apresentação</h2><p>${info.apresentacao}</p>
 <h2 id="history-line">História</h2><ol class="timeline">${info.marcos.map(([year,text])=>'<li><strong>'+year+'</strong><p>'+text+'</p></li>').join('')}</ol>
 ${official('historia','Fonte · História da JUCEPI')}</section>
 <section class="user-card">${[['Missão',info.missao],['Visão',info.visao],['Competências',info.competencias]].map(([t,p])=>'<h2>'+t+'</h2><p>'+p+'</p>').join('')}
 ${official('missaoFonte','Fonte · Missão, visão e competências')}</section>
 <section class="user-card"><h2>Contato</h2><p>${c.telefone} · ${c.email}</p>${button('page:14','Central de Atendimento','class="btn"')}${official('portal','Portal institucional')}</section></div>`
}
export function ombudsman(info){
 return '<section class="user-card"><h2>Escolha o tipo de manifestação</h2><p>Acesse o Fala.BR e escolha a modalidade na plataforma oficial. O aplicativo não recebe relatos nem documentos.</p>'+official('ouvidoria','Ouvidoria Setorial da JUCEPI')+'</section><div class="user-grid">'+Object.entries(info.manifestacoes).map(([title,desc])=>'<article class="user-card"><h3>'+title+'</h3><p>'+desc+'</p>'+official('fala','Abrir Fala.BR')+'</article>').join('')+'</div>'
}
export function social(c){
 return '<div class="user-grid">'+[['instagram','Instagram'],['facebook','Facebook'],['youtube','YouTube'],['linkedin','LinkedIn'],['whatsapp','WhatsApp'],['portal','Portal institucional']].filter(([k])=>c[k]).map(([k,title])=>'<article class="user-card">'+icon(k==='instagram'?'instagram':'external')+'<h3>'+title+'</h3><p>'+c[k]+'</p>'+official(k,'Acessar '+title)+'</article>').join('')+'</div>'+official('fonteInstagram','Fonte · Instagram indicado pela JUCEPI')
}
