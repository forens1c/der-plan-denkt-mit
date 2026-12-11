'use strict';
const ui=id=>document.getElementById(id);
const ids=['start','basic','load','run','d1','d2','time'];
const frames={
  loader:['10-loader','ROBOTRON LOADER'],
  prompt:['11-prompt','SCPX 1526 Version 1.7, Prompt A>'],
  basic:['12-basic','BASIC-Interpreter, Ausgabe Dezember 1984'],
  load:['13-load','LOAD AUSKUNFT wurde mit Ok quittiert'],
  run:['14-run','Reiseauskunft fragt nach der Zielnummer'],
  d1:['15-1','Erkner gewählt. Frage nach der frühesten Abfahrt'],
  d2:['15-2','Schöneweide gewählt. Frage nach der frühesten Abfahrt'],
  erkner:['16-erkner','Erkner: 12:47 ab Alexanderplatz, 13:22 an, kein Umstieg'],
  ost:['16-ostkreuz','Schöneweide: 13:07 ab Alexanderplatz, Umstieg 13:21 am Ostkreuz, 13:32 an']
};
for(const [name] of Object.values(frames)) {const img=new Image();img.src=name+'.png';}
let runId=0,next='start',dest='',audio;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function activate(value){next=value;for(const id of ids)ui(id).disabled=!(value===id||value==='choice'&&['d1','d2'].includes(id));}
function status(s){ui('phase').textContent=s;}
function frame(name){
  const [file,alt]=frames[name];const f=ui('frame');
  f.src=file+'.png';f.alt=alt;f.hidden=false;ui('dark').hidden=true;
}
function audioReady(){
  if(!ui('sound').checked)return;
  try {const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  if(!audio)audio=new A();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}
}
function click(heavy=false){
  if(!audio||audio.state!=='running'||!ui('sound').checked)return;
  const length=heavy?.070:.027;
  const src=audio.createBufferSource(), buf=audio.createBuffer(1,Math.floor(audio.sampleRate*length),audio.sampleRate);
  const a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/(a.length*.16));
  const lp=audio.createBiquadFilter();lp.type='lowpass';lp.frequency.value=heavy?1100:3300;
  const vol=audio.createGain();vol.gain.value=heavy?.48:.29;
  src.buffer=buf;src.connect(lp).connect(vol).connect(audio.destination);src.start();
}
function motorPulse(weight=1){
  if(!audio||audio.state!=='running'||!ui('sound').checked)return;
  const n=Math.floor(audio.sampleRate*.105),wave=audio.createBuffer(1,n,audio.sampleRate),data=wave.getChannelData(0);
  for(let i=0;i<n;i++){const t=i/audio.sampleRate;data[i]=weight*Math.sin(Math.PI*i/n)*(.34*(Math.random()*2-1)+.26*Math.sin(2*Math.PI*138*t))*(.53+.47*Math.sin(2*Math.PI*43*t));}
  const source=audio.createBufferSource(),bp=audio.createBiquadFilter(),level=audio.createGain();
  source.buffer=wave;bp.type='bandpass';bp.frequency.value=720;bp.Q.value=.7;level.gain.value=.22;
  source.connect(bp).connect(level).connect(audio.destination);source.start();
}
function readDisk(id){
  const bursts=[0,125,249,375,590,714,1024,1138,1254,1390,1860,1985,2100,2360,2480,2710,2835,2960,3320,3460,3745,3865];
  bursts.forEach((offset,i)=>setTimeout(()=>{if(id===runId)motorPulse(i%4===0?1:.66);},offset));
}
function readyBeep(){
  if(!audio||audio.state!=='running'||!ui('sound').checked)return;
  const osc=audio.createOscillator(),level=audio.createGain(),now=audio.currentTime;
  osc.type='triangle';osc.frequency.value=925;level.gain.setValueAtTime(.001,now);
  level.gain.exponentialRampToValueAtTime(.09,now+.009);
  level.gain.exponentialRampToValueAtTime(.001,now+.133);
  osc.connect(level).connect(audio.destination);osc.start(now);osc.stop(now+.14);
}
ui('sound').addEventListener('change',audioReady);
function reset(){++runId;ui('frame').hidden=true;ui('dark').hidden=false;ui('dark').textContent='▲ NETZ AUS';ui('typing').textContent='';ui('time').textContent='Uhrzeit eingeben';status('Bereit zum Einschalten.');dest='';activate('start');}
ui('reset').addEventListener('click',reset);
ui('start').addEventListener('click',async()=>{
  if(next!=='start')return;
  audioReady();const id=++runId;activate('busy');click(true);
  ui('dark').textContent='NETZ EIN';status('Eingeschaltet. Diskette in Laufwerk A:');
  await sleep(920);if(id!==runId)return;
  frame('loader');status('Robotron Loader liest die Systemdiskette.');readDisk(id);
  await sleep(4160);if(id!==runId)return;
  frame('prompt');readyBeep();status('SCPX bereit. BASIC starten.');activate('basic');
});
const commands={
 basic:['BASIC','basic','Interpreter bereit. Programm laden.','load',700],
 load:['LOAD "AUSKUNFT"','load','AUSKUNFT geladen. Jetzt starten.','run',800],
 run:['RUN','run','Programm läuft. Ziel auswählen.','choice',200],
 d1:['1','d1','Erkner gewählt. Früheste Abfahrt eingeben.','time',180],
 d2:['2','d2','Schöneweide gewählt. Früheste Abfahrt eingeben.','time',180]
};
async function submit(key){
 if(!(next===key||next==='choice'&&['d1','d2'].includes(key)))return;
 audioReady();const id=++runId;activate('busy');
 if(key==='d1'||key==='d2'){dest=key;ui('time').textContent=key==='d1'?'1240 · ab 12:40':'1250 · ab 12:50';}
 const [chars,shot,note,following,delay]=key==='time'?
   (dest==='d1'?['1240','erkner','Auskunft erteilt: Erkner, ohne Umsteigen.','done',220]:['1250','ost','Auskunft erteilt: Umstieg am Ostkreuz.','done',220]):commands[key];
 status('Eingabe läuft …');ui('typing').textContent='';
 for(const ch of chars){await sleep(76);if(id!==runId)return;click();ui('typing').textContent+=ch;}
 await sleep(130);if(id!==runId)return;click(true);
 await sleep(delay);if(id!==runId)return;frame(shot);status(note);ui('typing').textContent='';activate(following);
}
for(const id of ids.slice(1))ui(id).addEventListener('click',()=>submit(id));
