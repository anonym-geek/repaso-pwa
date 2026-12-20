'use strict';
const KEY = 'repaso.private.v1';
const content = document.getElementById('content');
const status = document.getElementById('status');
const picker = document.getElementById('import-file');
let data = {bank:null,attempts:[]};
let tab = 'home', mode = 'random', category = 'all', limit = 10, session = null;
let toastTimer;
const labels = {dates:'Fechas',events:'Acontecimientos',details:'Detalles'};
const grades = {correct:'Correcta',partial:'Parcial',again:'No recordé'};
const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function node(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className=cls;
  if (text !== undefined) e.textContent=text;
  return e;
}
function append(parent,...items){for(const item of items) if(item) parent.append(item);return parent}
const text=(s,cls='')=>node('p',cls,s);
function button(label, action, cls='primary') {
  const b=node('button',cls,label);b.type='button';b.addEventListener('click',action);return b;
}
function panel(title,...children){return append(node('section','card'),title?node('h2','',title):null,...children)}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),4500)}
function validBank(bank){
  if(!bank || !Array.isArray(bank.events) || !Array.isArray(bank.questions) || !bank.questions.length || bank.questions.length>10000) return false;
  const eids=new Set();
  for(const e of bank.events){if(!e || typeof e.id!=='string'||eids.has(e.id)||!['date','dateLabel','title','summary','source'].every(k=>typeof e[k]==='string'))return false;eids.add(e.id)}
  const qids=new Set();
  for(const q of bank.questions){if(!q || typeof q.id!=='string'||qids.has(q.id)||!eids.has(q.eventID)||!Object.hasOwn(labels,q.category)||!['prompt','answer','source'].every(k=>typeof q[k]==='string'))return false;qids.add(q.id)}
  return true
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch(e){toast('No se pudo guardar. Comprueba el espacio del navegador.');return false}}
try{const stored=JSON.parse(localStorage.getItem(KEY)||'null');if(stored&&validBank(stored.bank)){const ids=new Set(stored.bank.questions.map(q=>q.id));data={bank:stored.bank,attempts:Array.isArray(stored.attempts)?stored.attempts.filter(a=>a&&ids.has(a.questionID)&&Object.hasOwn(grades,a.grade)):[]}}}catch{}
function last(q){for(let i=data.attempts.length-1;i>=0;i--)if(data.attempts[i].questionID===q.id)return data.attempts[i].grade;return null}
function pending(){return data.bank?.questions.filter(q=>last(q)&&last(q)!=='correct')||[]}
function importBank(){picker.value='';picker.click()}
picker.addEventListener('change',async()=>{
  try{
    const file=picker.files[0];if(!file)return;
    if(file.size>20*1024*1024)throw Error('El archivo es demasiado grande.');
    const parsed=JSON.parse(await file.text());
    const bank=parsed.bank||parsed;
    if(!validBank(bank))throw Error('Archivo de preguntas inválido.');
    if(data.bank&&!confirm('¿Reemplazar el banco y el progreso actuales?'))return;
    const ids=new Set(bank.questions.map(q=>q.id));
    data={bank,attempts:Array.isArray(parsed.attempts)?parsed.attempts.filter(a=>a&&ids.has(a.questionID)&&Object.hasOwn(grades,a.grade)):[]};
    if(save())toast('Banco cargado en este dispositivo.');
    session=null;setTab('home');
  }catch(e){toast('No se pudo importar: '+e.message)}
});
function exportBackup(){
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=node('a');
  a.href=url;a.download='Repaso-respaldo-privado.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function choiceGroup(items,selected,onChange){
  const row=node('div','selectrow');
  for(const [value,label] of items){
    const l=node('label','chip'+(value===selected?' selected':''));
    const input=node('input');input.type='radio';input.name='choice-'+Math.random().toString(36).slice(2);input.checked=value===selected;input.value=value;
    input.addEventListener('change',()=>{onChange(value);render()});append(l,input,node('span','',label));row.append(l)
  }return row
}
function setTab(value){tab=value;session=null;render();window.scrollTo({top:0});content.focus({preventScroll:true})}
document.querySelectorAll('[data-tab]').forEach(btn=>btn.addEventListener('click',()=>{if(session&&!session.done&&!confirm('¿Salir? Se conservarán las preguntas ya evaluadas.'))return;setTab(btn.dataset.tab)}));
function render(){
  document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  content.replaceChildren();
  if(tab==='home'){if(session)renderSession();else renderHome()}
  else if(tab==='timeline')renderTimeline();else renderProgress()
}
function hero(title,subtitle){
  return append(node('section','hero'),node('p','small','Práctica personal'),node('h1','',title),text(subtitle))
}
function renderHome(){
  const h=hero('Practica tu historia','Recuerda los acontecimientos con tus propias palabras.');
  h.append(append(node('div','stats'),node('span','',data.bank?data.bank.questions.length+' preguntas':'Sin preguntas cargadas'),node('span','',pending().length+' por reforzar')));
  content.append(h);
  if(!data.bank){
    content.append(panel('Cargar tu banco de preguntas',text('Selecciona el archivo JSON privado desde Archivos. No se envía ningún dato a un servidor.','muted'),button('Importar preguntas',importBank),text('Instala primero esta aplicación en la pantalla de inicio y después importa el archivo dentro de la app instalada.','small')));
    return
  }
  const options=panel('Modo de práctica');
  for(const [value,title,desc] of [['random','Aleatorio','Prioriza también las preguntas que te cuestan.'],['timeline','Cronológico','Comienza por las preguntas aún no practicadas.'],['review','Por reforzar','Repite tus respuestas parciales o no recordadas.']]){
    const l=node('label','option'),i=node('input');i.type='radio';i.name='mode';i.checked=mode===value;i.addEventListener('change',()=>{mode=value});append(l,i,append(node('div'),node('span','',title),node('small','',desc)));options.append(l)
  }
  content.append(options,panel('Qué quieres repasar',choiceGroup([['all','Todas'],['dates','Fechas'],['events','Hechos'],['details','Detalles']],category,x=>category=x),node('h2','','Cantidad de preguntas'),choiceGroup([[5,'5'],[10,'10'],[20,'20'],[0,'Todas']],limit,x=>limit=x)),button('Comenzar práctica',start),text('No inventes una fecha si no la recuerdas. Esta herramienta es para repasar experiencias, no para memorizar un guion.','small'))
}
function makeSession(){
  let pool=data.bank.questions.filter(q=>category==='all'||q.category===category);
  if(mode==='review')pool=pool.filter(q=>last(q)&&last(q)!=='correct');
  if(mode==='timeline'){const unseen=pool.filter(q=>!last(q));if(unseen.length)pool=unseen;return pool.slice(0,limit||pool.length)}
  const out=[],total=Math.min(limit||pool.length,pool.length);
  while(out.length<total){const w=pool.map(q=>({again:5,partial:3,correct:.65}[last(q)]||2));let n=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while(i<w.length-1&&n>=w[i]){n-=w[i];i++}out.push(pool.splice(i,1)[0])}
  return out
}
function start(){const questions=makeSession();if(!questions.length){toast('No hay preguntas pendientes en este modo.');return}session={questions,index:0,answer:'',revealed:false,results:[],done:false};render();window.scrollTo({top:0})}
function grade(g){const q=session.questions[session.index];data.attempts.push({questionID:q.id,grade:g,date:new Date().toISOString()});save();session.results.push(g);session.index++;session.answer='';session.revealed=false;if(session.index>=session.questions.length)session.done=true;render();window.scrollTo({top:0})}
function progress(value,max){const p=node('progress','progress-bar');p.max=Math.max(max,1);p.value=value;p.setAttribute('aria-label','Progreso');return p}
function dateCheck(input,expected){
  const e=expected.split('-').map(Number);
  if(e.length!==3)return '';
  const t=normalize(input).trim();
  let m=t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  let parsed=m?[+m[1],+m[2],+m[3]]:null;
  if(!parsed&&(m=t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)))parsed=[+m[3],+m[2],+m[1]];
  const months=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const days=['uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciseis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidos','veintitres','veinticuatro','veinticinco','veintiseis','veintisiete','veintiocho','veintinueve','treinta','treinta y uno'];
  if(!parsed){m=t.match(/(?:^|\b)([\d]+|[a-z]+(?: y [a-z]+)?)\s+de\s+([a-z]+)\s+(?:de|del)\s+(\d{4}|dos mil(?: [a-z]+(?: y [a-z]+)?)?|mil novecientos ochenta y dos)\s*[.!]?$/);
    if(m){let d=Number(m[1])||days.indexOf(m[1])+1,mo=months.indexOf(m[2])+1,y=Number(m[3]);
      if(!y){if(m[3]==='dos mil')y=2000;else if(m[3].startsWith('dos mil '))y=2000+days.indexOf(m[3].slice(8))+1;else if(m[3]==='mil novecientos ochenta y dos')y=1982}
      if(d&&mo&&y)parsed=[y,mo,d]
    }
  }
  if(!parsed)return 'No pude comprobar esta fecha automáticamente. Evalúala tú mismo.';
  return parsed.every((n,i)=>n===e[i])?'La fecha coincide con la referencia.':'La fecha escrita no coincide con la referencia. Verifícala y evalúa tu recuerdo.'
}
function renderSession(){
  if(session.done){
    const tally=g=>session.results.filter(x=>x===g).length;
    content.append(hero('Sesión completada','Repasaste '+session.results.length+' preguntas.'),panel('Resultados',...Object.entries(grades).map(([g,l])=>append(node('div','spread'),node('span','',l),node('strong','',tally(g))))),button('Volver a practicar',()=>{session=null;render()}));return
  }
  const q=session.questions[session.index];
  content.append(append(node('div','spread'),node('strong','','Pregunta '+(session.index+1)+' de '+session.questions.length),button('Salir',()=>{if(confirm('¿Salir de la práctica?')){session=null;render()}},'secondary compact')),progress(session.index,session.questions.length),panel(null,node('div','small',labels[q.category]),node('p','lead',q.prompt)));
  if(!session.revealed){const input=node('textarea');input.placeholder='Escribe o dicta con tu teclado…';input.value=session.answer;input.setAttribute('aria-label','Tu respuesta');const b=button('Comparar respuesta',()=>{session.revealed=true;render()});b.disabled=!session.answer.trim();input.addEventListener('input',()=>{session.answer=input.value;b.disabled=!session.answer.trim()});content.append(panel('Tu respuesta',input,b,button('No recuerdo',()=>{session.revealed=true;render()},'secondary')));return}
  if(session.answer.trim())content.append(panel('Tu respuesta',text(session.answer,'answer')));
  const ref=panel('Respuesta de referencia',text(q.answer,'answer'),text('Fuente · '+q.source,'small'));
  if(q.expectedDate&&session.answer.trim())ref.append(text(dateCheck(session.answer,q.expectedDate),'notice'));
  if(q.note)ref.append(text(q.note,'notice'));
  content.append(ref,panel('¿Cómo te fue?',text('Compara lo esencial, no las palabras exactas.','small'),...Object.entries(grades).map(([g,l])=>button(l+' ›',()=>grade(g),'grade '+g))))
}
function renderTimeline(){
  content.append(node('h1','heading','Cronología'));
  if(!data.bank){content.append(panel('Sin datos',button('Importar preguntas',importBank)));return}
  const input=node('input','search');input.type='search';input.placeholder='Buscar fecha o acontecimiento';input.setAttribute('aria-label','Buscar en la cronología');
  const list=node('section','card');
  function update(){list.replaceChildren();const query=normalize(input.value);
    const events=data.bank.events.filter(e=>normalize(e.dateLabel+' '+e.title+' '+e.summary).includes(query));
    for(const e of events){const item=node('details','event'),sum=node('summary');append(sum,node('strong','',e.dateLabel),node('span','',e.title));append(item,sum,text(e.summary,'answer'),text('Fuente · '+e.source,'small'),e.note?text(e.note,'notice'):null);list.append(item)}
    if(!events.length)list.append(text('No se encontraron acontecimientos.','muted'))
  }
  input.addEventListener('input',update);content.append(input,list);update()
}
function renderProgress(){
  content.append(node('h1','heading','Progreso'));
  if(!data.bank){content.append(panel('Importa primero tu banco',button('Importar preguntas',importBank)));return}
  const mastered=data.bank.questions.filter(q=>last(q)==='correct').length;
  const metrics=append(node('div','spread'),...[[data.attempts.length,'Intentos'],[mastered,'Dominadas'],[pending().length,'Por reforzar']].map(([n,l])=>append(node('div','metric'),node('strong','',n),node('small','',l))));
  content.append(panel('Dominio del banco',node('p','lead',mastered+' de '+data.bank.questions.length),progress(mastered,data.bank.questions.length),text('Última evaluación correcta.','small'),metrics));
  const review=panel('Por reforzar');
  if(!pending().length)review.append(text('Las preguntas que marques como parciales o no recordadas aparecerán aquí.','muted'));
  for(const q of pending())review.append(append(node('div','event'),text(q.prompt),text(grades[last(q)],'small')));
  content.append(review,panel('Privacidad y datos',text('Tu banco y las valoraciones permanecen en el almacenamiento local de este dispositivo. No guardamos las respuestas que escribes. El navegador puede borrar datos, por ejemplo, al eliminar la app. Conserva una copia privada.','small'),button('Exportar respaldo privado',exportBackup,'secondary'),button('Importar otro banco o respaldo',importBank,'secondary'),button('Borrar progreso',()=>{if(confirm('¿Borrar todas las evaluaciones?')){data.attempts=[];save();render()}},'danger'),button('Eliminar banco y progreso',()=>{if(confirm('¿Eliminar todos los datos locales?')){data={bank:null,attempts:[]};try{localStorage.removeItem(KEY)}catch{};render()}},'danger')))
}
function connectivity(){status.textContent=navigator.onLine?'Local · en línea':'Local · sin conexión'}
addEventListener('online',connectivity);addEventListener('offline',connectivity);connectivity();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{status.title='Archivos de la aplicación listos para uso offline'}).catch(()=>{status.title='No se pudo preparar el modo sin conexión'});
render();
