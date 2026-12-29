import {btn,labels,fmt,norm,select} from './base-indicadores.js'
let geometry
export async function paths(){
 if(geometry)return geometry
 const res=await fetch('./dados/piaui-municipios.geojson')
 const {features}=await res.json()
 if(features.length!==224)throw Error('Malha incompleta')
 // Mercator esférica sobre coordenadas geográficas da malha do IBGE.
 const project=([x,y])=>[x,-180/Math.PI*Math.log(Math.tan(Math.PI/4+y*Math.PI/360))]
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
 const rings=features.map(f=>f.geometry.coordinates[0].map(p=>{
  const [x,y]=project(p)
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  return [x,y]
 }))
 const scale=960/(b-t)
 geometry=features.map(({id},i)=>{
  const points=rings[i].map(([x,y])=>[+((x-l)*scale+20).toFixed(2),+((y-t)*scale+20).toFixed(2)])
  return {id,d:'M'+points.join('L')+'Z'}
 })
 geometry.width=Math.ceil((r-l)*scale+40)
 return geometry
}
export function mapPanel(state){
 return `<section class="pi-box" id="territory"><h2>Mapa empresarial</h2>
 <p>Limites municipais · IBGE, 2025. Dados empresariais demonstrativos.</p>
 <div class="pi-fields"><label>Pesquisar município<input id="mapQuery" type="search" placeholder="Digite o nome"></label>
 ${select('indicator','Indicador',['open','closed','balance','growth'].map(k=>[k,labels[k]]),state.indicator)}</div>
 <div id="mapResults"></div>
 <div class="map-grid"><div class="map-view"><div id="mapCanvas">Carregando malha…</div>
 <div id="mapTools"><button aria-label="Aproximar">+</button><button aria-label="Afastar">−</button><button>Reposicionar</button><button>Tela cheia</button></div></div>
 <div><div id="legend"></div><div id="place" aria-live="polite">Selecione um município no mapa ou use a pesquisa.</div></div></div></section>`
}
export async function startMap(model,state){
 const host=document.querySelector('#territory')
 const area=host.querySelector('#mapCanvas')
 try{
 const shapes=await paths()
 if(!area.isConnected)return
 const k=state.indicator
 const names=new Map(model.all.map(r=>[r.id,r.name]))
 const index=new Map(model.rows.map(r=>[r.id,r]))
 const values=model.rows.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
 const diverge=['growth','balance'].includes(k)
 const colors=diverge?['#ae2843','#ed8f7c','#ecedef','#60b6ad','#007266']:['#d4e9ff','#94caf8','#489deb','#116bc0','#003b73']
 const median=arr=>arr[Math.floor(arr.length/2)]
 const limits=diverge?[median(values.filter(x=>x<0))??-1,0,0,median(values.filter(x=>x>0))??1]:[1,2,3,4].map(i=>values[Math.floor(values.length*i/5)]??0)
 const bucket=x=>diverge?(x===0?2:x<0?(x<limits[0]?0:1):x>limits[3]?4:3):limits.filter(v=>x>v).length
 const fill=x=>Number.isFinite(x)?colors[bucket(x)]:'#a6aeba'
 const legend=host.querySelector('#legend')
 legend.innerHTML='<strong>'+labels[k]+'</strong>'+colors.map((color,i)=>{
  const group=values.filter(x=>bucket(x)===i)
  if(!group.length)return ''
  return '<span><i style="background:'+color+'"></i>'+fmt(group[0],k)+(group.at(-1)!==group[0]?' a '+fmt(group.at(-1),k):'')+'</span>'
 }).join('')+'<span><i style="background:#a6aeba"></i>Sem dados no recorte</span>'
 const width=shapes.width
 area.innerHTML='<svg role="img" aria-label="Municípios do Piauí. Use a pesquisa para selecionar pelo teclado." viewBox="0 0 '+width+' 1000">'+shapes.map(p=>{
  const row=index.get(p.id)
  return '<path data-code="'+p.id+'" d="'+p.d+'" fill="'+fill(row?.[k])+'"><title>'+names.get(p.id)+' · '+(row?fmt(row[k],k):'Fora do filtro')+'</title></path>'
 }).join('')+'</svg>'
 const svg=area.firstChild
 let z=1,x=0,y=0,drag
 function view(){
  x=Math.max(0,Math.min(width-width/z,x));y=Math.max(0,Math.min(1000-1000/z,y))
  svg.setAttribute('viewBox',[x,y,width/z,1000/z].join(' '))
 }
 function zoom(factor){
  const old=z;z=Math.max(1,Math.min(14,z*factor))
  x+=width*(1/old-1/z)/2;y+=500*(1/old-1/z)
  view()
 }
 function choose(id,center=false){
  const town=index.get(id)
  if(!town)return
  state.place=id
  svg.querySelector('.chosen')?.classList.remove('chosen')
  const shape=svg.querySelector('[data-code="'+id+'"]')
  shape.classList.add('chosen')
  svg.append(shape)
  if(center){
   const box=shape.getBBox()
   z=4;x=box.x+box.width/2-width/8;y=box.y+box.height/2-125
   view()
  }
  if(innerWidth<720)host.querySelector('#place').scrollIntoView({block:'nearest'})
  host.querySelector('#place').innerHTML='<h3>'+town.name+'</h3>'+['open','closed','balance','growth'].map(key=>'<p>'+labels[key]+' <b>'+fmt(town[key],key)+'</b></p>').join('')+'<p>Setor predominante · '+town.sector+'</p>'+btn('town:'+id,'Ver detalhes')+btn('compare:'+id,'Comparar município')
 }
 if(index.has(state.place))choose(state.place)
 else if(index.size===1)choose(model.rows[0].id)
 const tools=host.querySelectorAll('#mapTools button')
 tools[0].onclick=()=>zoom(1.5);tools[1].onclick=()=>zoom(1/1.5)
 tools[2].onclick=()=>{z=1;view()}
 tools[3].onclick=()=>{tools[3].textContent=host.classList.toggle('map-full')?'Sair da tela cheia':'Tela cheia'}
 host.onkeydown=e=>{if(e.key==='Escape'&&host.classList.contains('map-full'))tools[3].click()}
 svg.onpointerdown=e=>{
  drag={x,y,px:e.clientX,py:e.clientY,id:e.target.dataset.code,scale:svg.getScreenCTM().a}
  svg.setPointerCapture(e.pointerId)
 }
 svg.onpointermove=e=>{
  if(!drag)return
  x=drag.x-(e.clientX-drag.px)/drag.scale;y=drag.y-(e.clientY-drag.py)/drag.scale;view()
 }
 svg.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag.px,e.clientY-drag.py)<6)choose(drag.id)
  drag=null
 }
 svg.onpointercancel=()=>drag=null
 const results=host.querySelector('#mapResults')
 host.querySelector('#mapQuery').oninput=e=>{
  const q=norm(e.target.value)
  const found=model.rows.filter(r=>norm(r.name).includes(q)).slice(0,6)
  results.innerHTML=q?found.map(r=>'<button data-place="'+r.id+'">'+r.name+'</button>').join('')||'Nenhum município no recorte.':''
 }
 results.onclick=e=>{if(e.target.dataset.place){choose(e.target.dataset.place,true);results.replaceChildren()}}
 }catch{area.innerHTML='Malha indisponível. '+btn('tab:1','Consultar lista municipal')}
}
