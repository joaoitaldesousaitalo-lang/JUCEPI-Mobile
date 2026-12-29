import {prefs,appearance,sw,apply} from './preferences.js'
import {action} from './favorites.js'
import {save} from './storage.js'
import {listenButton,stop} from './leitura-voz.js'
export const enhancements={links:'Destacar links',leading:'Aumentar espaço entre linhas',letters:'Aumentar espaço entre letras',touch:'Ampliar áreas de toque',speech:'Ativar leitura em voz alta'}
export function accessibility(){
 return '<div class="settings-grid">'+appearance()+
 '<section class="user-card"><h2>Leitura e interação</h2>'+Object.entries(enhancements).map(([k,t])=>sw(k,t,k==='speech'?prefs.speech!==false:prefs[k])).join('')+
 '<p>A leitura de voz começa somente ao tocar em Ouvir texto. O navegador usa as vozes disponíveis no dispositivo.</p>'+listenButton+'</section>'+
 '<section class="user-card"><h2>Restaurar</h2>'+action('defaultSize','Restaurar tamanho padrão','class="setting"')+action('defaultAccess','Restaurar acessibilidade','class="setting"')+'</section></div>'
}
export function restoreAccess(){
 stop()
 for(const k of [...Object.keys(enhancements),'contrast','dark','reduce','pause','rate'])delete prefs[k]
 Object.assign(prefs,{theme:'light',size:100})
 save('prefs',prefs);apply()
}
