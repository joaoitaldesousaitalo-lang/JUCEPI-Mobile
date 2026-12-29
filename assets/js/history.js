import {read,save} from './storage.js'
// A busca e os formulários nunca entram no registro.
export function activities(){
 return read('history',read('recent',[]).map(id=>({id:'s-'+id,date:null})))
  .filter(a=>a&&typeof a.id==='string'&&/^[snmiu]-[a-zA-Z0-9_-]+$/.test(a.id)).slice(0,30)
}
export function track(id){
 if(!read('tracking',true)||!id)return
 save('history',[{id,date:Date.now()},...activities().filter(a=>a.id!==id)].slice(0,30))
}
export function forget(id){
 save('history',id?activities().filter(a=>a.id!==id):[])
 save('recent',[])
}
