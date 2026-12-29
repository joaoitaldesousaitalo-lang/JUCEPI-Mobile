import {icon} from './navigation.js'
import {ordered,fmt} from './base-indicadores.js'
import {paths} from './mapa-piaui.js'
import {date} from './notifications.js'
import {stop} from './leitura-voz.js'

const steps=[
 ['JUCEPI Mobile','A Junta na Palma da Sua Mão','O cidadão encontra serviços, notícias e canais de atendimento em um só lugar.'],
 ['Central de Serviços','Do primeiro registro à consulta','A pesquisa encontra orientações. A estrela guarda o serviço, e o cidadão decide quando abrir o sistema oficial.'],
 ['Assistente virtual Juci','Uma pergunta, uma orientação','A Juci usa respostas locais. Ela orienta o cidadão sem pedir documentos, senhas ou dados pessoais.'],
 ['Notícias institucionais','Informação com origem identificada','O leitor pode filtrar, salvar e compartilhar notícias e conferir a publicação no portal da Junta.'],
 ['Piauí em Números','Uma visão do registro empresarial','Os filtros permitem explorar períodos, setores e portes. Os valores abaixo são simulados.'],
 ['Mapa dos municípios','O território em perspectiva','No painel interativo, a pesquisa por município oferece uma alternativa à seleção direta no mapa.'],
 ['Rankings','Uma comparação entre municípios','O ranking pode ser ordenado por diferentes indicadores. Estes exemplos não representam o desempenho oficial.'],
 ['Central de Atendimento','Canais e unidades da Junta','O cidadão pode consultar horários e endereços offline. Mapas e portais externos precisam de internet.'],
 ['Acessibilidade','Cada pessoa escolhe como navegar','As preferências ficam no dispositivo. A leitura em português depende das vozes do navegador.'],
 ['Instalação no celular','Acesso pela tela inicial','Abra o aplicativo em uma conexão segura. A opção de instalação depende do aparelho e do navegador.']
]
const row=(symbol,title,detail)=>'<div class="tour-row">'+icon(symbol)+'<div><strong>'+title+'</strong><p>'+detail+'</p></div></div>'
export const installGuide=()=>row('grid','Android','No menu do navegador, escolha Instalar aplicativo ou Adicionar à tela inicial.')+row('share','iPhone','No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.')+row('down','Computador','Procure a opção de instalação na barra de endereço ou no menu do navegador.')
export function presentation({services,articles,dashboard,support,contacts,chat}){
 const panel=document.querySelector('#tour')
 const body=panel.querySelector('.tour-body')
 const next=panel.querySelector('[data-tour=next]')
 const prev=panel.querySelector('[data-tour=prev]')
 const full=panel.querySelector('[data-tour=full]')
 const model=dashboard?.initial,year=dashboard?.defaults.year
 const news=articles.filter(a=>a.ativo).sort((a,b)=>b.dataPublicacao.localeCompare(a.dataPublicacao))[0]
 let index=0,ownsScreen=false,opener
 function preview(){
  if(!model&&[4,5,6].includes(index))return 'Indicadores indisponíveis nesta sessão. Continue para o atendimento.'
  const reference='<small>Simulação local · '+year+'</small>'
  switch(index){
   case 0:return '<img class="tour-art" alt="" src="assets/imagens/0.svg">'+row('home',contacts.nome,'Serviços e informações do registro empresarial no Piauí')
   case 1:return services.slice(0,3).map(s=>row(s.icon,s.name,s.description)).join('')
   case 2:return chat?'<img class="tour-avatar" alt="" src="assets/imagens/juci-avatar.svg"><p class="tour-question">Como chegar na sede?</p>'+row('pin','Juci · exemplo de resposta',support.reply('Como chegar na sede?')[0]):'A assistente está indisponível nesta sessão.'
   case 3:return news?'<img class="tour-art" src="'+news.imagem+'" alt="'+news.textoAlternativo+'">'+row('book',news.titulo,date(news.dataPublicacao)+' · '+news.fonte):'Nenhuma notícia disponível.'
   case 4:return reference+[['loja','Empresas abertas','open'],['down','Empresas encerradas','closed'],['chart','Saldo empresarial','balance']].map(([s,t,k])=>row(s,fmt(model.total[k]),t)).join('')
   case 5:return '<div class="tour-map" role="status">Carregando mapa…</div><small>Malha municipal · IBGE 2025</small>'
   case 6:return reference+ordered(model.all,'open').slice(0,3).map((r,i)=>row('chart',(i+1)+'º · '+r.name,fmt(r.open)+' aberturas')).join('')
   case 7:return row('pin',support.units.length+' unidades cadastradas','Sede e interior')+row('phone','Telefone principal',contacts.telefone)+row('mail','E-mail',contacts.email)
   case 8:return row('access','Tamanho do texto','Letras maiores e mais espaço entre linhas')+row('grid','Alto contraste','Destaque de links e ampliação das áreas de toque')+row('play','Ouvir texto','Pausar, continuar e ajustar a velocidade')
   case 9:return installGuide()
  }
 }
 function show(){
  const [name,title,description]=steps[index]
  panel.querySelector('progress').value=index+1
  panel.querySelector('.tour-count').textContent=(index+1)+' de '+steps.length
  body.innerHTML='<section><strong>'+name+'</strong><h2 id="tour-title" tabindex="-1">'+title+'</h2><p>'+description+'</p></section><div class="tour-preview">'+preview()+'</div>'
  body.scrollTop=0
  prev.disabled=!index
  next.textContent=index===steps.length-1?'Concluir':'Próximo'
  body.querySelector('h2').focus({preventScroll:true})
  const target=body.querySelector('.tour-map')
  if(target)paths().then(shapes=>{
   if(!target.isConnected)return
   target.innerHTML='<svg role="img" aria-label="Piauí, '+shapes.length+' municípios" viewBox="0 0 '+shapes.width+' 1000"><path fill="currentColor" stroke="var(--paper)" stroke-width="1.4" d="'+shapes.map(s=>s.d).join('')+'"/></svg><b>'+shapes.length+' municípios</b>'
  }).catch(()=>{target.textContent='Malha municipal indisponível nesta sessão.'})
 }
 full.hidden=!document.fullscreenEnabled
 function sync(){full.textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia'}
 document.addEventListener('fullscreenchange',sync)
 function end(){
  if(ownsScreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  ownsScreen=false
  panel.close()
  body.replaceChildren()
  const origin=opener?.isConnected&&opener.matches('button')?opener:document.querySelector('[data-go=m7],[data-user=about]')
  origin?.focus()
 }
 panel.oncancel=e=>{e.preventDefault();end()}
 panel.onclick=async e=>{
  const key=e.target.closest('button')?.dataset.tour
  if(key==='exit'||(key==='next'&&index===steps.length-1))return end()
  if(key==='full'){
   try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else{await document.documentElement.requestFullscreen();ownsScreen=true}
   }catch{panel.querySelector('.tour-error').textContent='Tela cheia indisponível.'}
  }
  if(key==='next'||key==='prev'){index+=key==='next'?1:-1;show()}
 }
 return source=>{opener=source;stop();index=0;sync();panel.querySelector('.tour-error').textContent='';panel.showModal();show()}
}
