/* ===== Lendas do Oriente no celular (branch celular/lendas-oriente-rework) =====
   Tudo de celular fica neste arquivo; o motor (14-motor.js) não foi alterado.
   - Instala como app (manifest.webmanifest + sw.js).
   - No toque: analógico à esquerda (vira as setas), botões de ação à direita, toque no chão anda/ataca
     (o motor já trata o toque como clique), dois dedos giram a câmera e a pinça dá zoom.
   - Tela acesa durante a partida (Wake Lock) e aviso para deitar o celular.
   - HUD compacto no toque (esconde Atq/Def/Exp/Gold e os botões C/I/S/T/B/H/Esc, que já estão na barra de cima).
     ?hudcompleto volta ao HUD inteiro (fica guardado); ?hudcompacto liga de novo.
   - Qualidade pelo aparelho: resolução interna menor em celular com pouca memória ou poucos núcleos.
     ?qualidade=baixa|media|alta força um nível (fica guardado); ?qualidade=auto volta ao automático.
   Forçar no PC: adicione ?toque ao endereço. Desligar no celular: ?semtoque. */
(()=>{
'use strict';
const E=window.E||(window.E={});
const url=location.search+location.hash;

// ---------- app instalável ----------
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

const toque=!/[?&#]semtoque\b/.test(url)&&(/[?&#]toque\b/.test(url)||matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0);
E.CELULAR={toque};
if(!toque)return;
document.documentElement.classList.add('lc-toque');

// ---------- estilo ----------
const css=`
html.lc-toque,html.lc-toque body{overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
html.lc-toque canvas{touch-action:none}
#lcCtl{position:fixed;inset:0;pointer-events:none;z-index:60;display:none;font:800 12px 'Nunito Sans',sans-serif;color:#f3e6c4}
#lcCtl.on{display:block}
#lcCtl .lc-b,#lcTop .lc-b{pointer-events:auto;touch-action:none;position:absolute;display:grid;place-items:center;border-radius:50%;
 background:radial-gradient(circle at 35% 30%,#4a3f2bcc,#15120ccc);border:2px solid #c9a75acc;box-shadow:0 3px 10px #0008;
 color:#f3e6c4;font:inherit;text-shadow:0 1px 2px #000;letter-spacing:.3px;padding:0}
#lcCtl .lc-b.on,#lcCtl .lc-b:active,#lcTop .lc-b.on,#lcTop .lc-b:active{background:radial-gradient(circle at 35% 30%,#8a6b30ee,#3a2c12ee);border-color:#ffd56d}
#lcJoy{pointer-events:auto;touch-action:none;position:absolute;left:calc(18px + env(safe-area-inset-left));bottom:calc(var(--lc-base,112px) + env(safe-area-inset-bottom));
 width:116px;height:116px;border-radius:50%;background:radial-gradient(circle,#0000 52%,#c9a75a33 53%,#15120c66 70%);border:2px solid #c9a75a88}
#lcKnob{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;
 background:radial-gradient(circle at 35% 30%,#e9cf8a,#8a6b30);box-shadow:0 2px 8px #000a;transition:transform .06s}
#lcCtl .lc-g{width:66px;height:66px;font-size:13px}
#lcCtl .lc-m{width:48px;height:48px;font-size:10px}
#lcTop .lc-s{width:46px;height:30px;font:800 10px 'Nunito Sans',sans-serif;border-radius:9px;color:#f3e6c4;text-shadow:0 1px 2px #000;padding:0;
 background:radial-gradient(circle at 35% 30%,#4a3f2bdd,#15120cdd)!important;border:2px solid #c9a75acc;box-shadow:0 3px 10px #0008}
/* a barra de cima fica acima do mapa e dos painéis: MENU (Esc) fecha o que estiver aberto */
#lcTop{position:fixed;z-index:9000;display:none;top:calc(8px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right));gap:6px}
#lcTop.on{display:flex}
#lcTop .lc-b{position:static}
#lcDeite{position:fixed;inset:0;z-index:9999;display:none;place-items:center;text-align:center;padding:30px;
 background:#0b0a08f2;color:#f3e6c4;font:700 18px Cinzel,serif}
#lcDeite span{display:block;font:400 14px 'Nunito Sans',sans-serif;margin-top:10px;color:#c5bcaa}
@media (orientation:portrait){html.lc-toque.lc-jogo #lcDeite{display:grid}}
/* HUD compacto: a 2ª linha da barra de baixo (atributos + botões de painel) sai; os painéis ficam na barra de cima */
html.lc-hudc #hud .wy-row2{display:none!important}
#lcTop .lc-b{position:relative}
#lcTop .lc-n{position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;padding:0 3px;border-radius:8px;background:#d9472b;color:#fff;
 font:800 10px/16px 'Nunito Sans',sans-serif;text-align:center;box-shadow:0 1px 4px #000a;display:none}
#lcTop .lc-n.on{display:block}
`;
const st=document.createElement('style');st.id='lc-celular-css';st.textContent=css;document.head.appendChild(st);

// ---------- teclas virtuais ----------
const down=new Set();
function tecla(k,on){
  if(on===down.has(k))return;on?down.add(k):down.delete(k);
  const code=k===' '?'Space':k.length===1?'Key'+k.toUpperCase():k;
  dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,code,bubbles:true,cancelable:true}));}
function toqueRapido(k){tecla(k,true);setTimeout(()=>tecla(k,false),60);}
function soltarTudo(){[...down].forEach(k=>tecla(k,false));}
E.CELULAR.tecla=tecla;

// ---------- montagem ----------
const ctl=document.createElement('div');ctl.id='lcCtl';
// bottom é medido a partir do topo da barra de baixo do HUD (--lc-base, calculada em tique())
const dir=(r,b)=>`right:calc(${r}px + env(safe-area-inset-right));bottom:calc(var(--lc-base,112px) + ${b}px + env(safe-area-inset-bottom))`;
const topo=document.createElement('div');topo.id='lcTop';
topo.innerHTML=`<button class="lc-b lc-s" data-k="m">MAPA</button><button class="lc-b lc-s" data-k="i">BOLSA</button><button class="lc-b lc-s" data-k="s">HAB.</button><button class="lc-b lc-s" data-k="c">PERS.<span class="lc-n" id="lcPts"></span></button><button class="lc-b lc-s" data-k="t">CÂM.</button><button class="lc-b lc-s" data-k="Escape">MENU</button>`;
ctl.innerHTML=`<div id="lcJoy"><div id="lcKnob"></div></div>
<button class="lc-b lc-g" data-k="a" style="${dir(178,4)}">ATACA</button>
<button class="lc-b lc-m" data-k="v" style="${dir(250,60)}">ALVO</button>
<button class="lc-b lc-m" data-k=" " data-segura="1" style="${dir(256,0)}">PULO</button>
<button class="lc-b lc-m" data-k="z" style="${dir(190,80)}">CORRE</button>
<button class="lc-b lc-m" data-k="e" style="${dir(130,60)}">USAR</button>`;
const deite=document.createElement('div');deite.id='lcDeite';
deite.innerHTML='<div>Deite o celular ⟲<span>O Lendas do Oriente se joga na horizontal.</span></div>';
function montar(){document.body.appendChild(ctl);document.body.appendChild(topo);document.body.appendChild(deite);}
document.body?montar():addEventListener('DOMContentLoaded',montar);

function aperto(e){const b=e.target.closest('[data-k]');if(!b)return;e.preventDefault();e.stopPropagation();
  b.classList.add('on');const k=b.dataset.k;
  if(b.dataset.segura){tecla(k,true);const fim=()=>{tecla(k,false);b.classList.remove('on');b.removeEventListener('pointerup',fim);b.removeEventListener('pointercancel',fim);};
    try{b.setPointerCapture(e.pointerId);}catch(_){}b.addEventListener('pointerup',fim);b.addEventListener('pointercancel',fim);return;}
  toqueRapido(k);if(navigator.vibrate)try{navigator.vibrate(8);}catch(_){}
  setTimeout(()=>b.classList.remove('on'),140);}
[ctl,topo].forEach(el=>{el.addEventListener('pointerdown',aperto);el.addEventListener('contextmenu',e=>e.preventDefault());});

// ---------- analógico ----------
const joy=ctl.querySelector('#lcJoy'),knob=ctl.querySelector('#lcKnob');let joyId=null;
function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;
  let dx=(e.clientX-cx)/R,dy=(e.clientY-cy)/R;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}
  knob.style.transform=`translate(${dx*R*.62}px,${dy*R*.62}px)`;
  const on=m>.32,a=Math.atan2(dy,dx),c=Math.cos(a),s=Math.sin(a),lim=Math.cos(Math.PI*3/8);
  // 8 direções: cada seta liga quando o ângulo cai no setor dela
  tecla('ArrowRight',on&&c>lim);tecla('ArrowLeft',on&&c<-lim);tecla('ArrowDown',on&&s>lim);tecla('ArrowUp',on&&s<-lim);}
function joyEnd(){joyId=null;knob.style.transform='';['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].forEach(k=>tecla(k,false));}
joy.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();joyId=e.pointerId;try{joy.setPointerCapture(e.pointerId);}catch(_){}joyMove(e);});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e);});
joy.addEventListener('pointerup',e=>{if(e.pointerId===joyId)joyEnd();});
joy.addEventListener('pointercancel',e=>{if(e.pointerId===joyId)joyEnd();});

// ---------- câmera com dois dedos (girar) e pinça (zoom) ----------
// O motor gira a câmera com "botão direito + arrastar" (só na câmera 3D); um ponteiro falso faz esse papel.
let cam3d=true;try{cam3d=!(JSON.parse(localStorage.getItem('lendas_v1_opts')||'{}').cam2d);}catch(_){}
let zoom=16;
addEventListener('keydown',e=>{if((e.key||'').toLowerCase()==='t'&&!e.repeat&&!/INPUT|TEXTAREA/.test(e.target.tagName||''))cam3d=!cam3d;},true);
addEventListener('click',e=>{if(e.target&&e.target.id==='bCam')cam3d=!cam3d;},true);
const dedos=new Map();let gesto=null;const FALSO=987654;
function meio(){const p=[...dedos.values()];return{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};}
function falso(tipo,x,y,alvo){(alvo||E.canvas).dispatchEvent(new PointerEvent(tipo,{pointerId:FALSO,pointerType:'mouse',button:tipo==='pointermove'?-1:2,buttons:tipo==='pointerup'?0:2,clientX:x,clientY:y,bubbles:true,cancelable:true}));}
function noCanvas(e){return E.canvas&&e.target===E.canvas&&e.pointerType==='touch';}
addEventListener('pointerdown',e=>{if(!noCanvas(e))return;dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(dedos.size===2){e.stopImmediatePropagation();const m=meio();gesto={x0:m.x,y0:m.y,d0:m.d,z0:zoom,girando:false};}
  else if(dedos.size>2)e.stopImmediatePropagation();},true);
addEventListener('pointermove',e=>{if(!dedos.has(e.pointerId))return;dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(!gesto||dedos.size<2)return;e.stopImmediatePropagation();const m=meio();
  if(gesto.d0>20&&Math.abs(m.d/gesto.d0-1)>.12){zoom=Math.max(9,Math.min(36,gesto.z0*gesto.d0/m.d));if(E.setZoom)E.setZoom(zoom);}
  if(cam3d){if(!gesto.girando&&Math.hypot(m.x-gesto.x0,m.y-gesto.y0)>10){gesto.girando=true;falso('pointerdown',gesto.x0,gesto.y0);}
    if(gesto.girando)falso('pointermove',m.x,m.y);}},true);
function fimDedo(e){if(!dedos.has(e.pointerId))return;dedos.delete(e.pointerId);
  if(gesto){e.stopImmediatePropagation();if(dedos.size<2){if(gesto.girando)falso('pointerup',0,0,window);gesto=null;}}}
addEventListener('pointerup',fimDedo,true);addEventListener('pointercancel',fimDedo,true);
E.CELULAR.zoom=()=>zoom;

// ---------- HUD compacto ----------
function guardado(chave,param,valores){let v=null;try{v=localStorage.getItem(chave);}catch(_){}
  const m=url.match(new RegExp('[?&#]'+param+'(?:=([a-z]+))?\\b'));
  if(m){v=m[1]||'1';if(valores&&!valores.includes(v))v=null;try{v&&v!=='auto'?localStorage.setItem(chave,v):localStorage.removeItem(chave);}catch(_){}}
  return v;}
let hudc=true;
if(/[?&#]hudcompleto\b/.test(url)){hudc=false;try{localStorage.setItem('lendas_cel_hud','completo');}catch(_){}}
else if(/[?&#]hudcompacto\b/.test(url)){try{localStorage.removeItem('lendas_cel_hud');}catch(_){}}
else{try{hudc=localStorage.getItem('lendas_cel_hud')!=='completo';}catch(_){}}
document.documentElement.classList.toggle('lc-hudc',hudc);
E.CELULAR.hudCompacto=()=>hudc;
// o motor só reajusta a escala da barra de baixo no resize: avisa uma vez quando o HUD aparece
// e, no compacto, limita a barra a 22% da altura (o motor deixa até 30%), para sobrar mais tela para o jogo
function barraHud(){const b=document.getElementById('hSlots');if(!b)return null;let el=b;while(el.parentElement&&el.parentElement.id!=='hud')el=el.parentElement;return el;}
function encolherHud(){if(!hudc)return;const el=barraHud();if(!el)return;
  const z=parseFloat(el.style.zoom)||1,h=el.getBoundingClientRect().height/z;if(!h)return;
  const k=Math.min(z,innerHeight*.22/h);if(k<z-.005){el.style.zoom=String(k);
    document.documentElement.style.setProperty('--hudBottom',Math.round(innerHeight-el.getBoundingClientRect().top)+'px');}}
addEventListener('resize',()=>setTimeout(encolherHud,0));
let hudAjustado=false;
function ajustarHud(){if(hudAjustado||!document.getElementById('hSlots'))return;hudAjustado=true;
  dispatchEvent(new Event('resize'));setTimeout(()=>dispatchEvent(new Event('resize')),400);}
E.CELULAR.encolherHud=encolherHud;
// bolinha de pontos para distribuir (o motor mostra em #hPts, que some junto com a 2ª linha)
function pontos(){const o=document.getElementById('hPts'),n=document.getElementById('lcPts');if(!o||!n)return;
  const t=(o.textContent||'').trim();n.textContent=t;n.classList.toggle('on',!!t&&t!=='0');}

// ---------- qualidade pelo aparelho ----------
// O motor já baixa a resolução até 80% se o FPS cair; aqui um fator a mais multiplica tudo em aparelho fraco.
// set/getPixelRatio do renderer são embrulhados para o motor continuar vendo os próprios números.
const NIVEIS={alta:1,media:.85,baixa:.7};
function nivelAuto(){const mem=navigator.deviceMemory||0,cpu=navigator.hardwareConcurrency||0;
  if((mem&&mem<=2)||(cpu&&cpu<=4))return'baixa';if((mem&&mem<=4)||(cpu&&cpu<=6))return'media';return'alta';}
const forcado=guardado('lendas_cel_qualidade','qualidade',['baixa','media','alta','auto']);
const nivel=forcado&&NIVEIS[forcado]?forcado:nivelAuto(),fator=NIVEIS[nivel];
E.CELULAR.qualidade={nivel,fator,auto:!(forcado&&NIVEIS[forcado])};
function embrulharRenderer(){const r=E.r;if(!r||r.__lcFator||fator===1)return;
  const set=r.setPixelRatio.bind(r),get=r.getPixelRatio.bind(r);r.__lcFator=fator;
  r.setPixelRatio=v=>set(v*fator);r.getPixelRatio=()=>get()/fator;
  r.setPixelRatio(get());r.setSize(innerWidth,innerHeight);}

// ---------- estado da partida: mostrar controles, tela acesa ----------
let lock=null,pedindo=false,ultimaFalha=0;
async function pedirTela(){if(lock||pedindo||!navigator.wakeLock||document.visibilityState!=='visible'||Date.now()-ultimaFalha<15000)return;
  pedindo=true;try{lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;});}catch(_){ultimaFalha=Date.now();}pedindo=false;}
function soltarTela(){if(lock){lock.release().catch(()=>{});lock=null;}}
function emJogo(){const h=document.getElementById('hud');if(!h||!h.isConnected)return false;const cs=getComputedStyle(h);if(cs.display==='none'||cs.visibility==='hidden')return false;
  return !document.querySelector('.screen.on:not(#none)');}
E.CELULAR.emJogo=emJogo;E.CELULAR.tela=()=>!!lock;
function base(){const b=document.querySelector('#hud #hSlots');if(!b)return;let t=innerHeight;let el=b;while(el.parentElement&&el.parentElement.id!=='hud')el=el.parentElement;
  const r=el.getBoundingClientRect();if(r.height)t=Math.min(t,r.top);document.documentElement.style.setProperty('--lc-base',Math.max(8,Math.round(innerHeight-t+6))+'px');}
function tique(){const j=emJogo();embrulharRenderer();if(j){ajustarHud();encolherHud();pontos();base();}ctl.classList.toggle('on',j);topo.classList.toggle('on',j);document.documentElement.classList.toggle('lc-jogo',j);
  if(j)pedirTela();else{soltarTela();if(down.size)soltarTudo();}}
setInterval(tique,500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'){soltarTudo();joyEnd();}else tique();});
})();
