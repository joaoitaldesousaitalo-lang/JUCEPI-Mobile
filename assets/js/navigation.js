// Ícones de traço uniforme em uma grade de 24 unidades.
const paths={
 pin:'M12 22S4 14 4 9a8 8 0 1116 0c0 5-8 13-8 13ZM15 9a3 3 0 11-6 0 3 3 0 016 0',
 instagram:'M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 11-8 0 4 4 0 018 0M17.5 6.5v.3',
 mail:'M3 5h18v14H3ZM3 6l9 7 9-7',
 info:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M12 11v6m0-10v.3',
 alert:'M12 3 2 21h20ZM12 10v4m0 3v.2',
 tools:'M14 7l5-5a6 6 0 01-6 9L5 21l-3-3 9-9a6 6 0 015-7Z',
 update:'M20 10a8 8 0 10-1 7M20 4v6h-6',
 bookmark:'M5 3h14v18l-7-5-7 5Z',
 mic:'M9 5a3 3 0 016 0v7a3 3 0 01-6 0ZM5 11a7 7 0 0014 0M12 18v4M8 22h8',
 send:'M3 3l19 9-19 9 3-9ZM6 12h15',
 book:'M12 6Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',
 external:'M10 5H4v15h15v-6M14 3h7v7M21 3 10 14',
 share:'M8 12a3 3 0 11-6 0 3 3 0 016 0M21 5a3 3 0 11-6 0 3 3 0 016 0M21 19a3 3 0 11-6 0 3 3 0 016 0M8 11l7-5M8 13l7 5',
 home:'M3 10l9-8 9 8v11h-6v-7H9v7H3Z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
 bell:'M4 17q2-3 2-8a6 6 0 0112 0q0 5 2 8ZM10 21q2 2 4 0',
 more:'M4 12h.1M12 12h.1M20 12h.1',
 access:'M10 4a2 2 0 104 0 2 2 0 10-4 0M3 8q9 3 18 0M12 10v4m-5 8 5-8 5 8',
 search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0Zm-2 5 6 6',
 loja:'M4 11v10h16V11M2 8l2-5h16l2 5q0 6-5 3-5 3-10 0-5 3-5-3ZM9 21v-6h6v6',
 edit:'M11 4H4v16h16v-7M9 15l1-4 9-9 3 3-9 9Z',
 down:'M12 2v12m-5-5 5 5 5-5M3 15v6h18v-6',
 doc:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h4',
 coin:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M15 8h-4a2 2 0 000 4h2a2 2 0 010 4H9m3-10v2m0 8v2',
 calendar:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18M9 15l2 2 4-4',
 phone:'M4 14v-3a8 8 0 0116 0v7q0 3-7 3M4 12h4v6H4ZM20 12h-4v6h4Z',
 right:'M9 6l6 6-6 6',arrow:'M3 12h17m-6-6 6 6-6 6',
 pause:'M9 6v12m6-12v12',play:'M7 4l12 8-12 8Z',close:'M5 5l14 14M19 5 5 19',
 chart:'M4 20V10m7 10V4m7 16v-7',chat:'M21 11a9 9 0 01-13 8l-6 2 2-6a9 9 0 1117-4Z'
}
export const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k==='more'?4:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
export const pages=['Início','Serviços','Favoritos','Avisos','Mais']
export const nav=i=>pages.map((p,j)=>`<button data-go="p${j}" ${i===j?'aria-current="page"':''}>${icon(['home','grid','star','bell','more'][j])}${p}</button>`).join('')
export function carousel(el,paused,delay=6000){
 if(!el)return
 let interacting=false
 const news=el.classList.contains('spotlight')
 if(news){
  el.onpointerenter=e=>{if(e.pointerType==='mouse')interacting=true}
  el.onpointerleave=()=>interacting=false
  el.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    show(n+(e.key==='ArrowLeft'?-1:1))
   }
  }
  el.querySelector('.prev').onclick=()=>show(n-1)
  el.querySelector('.next').onclick=()=>show(n+1)
 }
 let n=0,x,timer
 const slides=[...el.querySelectorAll('article')]
 const dots=[...el.querySelectorAll('.dot')]
 function show(i){
  n=(i+slides.length)%slides.length
  slides.forEach((s,j)=>{
   s.hidden=n!==j
   dots[j].setAttribute('aria-pressed',n===j)
  })
  clearTimeout(timer)
  if(!paused)timer=setTimeout(()=>{
   if(!el.isConnected)return
   const rect=el.getBoundingClientRect()
   const idle=document.hidden||interacting||x!==undefined||rect.bottom<=0||rect.top>=innerHeight||el.querySelector('article :focus')||document.querySelector('dialog[open]')
   show(idle?n:n+1)
  },delay)
 }
 const toggle=el.querySelector('.toggle')
 function refresh(){
  toggle.innerHTML=icon(paused?'play':'pause')
  toggle.setAttribute('aria-label',paused?'Reproduzir':'Pausar')
  show(n)
 }
 toggle.onclick=()=>{paused=!paused;refresh()}
 dots.forEach((d,i)=>d.onclick=()=>show(i))
 el.onpointerdown=e=>{x=e.clientX;if(!e.target.closest('button'))el.setPointerCapture(e.pointerId)}
 el.onpointercancel=el.onlostpointercapture=()=>{x=undefined}
 el.onpointerup=e=>{
  const delta=x-e.clientX
  x=undefined
  if(Math.abs(delta)>45)show(n+Math.sign(delta))
 }
 refresh()
}

