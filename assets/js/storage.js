// Namespace por caminho, inclusive em origens com vários projetos GitHub Pages.
const scope=new URL('../../',import.meta.url).pathname
export const prefix='jucepi_mobile_'+encodeURIComponent(scope)+'_'
const legacy=['prefs','favorites','savedNews','municipios','readNews','seen','recent','votes','greeted']
const memory=new Map(),sets=new Map()
let temporary=false
function warn(){
 temporary=true
 const node=document.querySelector('#storage-warning')
 if(node){node.hidden=false;node.textContent='Armazenamento indisponível ou cheio. Alterações temporárias nesta aba.'}
}
function raw(key){
 if(memory.has(key))return memory.get(key)
 try{
  let value=localStorage.getItem(prefix+key)
  if(scope==='/'&&value===null&&legacy.includes(key)){
   value=localStorage.getItem('jucepi.'+key)
   if(value!==null){memory.set(key,value);localStorage.setItem(prefix+key,value)}
  }
  return value
 }catch{warn();return memory.get(key)}
}
export function read(key,fallback){
 try{
  const value=JSON.parse(raw(key)??'null')
  if(value===null||typeof value!==typeof fallback||Array.isArray(value)!==Array.isArray(fallback))return fallback
  return value
 }catch{return fallback}
}
export function save(key,value){
 const text=JSON.stringify(value)
 memory.set(key,text)
 try{localStorage.setItem(prefix+key,text)}catch{warn()}
}
export function bucket(key){
 if(!sets.has(key))sets.set(key,new Set(read(key,[])))
 return sets.get(key)
}
function sync(key){
 const set=sets.get(key)
 if(set){set.clear();read(key,[]).forEach(x=>set.add(x))}
}
export const groups={
 favorites:['favorites','savedNews','municipios','units','indicators','ordering','pinned','added'],
 visual:['prefs','layout','shortcuts','greeted'],
 history:['recent','history','tracking'],
 reading:['seen','readNews','inbox','baseline'],
 notifications:['channels','device'],
 feedback:['votes']
}
export function erase(group){
 const keys=group==='all'?Object.values(groups).flat():groups[group]
 for(const key of keys){
  memory.delete(key)
  try{
   if(scope==='/'&&legacy.includes(key))localStorage.removeItem('jucepi.'+key)
   localStorage.removeItem(prefix+key)
  }catch{warn();memory.set(key,'null')}
  sync(key)
 }
 if(group==='all')try{sessionStorage.removeItem(prefix+'splash')}catch{}
}
let timer
window.addEventListener('storage',e=>{
 if(!e.key?.startsWith(prefix))return
 const key=e.key.slice(prefix.length)
 memory.delete(key)
 sync(key)
 clearTimeout(timer)
 timer=setTimeout(()=>window.dispatchEvent(new Event('jucepi-sync')),80)
})
export const persistent=()=>!temporary
