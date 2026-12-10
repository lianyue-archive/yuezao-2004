import {canvas,clamp,crt,draw,fill,fitCanvas,frame,lines,loaded,noisePainter,panel,picture,rand,ruled,sized,smooth,stroke,trackSignal,type,wobble} from './paint.js?v=3';
import {finalScene,pageAudio,prepareFinale} from './finale.js?v=4';

const cap = {
  phone: '通话记录截图',
  portal: '月噪县信息港提示',
  stairs: '楼道照片对比',
  finale: '离线快照'
};
const archive = 'media/archive/';
const portal = 'media/portal/';
const mediaFx = 'media/fx/';
const durations = {phone:4.95,portal:10.8,stairs:10.8,finale:35.2};

let rasterizer;
async function snapshot(target, aspect) {
  if (!target) return null;
  if (!rasterizer) {
    rasterizer = import('./html2canvas.min.js').then(() => globalThis.html2canvas);
  }
  const render = await rasterizer;
  if (typeof render !== 'function') return null;
  // Capture the first visible screen and its actual CSS. Page controls remain in the real DOM.
  const bounds=target.getBoundingClientRect();
  const height=Math.min(bounds.height,Math.max(330,bounds.width/aspect));
  return render(target, {scale:Math.min(1.25,1100/Math.max(340,bounds.width)),width:bounds.width,height,backgroundColor:'#fbfaf8',logging:false,imageTimeout:2500,
    ignoreElements: el => {
      const collapsed=el.closest('details:not([open])');
      return !!el.closest('.fx-stage,.archive-echo,[data-fx-overlay]') ||
        !!(collapsed&&collapsed!==el&&!el.closest('summary'));
    }});
}

function addStyles() {
  if (document.querySelector('link[data-arg-reel-styles]')) return;
  const link = document.createElement('link');
  link.rel='stylesheet';link.href='fx/reels.css?v=3';link.dataset.argReelStyles='';
  document.head.append(link);
}

function phone(ctx, t, w, h, still) {
  const area=sized(still.poster,frame(w*.018,h*.018,w*.964,h*.91),'contain');
  fill(ctx,'#191d27',frame(0,0,w,h));
  ctx.save();
  ctx.translate(area.x,area.y);
  phoneScreen(ctx,t,area.w,area.h,still);
  ctx.restore();
}

function phoneScreen(ctx, t, w, h, still) {
  const {poster, reduced, noise}=still;
  const area=frame(0,0,w,h);
  fill(ctx,'#eeeef0',area);
  if (loaded(poster)) draw(ctx,poster,area,'stretch');
  else {
    type(ctx,'14:16',w*.045,h*.047,w*.028,'#2c2b35',undefined,700);
    type(ctx,'最近通话',w*.057,h*.137,w*.064,'#242530',undefined,700);
    type(ctx,'无通话记录',w*.5,h*.54,w*.038,'#88868e',undefined,500,'center');
  }
  if (t<1.72 || t>=3.58) return;
  const startY=h*(156/680), endY=h*(624/680);
  const active = reduced ? 1 : smooth(t,1.73,2.53);
  const jump = reduced ? 0 : smooth(t,2.15,2.62)*(1-smooth(t,3.23,3.58));
  fill(ctx,'#f0f0f3',frame(0,startY,w,endY-startY));
  const rows=9;
  const rowH = (endY-startY)/rows;
  for (let i=0;i<rows;i++) {
    if (i>=Math.ceil(active*rows)) break;
    const y=startY+rowH*i;
    const grain=rand(Math.floor(t*101)+i*22);
    const slip=(grain-.4)*w*.25*jump*(grain<.52?-1:1);
    if (y>=h)break;
    fill(ctx,i%2===0?'#f2f1f3':'#eae9ed',frame(0,y,w,rowH-1));
    type(ctx,'未知号码',w*.095+slip,y+rowH*.35,w*.047,'#951f34',undefined,600);
    type(ctx,'未接来电',w*.095-slip*.27,y+rowH*.7,w*.027,'#625866');
    type(ctx,'14:16',w*.865-slip,y+rowH*.44,w*.041,'#544359','Consolas, monospace',500,'center');
    if (jump>.22 && i%3===1) {
      fill(ctx,'#6a263e34',frame(w*.033,y+rowH*.52,w*.77,rowH*.13));
      ctx.globalAlpha = jump*.63;
      type(ctx,'未接来电',w*.15-slip,y+rowH*.72,w*.027,'#791e40');
      ctx.globalAlpha = 1;
    }
  }
  if (!reduced) {
    ruled(ctx,t,w,h,jump*.36);
    noise(ctx,t,frame(0,startY,w,endY-startY),jump*.13);
  }
}

function stairs(ctx,t,w,h,state) {
  const {images:[a,b],backup,reduced}=state;
  const box=frame(0,0,w,h);
  const still=t<3.58?a:b;
  const entering=smooth(t,1.34,3.21)*(1-smooth(t,3.76,4.30));
  const interference=smooth(t,4.62,5.24)*(1-smooth(t,7.85,8.43));
  const dropout=smooth(t,3.17,3.48)*(1-smooth(t,3.72,4.05));
  const strength=reduced?0:Math.max(entering,interference*.84);
  const upright=h>w;
  const proof=upright?frame(w*.016,h*.095,w*.968,h*.75):frame(w*.02,h*.025,w*.96,h*.91);
  fill(ctx,'#171a21',box);
  draw(ctx,still,box,'cover',.26+strength*.35);
  const gate=ctx.createLinearGradient(0,0,0,h);
  gate.addColorStop(0,'#151a23c4');gate.addColorStop(.4,'#191f3040');gate.addColorStop(1,'#10151ada');
  fill(ctx,gate,box);
  draw(ctx,still,proof,'contain');
  if (upright) stroke(ctx,'#b6bcc443',1,sized(still,proof,'contain'));
  if (reduced || t<1.34 || t>=8.43) return;
  if(strength>.01) {
    const clean=backup.getContext('2d');
    clean.drawImage(ctx.canvas,0,0);
    const field=Math.floor(t*25);
    const drift=Math.round((Math.sin(t*3.6)+Math.cos(t*9.8)*.34)*h*.145*dropout);
    const seam=(t*230)%h;
    const step=Math.max(2,Math.round(h/220));
    for(let y=0;y<h;y+=step) {
      const stripe=Math.floor(y/step);
      const band=Math.min(step,h-y);
      const syncOffset=Math.sin(y*.024-t*16)*.43+Math.sin(y*.071+t*7)*.18+Math.sin(y*.009-t*8)*.21;
      const serration=(rand(field*1.17+Math.floor(stripe/3)*.68)-.5)*.12;
      const slew=Math.exp(-Math.abs(seam-y)/92)*Math.sin(y*.21-t*27)*.47;
      const shift=Math.round(w*strength*(syncOffset*.26+serration+slew*dropout));
      const yInFrame=clamp(y+drift,0,h-band);
      const clipped=Math.abs(shift);
      if(!clipped)ctx.drawImage(backup,0,yInFrame,w,band,0,y,w,band);
      else if(shift>0){
        ctx.drawImage(backup,0,yInFrame,w-clipped,band,clipped,y,w-clipped,band);
        ctx.drawImage(backup,w-clipped,yInFrame,clipped,band,0,y,clipped,band);
      }else{
        ctx.drawImage(backup,clipped,yInFrame,w-clipped,band,0,y,w-clipped,band);
        ctx.drawImage(backup,0,yInFrame,clipped,band,w-clipped,y,clipped,band);
      }
    }
    ctx.save();
    ctx.globalAlpha=.58*dropout;
    fill(ctx,'#101521',box);
    ctx.globalAlpha=1;
    const gate=clamp(seam,0,h-1);
    const gateGradient=ctx.createLinearGradient(0,gate-76,0,gate+76);
    gateGradient.addColorStop(0,'#0b101c00');
    gateGradient.addColorStop(.50,'#0b101cb3');
    gateGradient.addColorStop(1,'#0b101c00');
    ctx.globalAlpha=strength*.79;
    fill(ctx,gateGradient,frame(0,gate-76,w,152));
    ctx.globalAlpha=strength*.22;
    fill(ctx,'#cfdef1',frame(0,gate,w,1));
    ctx.restore();
    ruled(ctx,t,w,h,strength*.90);
    // Apply the readout error across the screen, including rows outside the main lock loss.
    trackSignal(ctx,backup,w,h,t,strength*.47,109);
  }
  if (t>=6.24&&t<7.26) {
    const strength=smooth(t,6.24,6.48)*(1-smooth(t,6.97,7.26));
    const scan=h*(.22+.52*smooth(t,6.29,7.16));
    for (let i=-4;i<=4;i++) {
      const y=scan+i*h*.037;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,y,w,Math.max(2,h*(.007+(i%3===0?.013:0))*strength));
      ctx.clip();
      const slip=(rand(Math.floor(t*22)+i*.74)-.5)*w*.11*strength;
      draw(ctx,a,frame(slip,0,w,h),'cover',(.42+strength*.37));
      ctx.restore();
    }
    const fringe=ctx.createLinearGradient(0,scan-34,0,scan+41);
    fringe.addColorStop(0,'#17243900');fringe.addColorStop(.46,'#101c27a1');fringe.addColorStop(1,'#17243900');
    ctx.globalAlpha=strength*.76;
    fill(ctx,fringe,frame(0,scan-34,w,75));
    ctx.globalAlpha=1;
  }
}

function passageWindow(ctx,box,sample,kind,t,opacity) {
  ctx.save();
  ctx.globalAlpha=opacity;
  panel(ctx,box,cap.portal,inside=>{
    fill(ctx,'#d1d3db',inside);
    if (kind==='map') draw(ctx,sample,inside,'cover',.88);
    if (kind==='web') {
      draw(ctx,sample,inside,'cover',.68);
      fill(ctx,'#c4cbd6b0',inside);
    }
    const font=clamp(inside.w*.113,16,56);
    type(ctx,'欢迎通行',inside.x+inside.w*.5,inside.y+inside.h*.42,font,'#182c43','SimSun,serif',700,'center');
    if (kind!=='map'&&inside.h>44) {
      const button=frame(inside.x+inside.w*.36,inside.y+inside.h*.67,inside.w*.28,Math.min(34,inside.h*.23));
      fill(ctx,'#d5dce6',button);stroke(ctx,'#7c8da4',1,button);
      type(ctx,'确定',button.x+button.w*.5,button.y+button.h*.54,clamp(button.w*.21,9,14),'#344661',undefined,500,'center');
    }
    ctx.fillStyle='#16213227';
    for (let y=inside.y+Math.floor(t*13)%4;y<inside.y+inside.h;y+=4)ctx.fillRect(inside.x,y,inside.w,1);
  },opacity);
  ctx.restore();
}

function portalMatrix(ctx,t,w,h,state) {
  const {noise,images:[map1,map2],snapshot:page,backup,reduced}=state;
  ctx.clearRect(0,0,w,h);
  if (t<3.35 || t>=10.25) return;
  const spread=smooth(t,3.35,7.75);
  const release=1-smooth(t,8.86,10.25);
  const up=h>w;
  const full=frame(0,0,w,h);
  const leadWidth=w*(up?.90:.59);
  const leadHeight=clamp(leadWidth*.51,h*.22,h*.47);
  if (!reduced) {
    ctx.save();
    ctx.globalAlpha=spread*release*.85;
    crt(ctx,t<6.56?map1:map2,full,t,.24+spread*.24,noise);
    const offset=Math.floor(t*39)%14;
    ctx.beginPath();
    for (let x=-h;x<w+h;x+=13){ctx.moveTo(x+offset,0);ctx.lineTo(x-h+offset,h);}
    ctx.strokeStyle='#161e2ca8';ctx.lineWidth=1.1;
    ctx.stroke();
    ctx.restore();

    const cols=up?2:4;
    const rows=up?5:3;
    for (let i=0;i<31;i++) {
      const at=3.8+i*.139;
      const born=smooth(t,at,at+.38);
      if (!born) continue;
      const c=i%cols,r=Math.floor(i/cols)%rows;
      const ww=w*(up?.50+rand(i*17.1)*.39:.24+rand(i*17.1)*.22)*(1+spread*.09);
      const hh=clamp(ww*(.39+rand(i*8.45)*.29),h*.12,h*.40);
      const centerX=w*((c+.5)/cols+(rand(i*16.4)-.5)*.21);
      const centerY=h*((r+.5)/rows+(rand(i*4.9)-.5)*.20);
      const dx=wobble(w*spread*.032,t+i*.29,5.7+i*.12)+(1-born)*ww*.24*(c%2?1:-1);
      const dy=wobble(h*spread*.024,t+i*.37,6.1+i*.21);
      const box=frame(centerX-ww*.5+dx,centerY-hh*.5+dy,ww,hh);
      const kind=i%4===0?'web':i%4===1?'form':'map';
      passageWindow(ctx,box,kind==='web'?page:i%2===1?map1:map2,kind,t,born*release*.92);
    }
  }
  const scale=.74+spread*.26;
  const centerY=h*(up?.47:.44)+wobble(h*.026*spread,t,4.6);
  passageWindow(ctx,frame(w*.5-leadWidth*scale*.5,centerY-leadHeight*scale*.5,leadWidth*scale,leadHeight*scale),page,'form',t,clamp(spread*3.4)*release);
  if (!reduced) {
    noise(ctx,t,full,spread*release*.22);
    ruled(ctx,t,w,h,spread*release*.74);
    trackSignal(ctx,backup,w,h,t,smooth(t,4.55,7.71)*release*.83,775);
  }
}

function pageFallback(source,w,h) {
  const c=canvas(w,h);
  const ctx=c.getContext('2d');
  const mast=source?.querySelector('.portal-mast img');
  const title=source?.querySelector('h1')?.textContent || '离线快照';
  const date=source?.querySelector('.byline time')?.textContent;
  const titles=[...source?.querySelectorAll('.archive-side h2')||[]].map(x=>x.textContent);
  const paras=[...source?.querySelectorAll('.body-copy p, .portal-article-copy p')||[]].map(x=>x.textContent);
  const unit=clamp(w*.026,12,24);
  fill(ctx,'#fbfafb',frame(0,0,w,h));
  const head=frame(0,0,w,h*.17);
  if (mast) {
    fill(ctx,'#356399',head);
    if (loaded(mast)) draw(ctx,mast,head,'stretch');
    else type(ctx,mast.alt,w*.04,h*.082,unit*1.25,'#f1f4fb','SimSun,serif',700);
    fill(ctx,'#375e9a',frame(0,h*.17,w,h*.047));
    type(ctx,'首　页　　　政务公开　　　县情概况　　　历史影像资料',w*.036,h*.194,unit*.59,'#eff4ff');
  } else {
    fill(ctx,'#e6e7eb',frame(0,0,w,h*.16));
    type(ctx,'恋月癖的个人空间',w*.054,h*.085,unit*.93,'#4b586b',undefined,600);
  }
  const titleRows=lines(ctx,title,w*.38,h*.291,w*.64,unit*.94,unit*1.12,'#272832',700);
  let top=h*.292 + titleRows*unit*1.12;
  if (date) {
    type(ctx,'恋月癖 · '+date,w*.058,top,unit*.61,'#677284');
    top+=unit*1.52;
  }
  for (const p of paras.slice(0,4)) {
    top+=lines(ctx,p,w*.38,top,w*.64,unit*.64,unit*1.13,'#46454e')*unit*1.13 + unit*.50;
    if (top>h*.85)break;
  }
  if (w>420) {
    stroke(ctx,'#d8d9dd',1,frame(w*.74,h*.22,w*.18,h*.65));
    for (const [i,str] of titles.slice(0,6).entries()) {
      type(ctx,str.slice(0,10),w*.765,h*(.28+i*.067),unit*.55,'#697994');
    }
  }
  return c;
}

const setup = {
  phone(poster){return {poster:picture(poster || archive+'blank-call-log.webp')};},
  stairs(poster,images){return {images:[images?.[0]||archive+'stairs-modern.webp',images?.[1]||archive+'stairs-county-aligned.webp'].map(picture)};},
  portal(poster,images){return {images:[images?.[0]||portal+'sanxia-forbidden.webp',images?.[1]||portal+'sanxia-open.webp'].map(picture)};},
  finale:prepareFinale
};

function portalWords(source) {
  if (!source) return [];
  const selectors='.portal-mid .portal-list [data-portal-word],.portal-list [data-portal-word],.portal-ticker [data-portal-word],.portal-nav [data-portal-word],.portal-band [data-portal-word],.portal-footer [data-portal-word],[data-portal-word]';
  const collection=[...new Set(selectors.split(',').flatMap(q=>[...source.querySelectorAll(q)]))];
  return collection.flatMap((node,i)=>[...node.childNodes]
    .filter(text=>text.nodeType===3&&text.textContent.trim())
    .map(text=>({text,raw:text.textContent,i})));
}

export function play(kind, host, {muted=false,reduced=false,onDone=()=>{},onCue=()=>{},onSoundState=()=>{},poster,images,source,takeover,words}={}) {
  if (!(kind in durations) || !host) throw new TypeError('Unknown reel or unavailable stage');
  addStyles();
  const stage=document.createElement('div');
  stage.className='fx-stage fx-'+kind;
  stage.classList.toggle('film-captions',muted||reduced);
  const film=canvas(1,1);
  film.className='fx-picture';
  film.setAttribute('role','img');
  film.setAttribute('aria-label',cap[kind]);
  stage.append(film);
  const caption=document.createElement('span');
  caption.className='fx-caption';
  caption.setAttribute('aria-live','polite');
  stage.append(caption);
  host.replaceChildren(stage);

  const state=setup[kind](poster,images,words);
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  state.reduced=Boolean(reduced||preference.matches);
  state.noise=noisePainter();
  state.backup=canvas(1,1);
  const audio=new Audio(mediaFx+kind+'.mp3'+(kind==='portal'||kind==='finale'?'?v=3':''));
  audio.muted=muted;audio.volume=.86;audio.preload='auto';
  const context=film.getContext('2d');
  const portals=kind==='portal'?portalWords(source):[];
  let started=performance.now(),hold=document.hidden?started:0,drawAt=-1,request,stopped=false,ended=false,portalN=0,said='';
  let waitingForAudio=!muted&&!state.reduced, lastTime=0, lastSilent;
  let needsSize=true, pageAspect=0, pageRevision=0;
  const monitor=new ResizeObserver(()=>{needsSize=true;});
  monitor.observe(host);
  function refreshPage(key, target,w,h,revision) {
    state[key]=pageFallback(target||source,w,h);
    snapshot(target,w/h).then(img=>{
      if (img?.width>0&&!stopped&&revision===pageRevision)state[key]=img;
    }).catch(()=>{});
  }
  function resize() {
    needsSize=false;
    if (!fitCanvas(film,host)) return;
    const w=film.width,h=film.height;
    state.backup.width=w;state.backup.height=h;
    drawAt=-1;
    const aspect=w/h;
    if ((kind==='finale'||kind==='portal')&&(!pageAspect||Math.abs(Math.log(aspect/pageAspect))>.25)) {
      pageAspect=aspect;
      const revision=++pageRevision;
      refreshPage('snapshot',source,w,h,revision);
      if (kind==='finale')refreshPage('countySnapshot',takeover,w,h,revision);
    }
  }
  const cues=new Set();
  const cue=id=>{if(!cues.has(id)){cues.add(id);onCue(id);}};
  const announce=text=>{if (text!==said){caption.textContent=text;said=text;}};
  const captions={
    phone:[[1.74,'[来电铃声]']],
    portal:[[4.22,'[系统提示音]'],[5.32,'[宣传幻灯片转录声]']],
    stairs:[[4.66,'[楼外有人说话]'],[6.81,'[电子提示音]']],
    finale:kind==='finale'?[[5.94,pageAudio[0]],[8.21,pageAudio[1]],[10.60,state.closing[0]],[12.98,state.closing[1]],[16,state.closing[2]],[19.06,'[县城报时声与人群声混在一起]'],[27.56,state.system],[29.98,state.logout]]:[]
  }[kind];
  function reportSound() {
    const silent=audio.muted||audio.paused;
    stage.classList.toggle('film-captions',silent||state.reduced);
    if (lastSilent!==silent) {
      lastSilent=silent;
      onSoundState(silent);
    }
  }
  function alignAudio() {
    if (waitingForAudio) {
      waitingForAudio=false;started=performance.now();
    } else if (audio.readyState>=2 && Math.abs(audio.currentTime-lastTime)>.38) {
      audio.currentTime=lastTime;
    }
    reportSound();
  }
  function muzzle(e) {
    audio.muted=Boolean(e.detail);
    // An automatically reached portal can be muted by the browser until the first tap.
    if (!audio.muted && audio.paused && !ended) {
      if (audio.readyState>=1) audio.currentTime=lastTime;
      audio.play().catch(reportSound);
    }
    reportSound();
  }
  function beginSound() {
    audio.play().catch(()=>{waitingForAudio=false;reportSound();});
  }
  audio.addEventListener('playing',alignAudio);
  if (!hold)beginSound();
  function restoreNodes(){
    for (const entry of portals) if (entry.text.textContent==='欢迎通行') entry.text.textContent=entry.raw;
    portalN=0;
  }
  function visibility() {
    if (document.hidden && !hold && !ended) {
      hold=performance.now();audio.pause();state.video?.pause();
    } else if (hold&&!ended) {
      started+=performance.now()-hold; hold=0;
      beginSound();
      if(state.clipTried)state.video?.play().catch(()=>{});
    }
  }
  function changeMotion() {
    state.reduced=Boolean(reduced||preference.matches);
    reportSound();
    drawAt=-1;
  }
  host.addEventListener('argmute',muzzle);
  document.addEventListener('visibilitychange',visibility);
  preference.addEventListener('change',changeMotion);
  function stop() {
    if(stopped)return;
    stopped=true;cancelAnimationFrame(request);restoreNodes();
    monitor.disconnect();
    audio.pause();audio.removeAttribute('src');audio.load();
    if(state.video){state.video.pause();state.video.removeAttribute('src');state.video.load();}
    host.removeEventListener('argmute',muzzle);
    audio.removeEventListener('playing',alignAudio);
    document.removeEventListener('visibilitychange',visibility);
    preference.removeEventListener('change',changeMotion);
    stage.remove();
  }
  function tick(now) {
    if (stopped||ended) return;
    if (needsSize)resize();
    if (hold||film.width<40) {
      request=requestAnimationFrame(tick);
      return;
    }
    if (waitingForAudio && now-started>900) { waitingForAudio=false;started=now; }
    const t=waitingForAudio?0:(hold||now)-started;
    const s=clamp(t/1000,0,durations[kind]);
    lastTime=s;
    const nextCaption=[...captions].reverse().find(([at])=>s>=at);
    if (nextCaption) announce(nextCaption[1]);
    if (kind==='finale') {
      if(s>=27.56)cue('system');
      if(s>=29.98)cue('logout');
      if(s>=33.62)cue('cut');
    }
    if (kind==='portal') {
      const target=s<.70?0:s<1.66?1:s<9.56?Math.min(portals.length,Math.floor((s-1.6)*7+2)):0;
      if(target<portalN)restoreNodes();
      while (portalN<target){portals[portalN++].text.textContent='欢迎通行';}
    }
    if (t-drawAt>31||drawAt===-1) {
      const w=film.width,h=film.height;
      if (kind==='phone')phone(context,s,w,h,state);
      if (kind==='portal')portalMatrix(context,s,w,h,state);
      if (kind==='stairs')stairs(context,s,w,h,state);
      if (kind==='finale')finalScene(context,s,w,h,state);
      drawAt=t;
    }
    if (s<durations[kind])request=requestAnimationFrame(tick);
    else {
      ended=true;audio.pause();state.video?.pause();restoreNodes();
      onDone();
    }
  }
  request=requestAnimationFrame(tick);
  return stop;
}

