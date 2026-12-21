// v13 — COMPOSITOR: o produtor de trilha do jogo.
// Em vez de repetir o mesmo loop de 4 compassos, ele ESCREVE FAIXAS INTEIRAS (≈2 min cada) e toca uma atrás da outra:
// intro → build → drop A → break → build → drop B → outro, sempre em blocos de 8/16 compassos.
// Regras de composição (skill "electro-house-humano"):
//  • o simples manda: no máximo UM elemento novo a cada 8 compassos; motivo de 3 a 5 notas, repetido e variado, nunca aleatório;
//  • variação inteligente: frase de 4 compassos = motivo, sequência no acorde seguinte, repetição, resposta.
//    A resposta alterna: num loop ela sobe, no próximo ela desce (pergunta/resposta);
//  • progressão sempre: o centro da melodia sobe ao longo do drop, o drop B troca a progressão e termina num "levante" (V maior);
//  • humano: velocidade com acento, micro-atraso no chimbal, swing leve, ghost notes, salto melódico seguido de passo no sentido oposto,
//    acordes com condução de vozes (menor movimento), virada a cada 8 compassos e respiro (corte) antes do drop;
//  • baixo crispy (electro house): saw + quadrada uma oitava acima, waveshaper forte, filtro que fecha e reabre em ~100 ms ("uô"),
//    médios 500 Hz–2 kHz recuados e presença em ~3 e ~5 kHz, grave mono (medido do baixo de referência do dono);
//  • baixo rasgado (electro-trance): rolante K-B-B-B, dobra de onda (fold) e formante que "fala" no contratempo.
// Independente do motor: create({ac,noise}) e loop({out,genre,region,t}) agenda 4 compassos e devolve a duração.
(function(root){
 'use strict';
 const E=root.E=root.E||{};

 // ---------- utilidades ----------
 function rng(seed){let s=(seed>>>0)||0x9e3779b9;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
 const pick=(r,a)=>a[Math.floor(r()*a.length)];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const hz=m=>440*Math.pow(2,(m-69)/12);
 const NOMES=['Dó','Dó♯','Ré','Mi♭','Mi','Fá','Fá♯','Sol','Lá♭','Lá','Si♭','Si'];
 const SCALES={minor:[0,2,3,5,7,8,10],harm:[0,2,3,5,7,8,11],dorian:[0,2,3,5,7,9,10],phryg:[0,1,3,5,7,8,10]};
 // progressões em tom menor (r = grau em semitons a partir da tônica; q = qualidade). Poucas e boas — o humano repete as que funcionam.
 const PROG={
  epico:{nome:'i–VI–III–VII',c:[[0,'m'],[8,'M'],[3,'M'],[10,'M']]},
  subida:{nome:'i–VII–VI–VII',c:[[0,'m'],[10,'M'],[8,'M'],[10,'M']]},
  tensao:{nome:'i–iv–VI–V',c:[[0,'m'],[5,'m'],[8,'M'],[7,'M']]},
  sombra:{nome:'VI–VII–i–i',c:[[8,'M'],[10,'M'],[0,'m'],[0,'m']]},
  aberto:{nome:'i–III–VII–iv',c:[[0,'m'],[3,'M'],[10,'M'],[5,'m']]},
  simples:{nome:'i–i–VI–VII',c:[[0,'m'],[0,'m'],[8,'M'],[10,'M']]},
  frigio:{nome:'i–♭II–i–♭vii',c:[[0,'m'],[1,'M'],[0,'m'],[10,'m']]},
  dorico:{nome:'i–IV–i–VII',c:[[0,'m'],[5,'M'],[0,'m'],[10,'M']]}
 };
 // o drop B "levanta": mesma tônica, final no V maior (sensível) puxando de volta para o i
 const LEVANTE={epico:'tensao',subida:'epico',tensao:'epico',sombra:'tensao',aberto:'tensao',simples:'tensao',frigio:'sombra',dorico:'subida'};
 const REGIAO={
  cidade:{tonica:2,escala:'minor',progs:['epico','simples','subida','aberto'],brilho:1},
  floresta:{tonica:9,escala:'dorian',progs:['dorico','aberto','subida'],brilho:.85},
  pantano:{tonica:3,escala:'phryg',progs:['frigio','sombra'],brilho:.6},
  gelo:{tonica:6,escala:'minor',progs:['epico','aberto','simples'],brilho:1.1},
  deserto:{tonica:2,escala:'harm',progs:['tensao','frigio','epico'],brilho:.95},
  horda:{tonica:4,escala:'minor',progs:['tensao','sombra','simples'],brilho:.9},
  abismo:{tonica:9,escala:'phryg',progs:['frigio','sombra'],brilho:.7},
  masmorra:{tonica:0,escala:'harm',progs:['tensao','frigio','sombra'],brilho:.75},
  magica:{tonica:11,escala:'dorian',progs:['aberto','epico','dorico'],brilho:1.2}
 };
 const GEN={
  eh:{bpm:128,nome:'electro house'},
  psy:{bpm:140,nome:'electro-trance rasgado'},
  amb:{bpm:86,nome:'ambiente'}
 };
 // forma da faixa em loops de 4 compassos (16/32 compassos por seção, como nas referências)
 const FORMA={
  eh:[['intro',2],['build',1],['dropA',4],['break',2],['build',1],['dropB',4],['outro',2]],
  psy:[['intro',2],['build',1],['dropA',4],['break',2],['build',1],['dropB',4],['outro',2]],
  amb:[['intro',1],['tema',3],['ponte',2],['tema2',3],['outro',1]]
 };
 const PALAVRAS=[['Lanterna','Dragão','Jade','Brasa','Lua','Tigre','Garça','Neblina','Trovão','Lótus','Corvo','Areia'],['de Jade','Rasgado','da Meia-Noite','de Cobre','Celeste','do Norte','em Chamas','Partido','do Abismo','de Vidro','Selvagem','Antigo']];

 // padrões de 16 passos (x = tônica do acorde, o = oitava, 5 = quinta, - = segura). Kick em 0,4,8,12 — o baixo mora entre eles.
 // Cada par = [padrão principal, variação do 4º compasso].
 const BASS={
  eh:[['..x-..o-..x-..o-','..x-..o-..x-.o5o'],['..x.x.x...x.x.x.','..x.x.x...o.5.x.'],['..x-.x..o.x-..5.','..x-.x..o.o.5.o.'],['.xx..xx..xx..xx.','.xx..xx..xo.5.o.']],
  psy:[['.xxx.xxx.xxx.xxx','.xxx.xxx.xxx.x5o'],['.xx..xx..xxx.xxx','.xxx.xxx.xxx.o5x']],
  amb:[['x---------------','x-------5-------']]
 };
 const CELULA=['x..x..x...x.....','x.x...x..x......','..x..x..x...x...','x...x..x..x.x...','x.....x..x..x...','x..x..x.x.......','..x.x..x..x.....'];

 // ---------- compositor ----------
 function create(opt){
  const ac=opt.ac;let noise=opt.noise;
  if(!noise){noise=ac.createBuffer(1,ac.sampleRate*1.5,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const shaperCurve=(k,fold)=>{const n=2048,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=fold?Math.sin(x*k)*.85+Math.tanh(x*3)*.15:Math.tanh(x*k)/Math.tanh(k);}return c;};
  const CRISP=shaperCurve(5,false),FOLD=shaperCurve(4.2,true),SOFT=shaperCurve(1.6,false);
  let song=null,loopN=0,seedBase=(opt.seed>>>0)||((Date.now()^0x5bd1e995)>>>0),songCount=0;

  // ----- escrever a faixa -----
  function novaFaixa(genre,region){
   const R=REGIAO[region]||REGIAO.cidade,G=GEN[genre]||GEN.eh,r=rng(seedBase+(songCount++)*7919+region.length*131+genre.charCodeAt(0));
   const progA=pick(r,R.progs);let progB=LEVANTE[progA];if(!R.progs.includes(progB)&&r()<.5)progB=pick(r,R.progs.filter(p=>p!==progA))||progB;
   // tônica: a da região, às vezes vizinha na roda Camelot (±5/7 semitons) para a próxima faixa não soar igual
   const tonica=(R.tonica+(songCount>1&&r()<.4?pick(r,[5,7]):0))%12;
   const bassPat=pick(r,BASS[genre]||BASS.eh);
   // motivo: ritmo + contorno em graus da escala (passos curtos; salto só com volta no sentido oposto)
   const cel=pick(r,CELULA),resp=pick(r,CELULA.filter(c=>c!==cel)),ons=[...cel].map((c,i)=>c==='x'?i:-1).filter(i=>i>=0);
   const cont=[pick(r,[0,2,4])];for(let i=1;i<ons.length;i++){const p=cont[i-1],prev=i>1?p-cont[i-2]:0;let st;
    if(Math.abs(prev)>=3)st=-Math.sign(prev);/* depois de salto, passo de volta */else{const u=r();st=u<.55?pick(r,[-1,1]):u<.85?pick(r,[-2,2]):pick(r,[-4,3,4]);}
    cont.push(clamp(p+st,-3,7));}
   const forma=FORMA[genre]||FORMA.eh,secs=[];let at=0;for(const [nome,n] of forma){secs.push({nome,ini:at,n});at+=n;}
   const nome=pick(r,PALAVRAS[0])+' '+pick(r,PALAVRAS[1]);
   const swing=genre==='eh'?.045+r()*.03:genre==='psy'?.01:.06;
   return {genre,region,R,G,bpm:G.bpm+(genre==='eh'?pick(r,[0,0,2]):genre==='psy'?pick(r,[0,2,4]):0),tonica,escala:SCALES[R.escala]||SCALES.minor,progA,progB,bassPat,cel,resp,ons,cont,secs,total:at,nome,swing,r,lastVoicing:null,leadOct:genre==='psy'?72:genre==='amb'?72:69};
  }
  function secaoDe(s,i){for(const x of s.secs)if(i>=x.ini&&i<x.ini+x.n)return {...x,k:i-x.ini};return {...s.secs[s.secs.length-1],k:0};}
  // grau da escala → midi (relativo à tônica, com oitavas)
  function grau(s,d,base){const sc=s.escala,n=sc.length,o=Math.floor(d/n),i=((d%n)+n)%n;return base+s.tonica+sc[i]+12*o;}
  // nota da escala mais próxima de um midi
  function encaixa(s,m){for(let k=0;k<7;k++){for(const sg of [0,-1,1]){const x=m+sg*k;if(s.escala.includes(((x-s.tonica)%12+12)%12))return x;}}return m;}
  // acorde com condução de vozes: escolhe a inversão mais perto do anterior
  function voicing(s,ch){const root=s.tonica+ch[0],tri=ch[1]==='M'?[0,4,7]:[0,3,7],cands=[];
   for(let inv=0;inv<3;inv++)for(let oc=52;oc<=64;oc+=12){const v=tri.map((x,i)=>{let m=oc+((root+x)%12);if(i<inv)m+=12;return m;}).sort((a,b)=>a-b);if(v[0]>=50&&v[2]<=76)cands.push(v);}
   const prev=s.lastVoicing;let best=cands[0],bd=1e9;for(const v of cands){const d=prev?v.reduce((a,m,i)=>a+Math.abs(m-prev[i]),0):Math.abs(v[1]-62);if(d<bd){bd=d;best=v;}}
   s.lastVoicing=best;return best;}

  // ----- vozes (sintetizadores) -----
  function env(g,t,a,peak,hold,rel){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.setValueAtTime(peak,t+a+hold);g.gain.exponentialRampToValueAtTime(.0001,t+a+hold+rel);}
  function osc(type,f,t,dur,dest,det){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(det)o.detune.value=det;o.connect(dest);o.start(t);o.stop(t+dur+.05);return o;}
  function kick(B,t,v,hard){const g=ac.createGain(),o=ac.createOscillator();o.type='sine';o.frequency.setValueAtTime(hard?190:165,t);o.frequency.exponentialRampToValueAtTime(52,t+.045);o.frequency.exponentialRampToValueAtTime(43,t+.25);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.setValueAtTime(v,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+(hard?.24:.34));
   const sh=ac.createWaveShaper();sh.curve=SOFT;o.connect(sh);sh.connect(g);g.connect(B.dry);o.start(t);o.stop(t+.4);
   const c=ac.createBufferSource();c.buffer=noise;const cf=ac.createBiquadFilter();cf.type='highpass';cf.frequency.value=3000;const cg=ac.createGain();env(cg,t,.0005,v*.25,0,.012);c.connect(cf);cf.connect(cg);cg.connect(B.dry);c.start(t,Math.random());c.stop(t+.03);
   // sidechain: o barramento do baixo/acordes "respira" a cada bumbo (≈6 dB, como nas referências)
   const d=B.duck.gain;d.setValueAtTime(1,Math.max(0,t-.001));d.linearRampToValueAtTime(.42,t+.008);d.setTargetAtTime(1,t+.04,B.beat*.22);}
  function nz(dest,t,dur,v,type,f,q,to,rate){const s=ac.createBufferSource();s.buffer=noise;s.playbackRate.value=rate||1;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(to)fl.frequency.exponentialRampToValueAtTime(to,t+dur);fl.Q.value=q||1;const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(dest);s.start(t,Math.random()*.8);s.stop(t+dur+.02);}
  const hat=(B,t,v,open)=>nz(B.dry,t,open?.2:.045,v,'highpass',open?6300:8000,.7);
  function clap(B,t,v){for(let i=0;i<3;i++)nz(B.dry,t+i*.011,i===2?.16:.025,v*(i===2?1:.6),'bandpass',1500+i*150,1.3);nz(B.wet,t+.03,.25,v*.25,'bandpass',1700,1);}
  function snare(B,t,v){nz(B.dry,t,.12,v,'bandpass',2100,.9);const g=ac.createGain();env(g,t,.001,v*.7,0,.08);g.connect(B.dry);const o=osc('triangle',220,t,.1,g);o.frequency.exponentialRampToValueAtTime(160,t+.08);}
  function crash(B,t,v){nz(B.wet,t,1.8,v,'highpass',5200,.5);nz(B.dry,t,1.2,v*.6,'highpass',7000,.5);}
  function riser(B,t,dur,v){const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=2.2;f.frequency.setValueAtTime(350,t);f.frequency.exponentialRampToValueAtTime(7500,t+dur);const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+dur*.98);g.gain.linearRampToValueAtTime(0,t+dur);s.connect(f);f.connect(g);g.connect(B.wet);g.connect(B.dry);s.start(t);s.stop(t+dur+.02);}
  function downlifter(B,t,v){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=3;f.frequency.setValueAtTime(6000,t);f.frequency.exponentialRampToValueAtTime(300,t+1.4);const g=ac.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.5);s.connect(f);f.connect(g);g.connect(B.wet);s.start(t);s.stop(t+1.6);}
  // BAIXO CRISPY (electro house) — receita medida no baixo de referência
  function bassCrispy(B,m,t,dur,v,open){const f=hz(m),pre=ac.createGain();pre.gain.value=.55;
   osc('sawtooth',f,t,dur,pre);const sq=ac.createGain();sq.gain.value=.38;sq.connect(pre);osc('square',f*2,t,dur,sq);
   const ws=ac.createWaveShaper();ws.curve=CRISP;pre.connect(ws);
   const lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=3;const top=Math.max(1400,9500*open),low=420;
   /* o 'V' de ~100 ms da referência, comprimido em notas curtas para o rasgo aparecer */const vk=Math.min(1,dur/.6);lp.frequency.setValueAtTime(top,t);lp.frequency.exponentialRampToValueAtTime(low,t+.04*vk+.008);lp.frequency.setValueAtTime(low,t+.1*vk+.012);lp.frequency.exponentialRampToValueAtTime(top,t+.15*vk+.03);
   const mid=ac.createBiquadFilter();mid.type='peaking';mid.frequency.value=1000;mid.Q.value=.7;mid.gain.value=-2;
   const p1=ac.createBiquadFilter();p1.type='peaking';p1.frequency.value=3900;p1.Q.value=.9;p1.gain.value=7;/* presença ~3–5 kHz num filtro só */
   const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.setValueAtTime(v,t+Math.max(.004,dur-.006));g.gain.linearRampToValueAtTime(0,t+dur);
   ws.connect(lp);lp.connect(mid);mid.connect(p1);p1.connect(g);g.connect(B.duck);
   const sg=ac.createGain();sg.gain.setValueAtTime(0,t);sg.gain.linearRampToValueAtTime(v*.55,t+.004);sg.gain.setValueAtTime(v*.55,t+Math.max(.005,dur-.006));sg.gain.linearRampToValueAtTime(0,t+dur);osc('sine',f,t,dur,sg);sg.connect(B.duck);}
  // BAIXO RASGADO (electro-trance): fold + formante que fala
  function bassRasgado(B,m,t,dur,v,open){const f=hz(m),pre=ac.createGain();pre.gain.value=.7*(.6+open*.6);
   osc('sawtooth',f,t,dur,pre,7);
   const ws=ac.createWaveShaper();ws.curve=FOLD;pre.connect(ws);
   // um filtro só: passa-baixa ressonante que varre (o "fala" vem da ressonância + dobra de onda)
   const lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=6;lp.frequency.setValueAtTime(900+1500*open,t);lp.frequency.exponentialRampToValueAtTime(2000+4500*open,t+dur*.45);lp.frequency.exponentialRampToValueAtTime(700+1200*open,t+dur);
   const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(v*.35,t+dur*.8);g.gain.linearRampToValueAtTime(0,t+dur);ws.connect(lp);lp.connect(g);g.connect(B.duck);
   osc('sine',f,t,dur,g);/* fundamental limpa por baixo da dobra */}
  function bassSub(B,m,t,dur,v){const g=ac.createGain();env(g,t,.08,v,dur*.7,dur*.3);osc('sine',hz(m),t,dur,g);g.connect(B.duck);}
  // LEADS
  function leadPluck(B,m,t,dur,v,bright){const f=hz(m),g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=4;lp.frequency.setValueAtTime(5500*bright,t);lp.frequency.exponentialRampToValueAtTime(900,t+Math.max(.12,dur*.7));
   [-9,0,9].forEach(d=>osc('sawtooth',f,t,dur,lp,d));const sq=ac.createGain();sq.gain.value=.5;sq.connect(lp);osc('square',f/2,t,dur,sq);
   lp.connect(g);env(g,t,.003,v,dur*.25,dur*.75+.05);g.connect(B.duck);const w=ac.createGain();w.gain.value=.35;g.connect(w);w.connect(B.wet);}
  function leadSuper(B,m,t,dur,v,bright){const f=hz(m),g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=1;lp.frequency.setValueAtTime(2500*bright,t);lp.frequency.linearRampToValueAtTime(6500*bright,t+dur*.5);
   [-22,-9,0,9,22].forEach(d=>osc('sawtooth',f,t,dur+.08,lp,d+(Math.random()*4-2)));osc('sawtooth',f*2,t,dur+.08,lp,3);
   const sh=ac.createWaveShaper();sh.curve=SOFT;lp.connect(sh);sh.connect(g);env(g,t,.012,v*.55,dur*.6,dur*.4+.12);g.connect(B.duck);const w=ac.createGain();w.gain.value=.5;g.connect(w);w.connect(B.wet);}
  function bell(B,m,t,dur,v){const f=hz(m);[1,2.01,3.98].forEach((k,i)=>{const g=ac.createGain();env(g,t,.004,v/(1+i*1.6),.02,dur*(1.2-i*.3));osc('sine',f*k,t,dur*1.3,g);g.connect(B.dry);const w=ac.createGain();w.gain.value=.6;g.connect(w);w.connect(B.wet);});}
  function stab(B,notes,t,dur,v,bright){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(3800*bright,t);lp.frequency.exponentialRampToValueAtTime(700,t+dur);lp.Q.value=2;const g=ac.createGain();env(g,t,.002,v,dur*.2,dur*.8);
   notes.forEach(m=>{osc('sawtooth',hz(m),t,dur,lp,-7);osc('sawtooth',hz(m),t,dur,lp,7);});lp.connect(g);g.connect(B.duck);const w=ac.createGain();w.gain.value=.3;g.connect(w);w.connect(B.wet);}
  function pad(B,notes,t,dur,v,bright){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900*bright,t);lp.frequency.linearRampToValueAtTime(2200*bright,t+dur*.6);lp.frequency.linearRampToValueAtTime(1000*bright,t+dur);const g=ac.createGain();
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(1.2,dur*.35));g.gain.setValueAtTime(v,t+dur*.8);g.gain.linearRampToValueAtTime(0,t+dur+.4);
   notes.forEach(m=>{osc('sawtooth',hz(m),t,dur+.5,lp,-11);osc('triangle',hz(m),t,dur+.5,lp,10);});lp.connect(g);g.connect(B.duck);const w=ac.createGain();w.gain.value=.6;g.connect(w);w.connect(B.wet);}

  // ----- barramentos do loop (sidechain + eco) -----
  function buses(out,t,len,beat){const dry=ac.createGain(),duck=ac.createGain(),wet=ac.createGain();
   // brilho de master: as referências têm 2–12 kHz bem mais presentes que um mix cru de Web Audio (+5 dB de prateleira)
   const shelf=ac.createBiquadFilter();shelf.type='highshelf';shelf.frequency.value=2800;shelf.gain.value=5;dry.connect(shelf);shelf.connect(out);duck.connect(dry);
   const d=ac.createDelay(2);d.delayTime.value=beat*.75;const fb=ac.createGain();fb.gain.setValueAtTime(.32,t);fb.gain.setValueAtTime(.32,t+len);fb.gain.linearRampToValueAtTime(0,t+len+3);
   const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=380;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;
   wet.connect(hp);hp.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);const ret=ac.createGain();ret.gain.value=.55;lp.connect(ret);ret.connect(out);
   return {dry,duck,wet,beat};}

  // ----- humanização -----
  function vel(r,step,base){const acc=step%4===0?1:step%2===0?.82:.68;return base*acc*(.93+r()*.12);}
  function quando(s,t0,step,sx,tight){const v=t0+step*sx+(step%2===1?s.swing*sx*2:0);return tight?v:v+(s.r()-.5)*.006;}

  // ----- um loop de 4 compassos -----
  function loop(o){const genre=GEN[o.genre]?o.genre:'eh',region=REGIAO[o.region]?o.region:'cidade';
   if(!song||song.genre!==genre||song.region!==region||loopN>=song.total){song=novaFaixa(genre,region);loopN=0;}
   const s=song,r=s.r,sec=secaoDe(s,loopN),beat=60/s.bpm,sx=beat/4,len=16*beat,t=o.t,B=buses(o.out,t,len,beat),br=s.R.brilho;
   const nomeSec=sec.nome,isDrop=/drop/.test(nomeSec),isBuild=nomeSec==='build',isBreak=nomeSec==='break'||nomeSec==='ponte',isIntro=nomeSec==='intro',isOutro=nomeSec==='outro',dropB=nomeSec==='dropB';
   // harmonia: drop B troca para a progressão do levante na 2ª metade
   const prog=PROG[(dropB&&sec.k>=2)||nomeSec==='tema2'?s.progB:s.progA].c;
   // ritmo harmônico medido nas referências: o baixo troca de raiz em ~0,45 dos compassos no electro (1 acorde a cada 2 compassos)
   // e em ~0,25 no trance (1 acorde a cada 4). Intro/outro seguram mais.
   const hr=isBreak||genre==='amb'?2:genre==='psy'?4:(isIntro||isOutro)?4:2;
   // levante: o último acorde do drop B vira V maior (sensível) e puxa de volta para o i da próxima seção
   const acordeDe=b=>{const i=Math.floor((sec.k*4+b)/hr)%4;if(dropB&&sec.k===sec.n-1&&i===3&&s.R.escala!=='phryg')return [7,'M'];return prog[i];};
   // energia 0..1 ao longo da faixa (sobe no build, máximo no drop B)
   const en=isIntro?.35+.15*sec.k:isBuild?.6:isDrop?(dropB?.95:.85):isBreak?.4:isOutro?.45-.15*sec.k:.6;
   // centro melódico: sobe 1 grau na 2ª metade de cada drop; o drop B já começa 2 graus acima (progressão de melodia)
   const lift=(isDrop?(dropB?2:0)+(sec.k>=2?1:0):0)+(genre==='amb'&&nomeSec==='tema2'?2:0);
   const sobe=(loopN%2===0); // a resposta alterna: sobe num loop, desce no outro
   E.TRILHA_AGORA={faixa:s.nome,genero:s.G.nome,tom:NOMES[s.tonica]+' '+({minor:'menor',harm:'menor harmônica',dorian:'dórico',phryg:'frígio'}[s.R.escala]||''),bpm:s.bpm,secao:nomeSec,loop:loopN,de:s.total,progressao:PROG[s.progA].nome+(s.progB?' → '+PROG[s.progB].nome:'')};

   for(let b=0;b<4;b++){const tb=t+b*16*sx,ch=acordeDe(b),chRoot=ch[0],bar=sec.k*4+b,ultimoBarSec=(sec.k===sec.n-1&&b===3);
    // ---------- bateria ----------
    if(genre!=='amb'){
     const kickOn=!isBreak&&!(isBuild&&b===3);/* intro começa no bumbo seco, como faixa de DJ */
     for(let q=0;q<4;q++){const st=q*4,tt=t+(b*16+st)*sx;
      if(kickOn&&!(ultimoBarSec&&isDrop&&q===3&&r()<.5))kick(B,tt,vel(r,st,.68)*(isOutro?.85:1),genre==='psy');
      if(isBreak&&b>=2&&q===0&&sec.k===sec.n-1)kick(B,tt,.35,false);}
     // chimbal: aberto no contratempo; fechado em 16 avos com ghost notes nos drops (um elemento novo por vez)
     const hatsOn=!isBreak&&!(isIntro&&sec.k===0&&b<2);
     for(let st=0;st<16;st++){const tt=quando(s,t,b*16+st,sx);
      if(hatsOn&&st%4===2)hat(B,tt,vel(r,st,.27)*(.8+en*.3),true);
      if(hatsOn&&(isDrop||isOutro||genre==='psy')&&st%2===1&&r()<.85)hat(B,tt,vel(r,st,.12),false);
      // 2ª metade do drop: entra UM elemento novo (ride no contratempo)
      if(isDrop&&sec.k>=2&&st%4===2)nz(B.wet,tt,.35,vel(r,st,.05),'bandpass',6200,1.4);
      if(hatsOn&&isDrop&&st%4===0&&b%2===1&&r()<.3)hat(B,tt+sx*.5,.02,false);}
     // clap no 2 e no 4 (no intro só a partir do 2º loop)
     if(!isBreak&&!(isIntro&&sec.k===0))for(const st of [4,12]){const tt=t+(b*16+st)*sx;if(!(isBuild&&b===3))clap(B,tt,vel(r,st,.32));}
     // virada a cada 8 compassos: rufada curta no último tempo
     if((bar%8===7)&&isDrop&&!ultimoBarSec){for(let k=0;k<4;k++)snare(B,t+(b*16+12+k)*sx,.08+k*.03);}
     if(isBuild){const den=[4,2,1,1][b];for(let st=0;st<16;st+=den)snare(B,quando(s,t,b*16+st,sx,true),.05+.1*(b/4+st/64));}
    }
    // ---------- harmonia (acordes) ----------
    const vo=voicing(s,ch);
    if(genre==='amb'||isBreak){if(b%2===0)pad(B,vo,tb,2*16*sx,(genre==='amb'?.035:.04)*br,br);}
    else if(isDrop||(isIntro&&sec.k===1)||isOutro){ // stabs no contratempo (electro) / pad picotado (trance)
     if(genre==='eh'){for(const st of [2,6,10,14]){if(isIntro&&st!==6&&st!==14)continue;if(r()<(st===14&&b%2===1?.5:1))stab(B,vo.map(m=>m+12),quando(s,t,b*16+st,sx),sx*1.6,vel(r,st,.04)*br,br);}}
     else{for(let st=0;st<16;st+=2)if(st%4!==0)stab(B,vo,quando(s,t,b*16+st,sx,true),sx*1.3,.016*br,br*.8);}}
    else if(isBuild&&b>=2)pad(B,vo,tb,16*sx,.03*br,br);
    // ---------- baixo ----------
    const bpat=s.bassPat[b===3?1:0],rootM=33+((s.tonica+chRoot)%12),openNow=isBuild?.25+.2*b:isIntro?.25+.25*sec.k:isOutro?.4:en;
    if(genre==='amb'){if(b%2===0)bassSub(B,rootM,tb,2*16*sx,.16);}
    else if(isBreak){if(b%2===0)bassSub(B,rootM,tb,2*16*sx,.12);}
    else if(!(isBuild&&b===3)&&!(isIntro&&sec.k===0)){const vb=isIntro?.6:1;for(let st=0;st<16;st++){const c=bpat[st];if(!c||c==='.'||c==='-'||c===' ')continue;let len2=1;while(st+len2<16&&bpat[st+len2]==='-')len2++;
      const m=rootM+(c==='o'?12:c==='5'?7:0),tt=quando(s,t,b*16+st,sx,true),d=len2*sx*.92;
      if(genre==='eh')bassCrispy(B,m,tt,d,vel(r,st,.2)*vb,openNow+(isDrop&&sec.k>=2?.1:0));else bassRasgado(B,m,tt,d,vel(r,st,.17)*vb,openNow*(.6+.4*Math.sin((bar+st/16)*Math.PI/4)**2));}}
    // ---------- melodia (motivo → sequência → repetição → resposta) ----------
    const melodia=isDrop||isBreak||(genre==='amb'&&nomeSec!=='intro')||(isBuild&&b<2&&genre!=='amb')||(isIntro&&sec.k===1&&b>=2);
    if(melodia){const resposta=b===3,cel=resposta?s.resp:s.cel,ons=[...cel].map((c,i)=>c==='x'?i:-1).filter(i=>i>=0);
     // grau-base do acorde atual (a sequência acompanha a harmonia)
     const pc=((chRoot%12)+12)%12,rootDeg=Math.max(0,s.escala.indexOf(pc));
     let notas=ons.map((st,i)=>s.cont[Math.min(i,s.cont.length-1)]);
     if(b===2)notas=notas.map((x,i)=>i===notas.length-1?x+(sobe?1:-1):x);
     if(resposta){const alvo=sobe?4:-1;notas=notas.map((x,i)=>Math.round(x+(alvo-x)*(i/(Math.max(1,notas.length-1)))*.8));notas[notas.length-1]=sobe?Math.max(4,notas[0]+2):Math.min(0,notas[0]-2);}
     const oct=s.leadOct+(dropB&&sec.k>=2&&genre!=='amb'?12:0),half=isBreak||genre==='amb'?2:1;
     if(!(half===2&&b%2===1))ons.forEach((st,i)=>{const stp=st*half;
      const d=(ons[i+1]!=null?(ons[i+1]-st):3)*sx*half*.9,m=encaixa(s,grau(s,notas[i]+rootDeg+lift,oct-12));
      const tt=quando(s,t,b*16+stp,sx),v=vel(r,st,.11)*(isBreak?.8:1);
      if(genre==='amb')bell(B,m,tt,Math.max(.4,d*1.4),.06*br);
      else if(genre==='psy')leadSuper(B,m,tt,Math.max(.09,d),v*.9*(isBuild?.6:1),br);
      else leadPluck(B,m,tt,Math.max(.08,d),v*1.4*(isBuild?.55:1),br);});}
    if(genre==='amb'&&b%2===1&&r()<.6)bell(B,grau(s,4+lift,84),tb+8*sx,1.2,.025*br);
    // ---------- FX de transição ----------
    if(isBuild&&b===0)riser(B,tb,4*16*sx-sx*2,.09);
    if((isDrop||nomeSec==='tema'||nomeSec==='tema2')&&sec.k===0&&b===0)crash(B,tb,.13);
    if(isBreak&&sec.k===0&&b===0)downlifter(B,tb,.1);
   }
   loopN++;return len;}

  return {loop,loopLen:g=>16*60/((song&&song.genre===g?song.bpm:(GEN[g]||GEN.eh).bpm)),proxima:()=>{loopN=1e9;},info:()=>E.TRILHA_AGORA,semente:v=>{seedBase=v>>>0;songCount=0;song=null;loopN=0;}};
 }
 E.COMPOSITOR_LIB={create,PROG,REGIAO,GEN,FORMA};
})(typeof window!=='undefined'?window:globalThis);
