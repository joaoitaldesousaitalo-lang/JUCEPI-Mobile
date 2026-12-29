import {labels,months,fmt,ordered,btn} from './base-indicadores.js'
const palette=['#1479D1','#DA4451','#109764','#9460da','#eb9b22','#418790']
const data=(list,keys)=>keys.map(k=>({label:labels[k],data:list.map(r=>r[k])}))
export function specs(model,d,f){
 const r=model.total,ten=ordered(model.rows,'open').slice(0,10)
 const selected=month=>!f.month||month===f.month-1
 return [
  ['Evolução empresarial','line',months.filter((_,i)=>selected(i)).map(x=>x.slice(0,3)),data(r.months.filter((_,i)=>selected(i)),['open','closed','balance'])],
  ['Municípios em destaque','horizontal',ten.map(x=>x.name),data(ten,['open'])],
  ['Aberturas por setor','doughnut',d.sectors,[{label:'Aberturas',data:r.sectors}]],
  ['Aberturas por porte','doughnut',d.sizes,[{label:'Aberturas',data:r.sizes}]],
  ['Comparativo anual','bar',d.years,data(model.annual,['open','closed'])]
 ]
}
export const compareSpec=rows=>['Comparativo municipal','bar',rows.map(r=>r.name),data(rows,['open','closed','balance'])]
export const chartBox=(spec,i)=>`<section class="pi-box graph ${spec[1]==='horizontal'?'ten-bars':''}"><h3>${spec[0]}</h3>
 <div class="plot"><canvas role="img" aria-label="${spec[0]}. Valores na tabela abaixo."></canvas></div>
 <div class="pi-actions">${btn('zoomchart:'+i,'Ampliar gráfico')}${btn('png:'+i,'PNG')}</div>
 <details><summary>Ver tabela acessível</summary>${chartTable(spec)}</details></section>`
function chartTable([title,,names,series]){
 return `<div class="scroll-table" tabindex="0"><table><caption>${title}</caption><thead><tr><th>Grupo</th>${series.map(s=>'<th>'+s.label+'</th>').join('')}</tr></thead><tbody>${names.map((n,i)=>'<tr><th>'+n+'</th>'+series.map(s=>'<td>'+fmt(s.data[i])+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
}
export function graph(canvas,[title,type,names,series],paper=false){
 const ring=type==='doughnut',horizontal=type==='horizontal'
 const high=!paper&&document.body.classList.contains('contrast')
 const color=paper?'#172B4D':getComputedStyle(document.body).color
 const colors=high?['#fff','#ff0','#0ff','#f6a','#9f9','#fa5']:palette
 const font={size:paper?15:Math.max(12,parseFloat(getComputedStyle(document.documentElement).fontSize)*.78)}
 const axis={grid:{color:paper?'#dde5ed':'#849bb530'},ticks:{color,font}}
 if(horizontal&&!paper&&canvas.parentElement)canvas.parentElement.style.height=Math.max(415,font.size*35)+'px'
 const axisNames=horizontal&&!paper?names.map(name=>name.split(' ').reduce((lines,w)=>{
  if((lines.at(-1)+' '+w).length>16)lines.push(w)
  else lines[lines.length-1]=(lines.at(-1)+' '+w).trim()
  return lines
 },[''])):names
 const datasets=series.map((s,i)=>({...s,borderColor:ring?color:colors[i],borderWidth:ring?1:2,backgroundColor:ring?colors:colors[i],borderRadius:type==='line'?0:5,tension:.2,pointStyle:['circle','triangle','rect'][i],borderDash:i===1?[5,3]:[]}))
 return new Chart(canvas,{type:horizontal?'bar':type,data:{labels:axisNames,datasets},options:{
  locale:'pt-BR',responsive:!paper,maintainAspectRatio:false,indexAxis:horizontal?'y':'x',
  animation:paper||document.body.classList.contains('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches?false:{duration:360},
  scales:ring?{}:{x:{...axis,beginAtZero:horizontal},y:{...axis,beginAtZero:!horizontal,ticks:{...axis.ticks,autoSkip:!horizontal}}},
  plugins:{legend:{position:'bottom',labels:{font,color,boxWidth:11,padding:12,usePointStyle:true}},
   tooltip:{callbacks:{label:c=>c.dataset.label+': '+fmt(c.raw)}}}
 }})
}
export function snapshot(spec,caption){
 const canvas=document.createElement('canvas')
 canvas.width=1100;canvas.height=520
 const chart=graph(canvas,spec,true)
 const img=document.createElement('canvas')
 img.width=1140;img.height=675
 const ctx=img.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,img.width,img.height)
 ctx.fillStyle='#003B73';ctx.font='bold 28px Arial';ctx.fillText('JUCEPI Mobile  •  '+spec[0],28,43,1080)
 ctx.font='20px Arial';ctx.fillText(caption,28,82,1080)
 ctx.drawImage(canvas,20,95)
 ctx.fillText('Dados demonstrativos para apresentação.  ·  Fonte empresarial: simulação local JUCEPI Mobile',28,648)
 chart.destroy()
 return img.toDataURL('image/png')
}
