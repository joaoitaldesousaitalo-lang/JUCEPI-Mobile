import {read,save,erase,groups} from './storage.js'
import {action} from './favorites.js'
import {permission,version} from './notifications.js'
import {icon} from './navigation.js'

const scheme=matchMedia('(prefers-color-scheme:dark)')
export const prefs={}
export function loadPrefs(){
 for(const k in prefs)delete prefs[k]
 Object.assign(prefs,{size:100},read('prefs',{}))
 prefs.size=Math.max(90,Math.min(140,Number(prefs.size)||100))
 prefs.theme=['light','dark','auto'].includes(prefs.theme)?prefs.theme:prefs.dark?'dark':'light'
 apply()
}
export function apply(){
 document.body.classList.toggle('dark',prefs.theme==='auto'?scheme.matches:prefs.theme==='dark')
 document.body.classList.toggle('contrast',!!prefs.contrast)
 document.body.classList.toggle('reduce',!!prefs.reduce)
 for(const k of ['links','leading','letters','touch'])document.body.classList.toggle('a11y-'+k,!!prefs[k])
 document.body.classList.toggle('no-reader',prefs.speech===false)
 document.documentElement.style.fontSize=prefs.size+'%'
}
scheme.addEventListener('change',apply)
export function setPreference(k,v){prefs[k]=v;save('prefs',prefs);apply()}
const row=(cmd,label)=>action(cmd,label+icon('right'),'class="setting"')
export const sw=(key,label,checked)=>action('switch:'+key,'<span>'+label+'</span><i></i>','class="setting" role="switch" aria-checked="'+!!checked+'"')
const group=(id,title,html)=>'<section class="user-card" id="set-'+id+'"><h2>'+title+'</h2>'+html+'</section>'
const types={news:'Notícias',alerts:'Comunicados',services:'Serviços',data:'Indicadores',system:'Atualizações do aplicativo'}
const info={favorites:['Favoritos','Identificadores, ordem, itens fixados e datas de inclusão.'],visual:['Preferências','Aparência, atalhos e organização da página inicial.'],history:['Histórico','Até 30 identificadores de conteúdo e datas de acesso.'],reading:['Estados de leitura','Leituras, arquivos, remoções e controle de atualizações locais.'],notifications:['Notificações','Categorias e ativação local. A permissão do navegador é gerenciada pelo dispositivo.'],feedback:['Avaliações da Juci','Contadores anônimos de respostas úteis ou não úteis.']}
export function privacy(){
 return '<p>Estes dados ficam neste navegador e não são sincronizados entre dispositivos. A conversa com a Juci fica na memória da página. O reconhecimento de voz opcional pode usar processamento externo pelo navegador. Este protótipo não possui certificação de conformidade com a LGPD.</p><div class="user-grid">'+Object.entries(info).map(([k,[t,p]])=>group(k,t,'<p>'+p+'</p>'+row('confirm:'+k,'Apagar '+t.toLowerCase()))).join('')+'</div>'+action('confirm:all','Apagar todos os dados locais do aplicativo','class="row danger"')
}
export function appearance(){return group('appearance','Aparência','<label>Tema<select id="theme">'+[['light','Claro'],['dark','Escuro'],['auto','Automático · dispositivo']].map(([v,t])=>'<option value="'+v+'" '+(v===prefs.theme?'selected':'')+'>'+t+'</option>').join('')+'</select></label><div class="u-head">Tamanho do texto · '+prefs.size+'%<div>'+action('scale:-10','A−','aria-label="Reduzir fonte"')+action('scale:10','A+','aria-label="Aumentar fonte"')+'</div></div>'+sw('contrast','Alto contraste',prefs.contrast)+sw('reduce','Reduzir animações',prefs.reduce)+sw('pause','Pausar banners',prefs.pause))}
export function settingsPage(){
 const channels=read('channels',{})
 const perm=permission()
 return '<div class="settings-grid">'+
 (appearance().replace('</section>',row('route:18','Mais opções de acessibilidade')+'</section>'))+
 group('custom','Personalização',row('route:11','Personalizar início')+row('route:12','Meus atalhos')+row('route:2','Gerenciar favoritos')+row('tab:m','Municípios favoritos'))+
 group('notifications','Notificações',Object.entries(types).map(([k,n])=>sw(k,n,channels[k]!==false)).join('')+
 '<h3>Notificações do dispositivo</h3><p>Permissão: '+perm+'. Alertas locais '+(read('device',false)&&perm==='Concedida'?'ativados':'desativados')+'. A verificação acontece com o aplicativo aberto. O envio remoto em segundo plano exige infraestrutura futura.</p>'+
 row('device:enable','Ativar notificações do dispositivo')+row('device:off','Desativar notificações locais')+row('device:check','Verificar permissão')+row('device:test','Enviar notificação de teste'))+
 group('privacy','Privacidade',sw('tracking','Registrar histórico',read('tracking',true))+row('route:13','Acessados recentemente')+row('confirm:history','Limpar histórico')+row('route:10','Gerenciar dados locais e privacidade')+row('confirm:visual','Limpar preferências'))+
 group('app','Aplicativo','<p>JUCEPI Mobile · Versão '+version+' · Protótipo demonstrativo</p>'+row('about','Sobre o JUCEPI Mobile')+row('update','Verificar atualizações')+row('install','Instruções de instalação')+row('confirm:default','Restaurar configurações padrão'))+'</div>'
}
export function changeSwitch(k){
 if(k==='tracking')save('tracking',!read('tracking',true))
 else if(Object.hasOwn(types,k)){const channels=read('channels',{});channels[k]=channels[k]===false;save('channels',channels)}
 else setPreference(k,!prefs[k])
}
export function reset(k){
 if(k==='default'){erase('visual');erase('notifications');save('tracking',true)}
 else if(['layout','shortcuts'].includes(k))save(k,k==='layout'?{}:[])
 else if(k==='all'||Object.hasOwn(groups,k))erase(k)
 loadPrefs()
}
export function personalReply(text){
 const q=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const match=[
 [/municipios.*(salv|favorit)/,'Consulte os municípios que você marcou com a estrela.','tab:m','Municípios favoritos'],
 [/favorit/,'Seus itens ficam reunidos na Central de Favoritos.','route:2','Ver favoritos'],
 [/salvar.*servico/,'Abra um serviço e toque na estrela para salvá-lo.','route:1','Explorar serviços'],
 [/ativar.*notifica/,'Em Notificações, escolha Ativar e confirme a permissão no navegador.','route:9:notifications','Configurar notificações'],
 [/notifica/,'Abra a central para ler e organizar os avisos locais.','route:3','Ver notificações'],
 [/modo escuro|tamanho.*letra|tamanho.*texto/,'Escolha o tema ou ajuste o tamanho do texto em Aparência.','route:9:appearance','Aparência'],
 [/personalizar.*(inicio|inicial)/,'Escolha e reorganize as seções do início.','route:11','Personalizar início'],
 [/historico/,'Você pode desativar o registro ou confirmar a limpeza na tela de histórico.','route:13','Ver histórico'],
 [/(apagar|excluir|remover).*dados/,'Escolha uma categoria e confirme a remoção na Central de Privacidade.','route:10','Gerenciar dados'],
 [/instalar.*(aplicativo|app)/,'Use o menu do navegador ou Compartilhar no Safari.','install','Ver instruções'],
 [/configuraco/,'Escolha a opção que deseja ajustar.','route:9','Abrir configurações']
 ].find(([re])=>re.test(q))
 return match?[match[1],action(match[2],match[3])]:null
}
