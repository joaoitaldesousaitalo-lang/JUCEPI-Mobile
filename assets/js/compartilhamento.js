// A lista editorial só pode direcionar para a seção oficial da Junta.
export const portal='https://portal.pi.gov.br/jucepi/category/noticias/'
export function approved(url){
 try{
  const u=new URL(url)
  return u.href===url&&u.origin==='https://portal.pi.gov.br'&&!u.username&&!u.password&&u.pathname.startsWith('/jucepi/')&&!u.search&&!u.hash
 }catch{return false}
}
export function openPortal(url,modal,notify){
 if(!approved(url))return notify('Endereço indisponível')
 if(!navigator.onLine)return notify('Conecte-se à internet para acessar o portal.')
 modal('Acesso externo','<p>Você será direcionado para um ambiente externo.</p><strong>portal.pi.gov.br</strong><p><a class="btn" rel="noopener noreferrer" target="_blank">Continuar</a></p>')
 const link=document.querySelector('dialog a')
 link.href=url
 link.onclick=e=>{
  if(!navigator.onLine){e.preventDefault();notify('Sem conexão')}
  link.closest('dialog').close()
 }
 link.closest('dialog').lastElementChild.textContent='Cancelar'
}
export function shareNews(item,modal,notify){
 const {titulo:title,resumo:text,urlOficial:url}=item
 if(!approved(url))return notify('Link indisponível')
 const body=encodeURIComponent([title,text,url].join('\n\n'))
 modal('Compartilhar notícia',`<div class="share-options">
 ${navigator.share?'<button class="btn" id="native">Compartilhar pelo dispositivo</button>':''}
 <a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${body}">WhatsApp</a>
 <a class="btn" href="mailto:?subject=${encodeURIComponent(title)}&body=${body}">E-mail</a>
 <input aria-label="Endereço oficial" readonly><button class="btn" data-go="copy">Copiar link</button><p role="status"></p></div>`)
 const panel=document.querySelector('.share-options')
 panel.querySelector('input').value=url
 const native=panel.querySelector('#native')
 if(native)native.onclick=async()=>{
  try{await navigator.share({title,text,url});panel.closest('dialog')?.close()}
  catch(e){if(e.name!=='AbortError')panel.querySelector('p').textContent='Escolha outra forma de compartilhar.'}
 }
 panel.querySelector('a').onclick=e=>{
  if(!navigator.onLine){e.preventDefault();panel.querySelector('p').textContent='Sem conexão com a internet.'}
 }
}
