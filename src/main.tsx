import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {load,save} from './db';
import './style.css';
type Msg={role:'user'|'model';text:string};
type Item={id:number;text:string;done?:boolean;due?:string};
type Data={chat:Msg[];tasks:Item[];memory:Item[];notes:Item[];code:string;lang:string;rate:number;pitch:number};
const empty:Data={chat:[],tasks:[],memory:[],notes:[],code:'',lang:'bn-BD',rate:1,pitch:0.9};
const tabs=['Home','Planner','Notes','Memory','Settings'];

function App(){
 const [d,setD]=useState<Data>();const [tab,setTab]=useState('Home');
 const [text,setText]=useState('');const [due,setDue]=useState('');const [q,setQ]=useState('');
 const [status,setStatus]=useState('Online');const [error,setError]=useState('');
 useEffect(()=>{load('data',empty).then(setD).catch(()=>setError('Storage unavailable. Reload to try again.'));navigator.serviceWorker?.register('/sw.js')},[]);
 useEffect(()=>{if(d)save('data',d).catch(()=>setError('Could not save.'))},[d]);
 useEffect(()=>{let last=Date.now();const t=setInterval(()=>{const now=Date.now();d?.tasks.forEach(x=>{const at=x.due?Date.parse(x.due):0;if(!x.done&&at>last&&at<=now)alert('Reminder: '+x.text)});last=now},15000);return()=>clearInterval(t)},[d]);
 if(!d)return <div className="splash">{error||'J.A.R.V.I.S.'}</div>;
 const set=(p:Partial<Data>)=>setD(o=>({...o!,...p}));

 const speak=(s:string)=>{if(!window.speechSynthesis){setError('Voice output is unavailable.');return}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s.replace(/[*#`]/g,''));
  const lang=/[\u0980-\u09FF]/.test(s)?'bn':'en';const v=speechSynthesis.getVoices().filter(v=>v.lang.startsWith(lang));
  u.voice=v.find(v=>/\bmale|david|daniel/i.test(v.name))??v[0]??null;u.lang=u.voice?.lang??lang;u.rate=d.rate;u.pitch=d.pitch;
  u.onend=()=>setStatus('Online');setStatus('Speaking');speechSynthesis.speak(u)};

 async function ask(input:string,voice=false){
  if(!input.trim()||status==='Thinking')return;
  if(!navigator.onLine){setError('You are offline.');return}
  const chat:Msg[]=[...d!.chat,{role:'user',text:input}];set({chat});setText('');setError('');setStatus('Thinking');
  const context=`Now: ${new Date().toString()}\nMemories: ${d!.memory.map(m=>m.text).join('; ')}\nTasks: ${d!.tasks.filter(t=>!t.done).map(t=>t.text+(t.due?' at '+t.due:'')).join('; ')}`;
  try{const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','x-access-code':d!.code},body:JSON.stringify({messages:chat.slice(-11),context})});
   const j=await r.json();if(!r.ok)throw Error(j.error);
   set({chat:[...chat,{role:'model',text:j.text}]});setStatus('Online');if(voice)speak(j.text);
  }catch(e){setError((e as Error).message);setStatus('Online')}
 }
 function listen(){const R=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
  if(!R){setError('Speech recognition is unavailable. Use Chrome.');return}
  window.speechSynthesis?.cancel();const r=new R();r.lang=d!.lang;
  r.onresult=(e:any)=>ask(e.results[0][0].transcript,true);
  r.onerror=(e:any)=>setError(e.error==='not-allowed'?'Microphone permission denied. Allow it in site settings.':'Could not hear you. Try again.');
  r.onend=()=>setStatus(s=>s==='Listening'?'Online':s);setStatus('Listening');r.start()}

 const list=(key:'tasks'|'notes'|'memory',hint:string)=><section>
  <form onSubmit={e=>{e.preventDefault();if(!text.trim())return;set({[key]:[...d[key],{id:Date.now(),text,due}]});setText('');setDue('')}}>
   <input value={text} onChange={e=>setText(e.target.value)} placeholder={hint}/>
   {key==='tasks'&&<input type="datetime-local" value={due} onChange={e=>setDue(e.target.value)}/>}<button>Save</button></form>
  <input placeholder="Search" value={q} onChange={e=>setQ(e.target.value)}/>
  {d[key].filter(i=>i.text.toLowerCase().includes(q.toLowerCase())).map(i=><div className="card" key={i.id}>
   {key==='tasks'&&<input type="checkbox" checked={!!i.done} onChange={()=>set({tasks:d.tasks.map(x=>x.id===i.id?{...x,done:!x.done}:x)})}/>}
   <span>{i.text}<small>{i.due?.replace('T',' ')}</small></span>
   <button onClick={()=>{const t=prompt('Edit',i.text);if(t)set({[key]:d[key].map(x=>x.id===i.id?{...x,text:t}:x)})}}>Edit</button>
   <button onClick={()=>confirm('Delete this?')&&set({[key]:d[key].filter(x=>x.id!==i.id)})}>Delete</button></div>)}
 </section>;
 const h=new Date().getHours();
 return <main>
  <header><h1>J.A.R.V.I.S.</h1><span>{navigator.onLine?status:'Offline'}</span></header>
  {error&&<p className="error" role="alert">{error}</p>}
  {tab==='Home'&&<section>
   <h2>Good {h<12?'morning':h<17?'afternoon':'evening'}, Sir.</h2>
   <button className={'core '+status} onClick={listen}><i/><i/><i/>Tap to speak</button>
   {d.chat.map((m,i)=><div className={'card '+m.role} key={i}><span>{m.text}</span>{m.role==='model'&&<><button onClick={()=>navigator.clipboard.writeText(m.text)}>Copy</button><button onClick={()=>speak(m.text)}>Play</button></>}</div>)}
   <form onSubmit={e=>{e.preventDefault();ask(text)}}><input value={text} onChange={e=>setText(e.target.value)} placeholder="Ask Jarvis"/><button>Send</button></form>
   <button onClick={()=>{window.speechSynthesis?.cancel();setStatus('Online')}}>Stop speaking</button>
   <button onClick={()=>confirm('Clear this conversation?')&&set({chat:[]})}>New chat</button></section>}
  {tab==='Planner'&&list('tasks','New task or reminder')}
  {tab==='Notes'&&list('notes','New note')}
  {tab==='Memory'&&list('memory','Remember this (no passwords)')}
  {tab==='Settings'&&<section>
   <label>Access code<input type="password" value={d.code} onChange={e=>set({code:e.target.value})}/></label>
   <label>Voice input<select value={d.lang} onChange={e=>set({lang:e.target.value})}><option value="bn-BD">বাংলা</option><option value="en-US">English</option></select></label>
   {(['rate','pitch'] as const).map(k=><label key={k}>Voice {k}<input type="range" min="0.5" max="1.5" step="0.1" value={d[k]} onChange={e=>set({[k]:+e.target.value})}/></label>)}
   <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...d,code:''})]));a.download='jarvis-data.json';a.click()}}>Export data</button>
   <button onClick={()=>confirm('Erase all app data?')&&setD(empty)}>Reset app</button></section>}
  <nav>{tabs.map(t=><button key={t} aria-current={t===tab} onClick={()=>{setTab(t);setText('');setDue('');setQ('')}}>{t}</button>)}</nav>
 </main>}
createRoot(document.getElementById('root')!).render(<App/>);
