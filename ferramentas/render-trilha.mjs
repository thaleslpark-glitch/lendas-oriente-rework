// Renderiza faixas do compositor (js/45-compositor.js) para WAV, sem tocar o jogo.
// Uso: node ferramentas/render-trilha.mjs <genero eh|psy|amb> <regiao> <semente> <saida.wav> [loops]
// Precisa do Playwright (Chromium). Roda com OfflineAudioContext: o resultado é idêntico ao que o jogo agenda.
import {createRequire} from 'module';import {execSync} from 'child_process';
let chromium;try{({chromium}=await import('playwright'));}catch(e){const g=execSync('npm root -g').toString().trim();({chromium}=createRequire(g+'/')('playwright'));}
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const [genre='eh',region='cidade',seed='1',out='trilha.wav',loopsArg]=process.argv.slice(2);
const browser=await chromium.launch();const page=await browser.newPage();
await page.setContent('<html><body></body></html>');
await page.addScriptTag({path:path.join(dir,'..','js','45-compositor.js')});
const res=await page.evaluate(async ({genre,region,seed,loopsArg})=>{
 const L=window.E.COMPOSITOR_LIB,bpm=L.GEN[genre].bpm+4,forma=L.FORMA[genre].reduce((a,x)=>a+x[1],0),loops=+loopsArg||forma;
 const sr=44100,dur=loops*16*60/(bpm-4)+4;const ac=new OfflineAudioContext(2,Math.ceil(sr*dur),sr);
 const bus=ac.createGain();bus.gain.value=.9;const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;bus.connect(comp);comp.connect(ac.destination);
 const C=L.create({ac,seed:+seed});let t=.05;const log=[];
 for(let i=0;i<loops;i++){const len=C.loop({out:bus,genre,region,t});log.push({...window.E.TRILHA_AGORA,t:+t.toFixed(2)});t+=len;}
 const buf=await ac.startRendering();const n=Math.ceil(t*sr)+sr;const L0=buf.getChannelData(0).slice(0,n),R0=buf.getChannelData(1).slice(0,n);
 let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(L0[i]),Math.abs(R0[i]));const k=pk>0?.89/pk:1;
 const pcm=new Int16Array(n*2);for(let i=0;i<n;i++){pcm[2*i]=Math.round(L0[i]*k*32767);pcm[2*i+1]=Math.round(R0[i]*k*32767);}
 let s='';const u=new Uint8Array(pcm.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));
 return {b64:btoa(s),sr,n,log,peak:pk};},{genre,region,seed,loopsArg});
const data=Buffer.from(res.b64,'base64');const h=Buffer.alloc(44);
h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(res.sr,24);h.writeUInt32LE(res.sr*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
fs.writeFileSync(out,Buffer.concat([h,data]));
const secs=[];for(const l of res.log){if(!secs.length||secs[secs.length-1].secao!==l.secao)secs.push(l);}
console.log(JSON.stringify({arquivo:out,faixa:res.log[0].faixa,genero:res.log[0].genero,tom:res.log[0].tom,bpm:res.log[0].bpm,progressao:res.log[0].progressao,pico:+res.peak.toFixed(3),secoes:secs.map(x=>x.secao+'@'+x.t+'s')}));
await browser.close();
