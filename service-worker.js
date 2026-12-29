const namespace='jucepi-mobile:'+self.registration.scope+':'
const version=namespace+'v12.1'
const offline=new URL('offline.html',self.registration.scope).href
const files=['dados/contatos.json','dados/institucional.json','dados/unidades.json','dados/perguntas-frequentes.json','dados/notificacoes.json','assets/vendor/chart.umd.js','dados/municipios.json','dados/indicadores.json','dados/ranking.json','dados/piaui-municipios.geojson','./','index.html','manifest.json','dados/servicos.json','dados/noticias.json','dados/comunicados.json','dados/juci-conhecimento.json',
 ...['apresentacao.css','style.css','atendimento.css','acessibilidade.css','institucional.css','notifications.css','favorites.css','preferences.css','animations.css','responsive.css','central.css','indicadores.css','mapa.css','noticias.css','juci.css','inter.woff2'].map(f=>'assets/css/'+f),
 ...['apresentacao','atendimento','unidades','acessibilidade','institucional','leitura-voz','preferences','central','storage','history','personalization','indicadores','base-indicadores','graficos','rankings','comparador','mapa-piaui','navigation','services','favorites','notifications','noticias','compartilhamento','juci','juci-engine','app'].map(f=>'assets/js/'+f+'.js'),
 ...[0,1,2,'juci-avatar'].map(f=>'assets/imagens/'+f+'.svg'),
 'assets/icons/192.png','assets/icons/512.png'].map(f=>new URL(f,self.registration.scope).href)
const catalogue=new URL('dados/noticias.json',self.registration.scope).href
const folder=new URL('assets/imagens/noticias/',self.registration.scope).href
function localImage(url){
 return url.startsWith(folder)&&/^[a-z0-9_-]+\.(svg|webp|jpg|png)$/i.test(url.slice(folder.length))
}
// Busca as imagens indicadas pelo catálogo para permitir novas matérias sem editar o worker.
async function images(cache,entries){
 await Promise.allSettled(entries.map(async item=>{
  const url=new URL(item.imagem,self.registration.scope).href
  if(item.ativo&&localImage(url))await cache.add(url)
 }))
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll([...files,offline])
 await images(cache,await (await cache.match(catalogue)).json())
})()))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(namespace)&&k!==version).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 const navigation=r.mode==='navigate'
 const page=new URL(r.url)
 page.search=''
 page.hash=''
 if(!navigation&&!files.includes(r.url)&&!localImage(r.url))return
 const result=(async()=>{
  const cache=await caches.open(version)
  try{
   const response=await fetch(r,{cache:'no-cache'})
   if(!response.ok||response.redirected)throw Error()
   if(r.url.endsWith('/manifest.json')){
    const manifest=await response.clone().json()
    if(!manifest.start_url||!manifest.icons?.length)throw Error()
    await cache.put(r,response.clone())
   }else if(r.url.endsWith('.json')){
    const entries=await response.clone().json()
    if(r.url.endsWith('/indicadores.json')?!Array.isArray(entries.years):r.url.endsWith('/contatos.json')?!entries.sede:r.url.endsWith('/institucional.json')?!entries.marcos:!Array.isArray(entries))throw Error()
    if(r.url===catalogue)await images(cache,entries)
    await cache.put(r,response.clone())
   }else if(r.url.endsWith('.geojson')){
    if((await response.clone().json()).features?.length!==224)throw Error()
    await cache.put(r,response.clone())
   }else if(localImage(r.url))await cache.put(r,response.clone())
   return response
  }catch{
   const cached=await cache.match(navigation?page.href:r)
   if(cached)return cached
   if(navigation){
    const fallback=await cache.match(offline)
    if(fallback)return fallback
   }
   return new Response('Sem conexão. Tente novamente.',{status:503})
  }
 })()
 e.respondWith(result)
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 const id=event.notification.data?.id||'all'
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window'})
  const client=windows.find(c=>c.url.split(/[?#]/)[0]===self.registration.scope||c.url.split(/[?#]/)[0]===self.registration.scope+'index.html')
  if(client){await client.focus();client.postMessage({type:'jucepi-open',id})}
  else await self.clients.openWindow(self.registration.scope+'#aviso='+encodeURIComponent(id))
 })())
})
