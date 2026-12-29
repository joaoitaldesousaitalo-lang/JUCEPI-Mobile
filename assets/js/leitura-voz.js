import {prefs,setPreference} from './preferences.js'
const synth=window.speechSynthesis
let current,container
window.addEventListener('pagehide',stop)
document.addEventListener('toggle',event=>{
 if(event.target.matches('details:not([open])')&&event.target.contains(container))stop()
},true)
export function stop(){
 if(current){current=null;synth.cancel()}
 if(container)container.remove()
 container=null
}
export const listenButton='<button class="listen" type="button" data-listen>Ouvir texto</button>'
export function reader(control){
 const block=control.closest('.bubble,details,.reader,.sheet,.institution,.unit,.user-card')
 if(!block)return
 stop()
 const panel=container=document.createElement('div')
 panel.className='voice-panel'
 control.after(panel)
 panel.innerHTML='<p role="status"></p>'
 const status=panel.firstChild
 if(!synth||!window.SpeechSynthesisUtterance){status.textContent='Leitura em voz alta indisponível neste navegador.';return}
 const voices=synth.getVoices()
 const voice=voices.find(v=>/^pt[-_]BR/i.test(v.lang))||voices.find(v=>/^pt/i.test(v.lang))
 if(!voice&&voices.length){status.textContent='Não foi encontrada uma voz em português. Verifique as vozes do dispositivo.';return}
 const text=block.querySelector('.speech')?.textContent||Array.from(block.querySelectorAll('h2,h3,summary,p:not([role]),li>strong')).map(e=>e.innerText.trim()).join('. ')
 panel.insertAdjacentHTML('beforeend','<label>Velocidade<select aria-label="Velocidade de leitura">'+[.75,1,1.25,1.5,2].map(v=>'<option value="'+v+'" '+(v===(prefs.rate||1)?'selected':'')+'>'+v.toLocaleString('pt-BR')+'×</option>').join('')+'</select></label><button>Pausar</button><button>Continuar</button><button>Parar</button>')
 const [pause,resume,end]=panel.querySelectorAll('button')
 function start(){
  const speech=new SpeechSynthesisUtterance(text)
  current=speech
  speech.lang=voice?.lang||'pt-BR'
  if(voice)speech.voice=voice
  speech.rate=prefs.rate||1
  speech.onend=()=>{if(current===speech)stop()}
  speech.onerror=()=>{if(current===speech)status.textContent='Não foi possível ler. Confira se há uma voz em português disponível.'}
  status.textContent=voice?'Leitura em andamento':'Vozes não informadas pelo navegador. Tentando português do Brasil.'
  synth.speak(speech)
 }
 panel.querySelector('select').onchange=e=>{setPreference('rate',Number(e.target.value));current=null;synth.cancel();start()}
 pause.onclick=()=>{synth.pause();status.textContent='Leitura pausada'}
 resume.onclick=()=>{synth.resume();status.textContent='Leitura em andamento'}
 end.onclick=()=>{stop();control.focus()}
 start()
}
export function attachReaders(){
 document.querySelectorAll('main .reader,main .detail>.sheet,main .institution,main .unit').forEach(el=>{
  if(!el.querySelector('[data-listen]'))el.insertAdjacentHTML('afterbegin',listenButton)
 })
}
