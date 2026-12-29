// Comparação local. Palavras curtas precisam coincidir exatamente.
const words=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .match(/[a-z0-9]+/g)?.filter(w=>!['a','as','o','os','de','da','do','um','uma','para','minha','meu','quero','como','preciso','por','favor','posso','na','no','e','qual','em','que','ao'].includes(w))||[]
function similar(a,b){
 if(a===b)return 1
 if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return 0
 let i=0
 while(a[i]===b[i])i++
 const rest=(x,n)=>x.slice(i+n)
 if(a.length===b.length)return rest(a,1)===rest(b,1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&rest(a,2)===rest(b,2)) ? 0.82 : 0
 return (a.length>b.length?rest(a,1)===rest(b,0):rest(b,1)===rest(a,0)) ? 0.82 : 0
}
export function createEngine(data){
 const patterns=data.map(item=>({...item,terms:[...item.keywords,...item.questions].map(words)}))
 return function recognize(text,last){
  const input=words(text)
  if(!input.length)return []
  if(last&&/^(e )?(isso|esse serviço|mais detalhes|mais informações|como faço|como acessar|onde acesso)[ ?!.]*$/i.test(text.trim()))return [last.id]
  const matches=[]
  for(const item of patterns){
   let score=0
   for(const phrase of item.terms){
    if(phrase.length===1&&['abrir','fechar','alterar'].includes(phrase[0])&&input.length>1&&!input.some(w=>/^(empres|cnpj|negocio|enderec|cadastro|socio)/.test(w)))continue
    if(!phrase.length||phrase.length>input.length)continue
    const hits=phrase.map(term=>Math.max(...input.map(w=>similar(term,w))))
    if(hits.includes(0))continue
    const value=hits.reduce((a,b)=>a+b,0)/hits.length
    if(value<1&&phrase.length===1&&input.length>4)continue
    score=Math.max(score,value*(1+0.36*(phrase.length-1))+(phrase.join(' ')===input.join(' ')?0.3:0))
   }
   if(score)matches.push({id:item.id,score:score+(last?.related.includes(item.id)?0.05:0)})
  }
  const ids=matches.sort((a,b)=>b.score-a.score).map(m=>m.id)
  if(input.includes('ou')&&ids.length>1){
   const choices=ids.filter(id=>!['oi','ajuda','identidade','certidao'].includes(id))
   if(choices.length>1)return choices.slice(0,4)
  }
  if(ids.includes('taxas')&&!input.includes('ou'))return ['taxas']
  const operations=ids.filter(id=>['abrir','baixar','alterar'].includes(id))
  if(operations.length>1)return operations
  const types=ids.filter(id=>['simples','especifica','teor'].includes(id))
  if(types.length)return types
  if(ids.includes('horario')&&ids.includes('local'))return ['horario','local']
  if(ids.includes('alterar')&&ids.includes('local'))return ['alterar']
  if(ids.includes('humano'))return ['humano']
  if(ids.includes('horario'))return ['horario']
  if(ids.includes('local')&&ids.includes('atendimento'))return ['local']
  const main=matches.filter(m=>!['oi','identidade','ajuda'].includes(m.id))
  if(!main.length)return ids.slice(0,1)
  return main.filter(m=>input.includes('ou')||main[0].score-m.score<0.14).slice(0,4).map(m=>m.id)
 }
}
