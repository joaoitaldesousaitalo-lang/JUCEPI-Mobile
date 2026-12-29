// Uma célula por combinação exclusiva de município, mês, setor e porte.
export const labels={open:'Empresas abertas',closed:'Empresas encerradas',balance:'Saldo empresarial',cities:'Municípios',hours:'Tempo médio de abertura',growth:'Crescimento das aberturas'}
export const months='Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split(' ')
export const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export const fmt=(v,k='')=>Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:2})+({hours:' h',growth:'%'}[k]||''):'Sem base de comparação'
export const change=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b!==0?(a-b)*100/b:null
export const btn=(key,label,attrs='')=>`<button type="button" data-pi="${key}" ${attrs}>${label}</button>`
export const select=(key,label,values,value)=>`<label>${label}<select data-field="${key}">${values.map(([k,t])=>`<option value="${k}" ${String(k)===String(value)?'selected':''}>${t}</option>`).join('')}</select></label>`
export const ordered=(rows,k,asc=false)=>rows.filter(r=>Number.isFinite(r[k])).sort((a,b)=>(asc?1:-1)*(a[k]-b[k])||a.name.localeCompare(b.name,'pt-BR'))
export const top=values=>values.indexOf(Math.max(...values))
const zeros=n=>Array(n).fill(0)
const blank=(d,m={})=>({...m,open:0,closed:0,valid:0,totalHours:0,sectors:zeros(d.sectors.length),sizes:zeros(d.sizes.length)})
function finish(row,d){
 row.balance=row.open-row.closed
 row.hours=row.valid?row.totalHours/row.valid:null
 row.sector=row.open?d.sectors[top(row.sectors)]:'Sem aberturas'
 return row
}
// Simulação reproduzível. Substitua esta função na importação de registros reais.
function generate(d,m,y,month,i,j){
 const seed=(Number(m.id)*73+y*113+month*47+i*31+j*53)%997
 const fraction=n=>((seed*n+17)%997)/997
 const base=d.volume[m.id]*d.weights[i]*d.shares[j]*d.season[month]/1e6
 const open=Math.floor(base*(1+(y-d.years[0])*.072)*(.7+fraction(43)*.6)+fraction(79))
 const closed=Math.floor(base*(.18+fraction(71)*.56)+fraction(97))
 const valid=open-Math.floor(open*fraction(37)*.08)
 return {open,closed,valid,totalHours:valid*(6+Number(m.id)%27+fraction(23)*13)}
}
export function createModel(d,cities){
 const cache=new Map()
 function period(year,month,sector,size){
  if(!d.years.includes(year))return null
  const key=[year,month,sector,size].join('/')
  if(cache.has(key))return cache.get(key)
  const rows=cities.map(m=>{
   const r=blank(d,m)
   r.months=d.season.map((_,n)=>{
    const t={open:0,closed:0}
    if(!month||month===n+1)d.sectors.forEach((s,i)=>{
     if(sector&&sector!==s)return
     d.sizes.forEach((p,j)=>{
      if(size&&size!==p)return
      const cell=generate(d,m,year,n,i,j)
      t.open+=cell.open;t.closed+=cell.closed
      r.valid+=cell.valid;r.totalHours+=cell.totalHours
      r.sectors[i]+=cell.open;r.sizes[j]+=cell.open
     })
    })
    r.open+=t.open;r.closed+=t.closed
    return {...t,balance:t.open-t.closed}
   })
   return finish(r,d)
  })
  if(cache.size>=15)cache.delete(cache.keys().next().value)
  cache.set(key,rows)
  return rows
 }
 function sum(rows){
  if(!rows)return null
  const r=blank(d)
  r.cities=rows.length
  r.months=d.season.map(()=>({open:0,closed:0,balance:0}))
  for(const a of rows){
   for(const k of ['open','closed','valid','totalHours'])r[k]+=a[k]
   for(const k of ['sizes','sectors'])a[k].forEach((v,i)=>r[k][i]+=v)
   a.months.forEach((t,i)=>{for(const k in t)r.months[i][k]+=t[k]})
  }
  return finish(r,d)
 }
 return f=>{
  const {year,month,sector,size,city}=f
  const annual=d.years.map(y=>period(y,month,sector,size))
  const previous=n=>{
   if(!month)return period(year-n,0,sector,size)
   const index=year*12+month-1-n
   return period(Math.floor(index/12),index%12+1,sector,size)
  }
  const now=annual[d.years.indexOf(year)],prev=previous(1),before=previous(2)
  const scoped=rows=>city?rows?.filter(m=>m.id===city):rows
  const join=(r,p,b)=>({...r,growth:change(r.open,p?.open),prev:p?{...p,growth:change(p.open,b?.open)}:null})
  const all=now.map((r,i)=>join(r,prev?.[i],before?.[i]))
  return {all,rows:scoped(all),total:join(sum(scoped(now)),sum(scoped(prev)),sum(scoped(before))),annual:annual.map(r=>sum(scoped(r)))}
 }
}
