import {canvas,clamp,crt,draw,fieldBreak,fill,frame,lines,loaded,noisePainter,panel,picture,rand,ruled,scale,sized,smooth,stroke,type,wobble} from './paint.js';

const cap = {
  phone: '通话记录截图',
  portal: '月噪县信息港提示',
  stairs: '楼道照片对比',
  finale: '离线快照'
};
const defaultClosing = ['电视机没插电，可它还在亮。','全屋噪点，关不掉，也逃不掉。','外面有人声，在念我写的字。'];
const defaultSystem = '[ 正在读取当前页面：1 人在线 · 声音已同步 ]';
const defaultLogout = '该用户（恋月癖）已于 2026-09-21 09:14 永久注销账号，当前离线备份已终止同步。';
const pageAudio = ['框里亮着的根本不是电视。','就是我现在正在打字的这个页面。'];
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
    ignoreElements: el => !!el.closest('.fx-stage,.archive-echo,[data-fx-overlay]')});
}

function addStyles() {
  if (document.querySelector('link[data-arg-reel-styles]')) return;
  const link = document.createElement('link');
  link.rel='stylesheet';link.href='fx/reels.css';link.dataset.argReelStyles='';
  document.head.append(link);
}

function phone(ctx, t, w, h, still) {
  const {poster, backup, reduced, noise}=still;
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
    fieldBreak(ctx,backup,w,h,t,jump*.50,23);
    noise(ctx,t,frame(0,startY,w,endY-startY),jump*.13);
  }
}

function stairs(ctx,t,w,h,state) {
  const {images:[a,b],backup,reduced}=state;
  const box=frame(0,0,w,h);
  const still=t<3.58?a:b;
  fill(ctx,'#171a21',box);
  if (t<1.34 || t>=8.43) {draw(ctx,still,box,'cover');return;}
  if (reduced) {
    draw(ctx,still,box,'contain');
    return;
  }
  const entering=smooth(t,1.34,3.21)*(1-smooth(t,3.76,4.30));
  const interference=smooth(t,4.62,5.24)*(1-smooth(t,7.85,8.43));
  const dropout=smooth(t,3.17,3.48)*(1-smooth(t,3.72,4.05));
  const strength=Math.max(entering,interference*.84);
  draw(ctx,still,box,'cover');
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
      const syncOffset=Math.sin(y*.023-t*19)*.42+Math.sin(y*.105+t*12)*.21+(rand(field+stripe*.019)-.5)*.53;
      const serration=(rand(field*1.17+stripe*.68)-.5)*.095;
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
    fieldBreak(ctx,backup,w,h,t,strength*.69,109);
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

function portalMatrix(ctx,t,w,h,state) {
  const {noise,images:[map1,map2],snapshot:page,backup,reduced}=state;
  ctx.clearRect(0,0,w,h);
  if (t<3.35 || t>=10.25) return;
  const severity=smooth(t,3.35,7.15)*(1-smooth(t,8.85,10.25));
  const spread=smooth(t,3.72,7.42);
  ctx.save();ctx.globalAlpha = reduced ? .99 : clamp(severity*1.64);
  const ww=w*clamp(.48 + spread*.52,.2,.95);
  const hh=h*clamp(.37+spread*.29,.25,.86);
  if (!reduced) {
    ctx.globalAlpha=severity*.37;
    crt(ctx,t<6.7?map1:map2,frame(0,0,w,h),t,.22,noise);
    const offset=Math.floor(t*125)%18;
    ctx.beginPath();
    for(let x=-h;x<w+h;x+=13){ctx.moveTo(x+offset,0);ctx.lineTo(x-h+offset,h);}
    ctx.strokeStyle='#111a2d';ctx.lineWidth=1.1;
    ctx.stroke();
  }
  ctx.globalAlpha=clamp(severity*1.46);
  const n=reduced?1:Math.min(13,1+Math.floor(spread*15));
  for (let i=0;i<n;i++) {
    const z=1 - i*.041;
    const x=w*.5-ww*z*.5 + wobble(w*spread*.11,t+i*.161,7+i*.06)+(rand(i*13)-.5)*w*spread*.31;
    const y=h*.46-hh*z*.5 + wobble(h*spread*.064,t+i*.167,6.2)+(rand(i*7.72)-.5)*h*spread*.58;
    panel(ctx,frame(x,y,ww*z,hh*z),'月噪县信息港提示',inside=>{
      fill(ctx,'#ced1d9',inside);
      if (i%3===1 && loaded(page)) {
        draw(ctx,page,inside,'cover',.48);
        fill(ctx,'#ccd1d3d9',frame(inside.x,inside.y+inside.h*.62,inside.w,inside.h*.33));
      } else if (i%3===2) {
        crt(ctx,i%2===1?map1:map2,inside,t,.15,noise);
      }
      type(ctx,'欢迎通行',inside.x+inside.w*.53,inside.y+inside.h*.45,clamp(inside.w*.095,17,48),'#303e50','SimSun, serif',700,'center');
      if (inside.h > 46) {
        const button=frame(inside.x+inside.w*.40,inside.y+inside.h*.70,inside.w*.20,inside.h*.22);
        if (i%3!==2) {fill(ctx,'#d1d9e5',button);stroke(ctx,'#68809c',1,button);type(ctx,'确定',button.x+button.w*.5,button.y+button.h*.5,clamp(button.w*.22,8,13),'#32435a',undefined,500,'center');}
      }
    },severity);
  }
  ctx.restore();
  if (!reduced && severity>.28) {
    ruled(ctx,t,w,h,severity*.55);
    fieldBreak(ctx,backup,w,h,t,severity*.21,775);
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

function pageCard(ctx, img, w, h, pageBox) {
  fill(ctx,'#e0dfe1',frame(0,0,w,h));
  fill(ctx,'#fbf9f5',pageBox);
  draw(ctx,img,pageBox,'cover');
  stroke(ctx,'#777885',1,pageBox);
}

function matchPaper(ctx,t,w,h,state) {
  const {images:[paper],snapshot,reduced}=state;
  const surface=frame(0,0,w,h);
  const zoom=smooth(t,1.32,4.76);
  const ps=frame(w*(.19-zoom*.14),h*(.124-zoom*.085),w*(.62+zoom*.28),h*(.76+zoom*.155));
  const f=sized(paper,ps,'contain');
  // These four bounds were measured on the original 400px drawing.
  // The outline of the largest hand-drawn frame is also the first moment the actual page image occupies.
  const box=frame(f.x+f.w*.06, f.y+f.h*.126,f.w*.885,f.h*.735);
  const fade=smooth(t,1.42,4.4);
  if (t<1.4) fill(ctx,'#d6d6da',surface);
  else pageCard(ctx,snapshot,w,h,box);
  if (t>1.45) {
    for (const [x,y,ww,hh] of [[.135,.21,.74,.58],[.237,.29,.54,.415],[.333,.37,.35,.268]]) {
      const inner=frame(f.x+f.w*x,f.y+f.h*y,f.w*ww,f.h*hh);
      ctx.globalAlpha=.62*fade;
      draw(ctx,snapshot,inner,'cover');
      stroke(ctx,'#526071',1.0,inner);
      ctx.globalAlpha=1;
    }
  }
  const paperAlpha=t<1.4?1:(1-fade*.90);
  if (paperAlpha>.01) {
    ctx.save();
    if (t>=1.4) ctx.globalCompositeOperation='multiply';
    draw(ctx,paper,f,'stretch',paperAlpha);
    ctx.restore();
  }
  if (t>=3.65) {
    const d=smooth(t,3.65,5.10),full=frame(w*.023,h*.028,w*.954,h*.944);
    ctx.globalAlpha=d;
    pageCard(ctx,snapshot,w,h,full);
    ctx.globalAlpha=1;
  }
  if (!reduced && t>2.0 && t<3.7) {
    const tick=.32+.34*Math.abs(Math.sin(t*2.38));
    ctx.strokeStyle='rgba(75,72,96,' + tick + ')';ctx.lineWidth=1;
    ctx.strokeRect(box.x+.5,box.y+.5,box.w,box.h);
  }
}

function quietPage(ctx,t,w,h,state) {
  const pageBox=frame(w*.024,h*.035,w*.952,h*.93);
  pageCard(ctx,state.snapshot,w,h,pageBox);
  const small = w<560;
  const width=w*(small?.92:.78);
  const font=clamp(w*.027,12,29);
  const card=frame((w-width)*.50,h*.56,width,h*.35);
  if (t<6.68) return;
  fill(ctx,'#e5e3e7',card);
  stroke(ctx,'#526076',1,card);
  fill(ctx,'#647284',frame(card.x+.7,card.y+1,card.w-1,Math.max(font*1.41,19)));
  type(ctx,'恋月癖  ·  2026-09-21 02:17',card.x+w*.018,card.y+Math.max(font*.73,10),font*.62,'#f5f1f0',undefined,600);
  if (t<10.60) {
    const at=t<8.00?0:1;
    type(ctx,pageAudio[at],w*.50,card.y+card.h*.54,font*.79,'#383745',undefined,400,'center');
  } else {
    const n=1+(t>=12.98)+(t>=16.0);
    for (let i=0;i<n;i++) {
      const p=state.reduced ? 1 : smooth(t,[10.60,12.98,16.0][i],[10.91,13.29,16.39][i]);
      ctx.globalAlpha=p;
      type(ctx,state.closing[i],w*.5,card.y+card.h*(.355+i*.217),font,'#2b283a',undefined,600,'center');
      ctx.globalAlpha=1;
    }
  }
}

function recover(ctx,t,w,h,state) {
  const group = Math.floor((t-17.96)* (t<21.67?2.1:3.3));
  const strength=smooth(t,17.86,24.35);
  const rapid=smooth(t,21.3,26.6);
  const {backup,noise,images,reduced}=state;
  const media=images.slice(1);
  const clip=state.video;
  const lead=media[group%media.length];
  if (reduced) {
    const safeArea=frame(w*.22,h*.064,w*.56,h*.52);
    draw(ctx,state.images[5],safeArea,'contain',smooth(t,19.9,22.4)*.72);
    return;
  }
  if (t>19 && clip.paused && !state.clipTried) {
    state.clipTried=true;
    clip.play().catch(()=>{});
  }
  const vignette=ctx.createRadialGradient(w*.47,h*.43,w*.09,w*.51,h*.49,w*.71);
  vignette.addColorStop(0,'#15172100');vignette.addColorStop(1,'#141521f0');
  ctx.globalAlpha=clamp(strength*1.28,.25,1);
  fill(ctx,vignette,frame(0,0,w,h));
  ctx.globalAlpha=1;
  if (t>20.52) {
    const roll = Math.sin(t*2.2)*w*.031;
    const area=frame(w*.10+roll,h*.03,w*.81,h*.88);
    const tv=state.television;
    const shot=sized(tv,area,'contain');
    draw(ctx,tv,shot,'stretch',strength*.95);
    const screen=frame(shot.x+shot.w*.217,shot.y+shot.h*.099,shot.w*.565,shot.h*.751);
    ctx.save();ctx.beginPath();
    if (typeof ctx.roundRect==='function')ctx.roundRect(screen.x,screen.y,screen.w,screen.h,screen.w*.08);
    else ctx.rect(screen.x,screen.y,screen.w,screen.h);
    ctx.clip();
    crt(ctx,group%4===0&&loaded(clip)?clip:lead,screen,t,.19+strength*.51,noise);
    ctx.restore();
  } else {
    const small=frame(w*.29,h*.12,w*.42,h*.36);
    crt(ctx,lead,small,t,.16+strength*.19,noise);
  }
  const windowCount=Math.min(15,1+Math.floor(strength*8 + rapid*7));
  for (let i=0;i<windowCount;i++) {
    const gate=.9-Math.sin(t*.75+i*.42)*.1;
    const wide = w*(.23+rand(i*33+.4)*.23);
    const high = h*(.23+rand(i*19+.3)*.15);
    const us = i % 2 === 0 ? 1 : -1;
    const x = w*.52 - wide*.5 + us*w*(.11+rand(i*.79)*.24) + wobble(w*rapid*.043,t+i*.21,10+i*.74);
    const y = h*(.12+rand(i*8.42)*.64) - high*.11 + wobble(h*rapid*.023,t+i*.63,9+i*1.2);
    const rack = (i+group+Math.floor(i/3)) % media.length;
    const sample=rack%5===3 && loaded(clip) ? clip : media[rack];
    ctx.globalAlpha=gate;
    panel(ctx,frame(x,y,wide,high),state.labels[rack],inside=>crt(ctx,sample,inside,t,.30+rapid*.58,noise),strength);
    ctx.globalAlpha=1;
  }
  const xBand = Math.max(0, Math.floor(w*(.64-.23*Math.sin(t*4.7)-strength*.61)));
  const grain = (t-17.9)*.054*(.61+rapid*.50);
  noise(ctx,t,frame(xBand,0,w-xBand,h),grain,true);
  if (strength>.26) {
    const pulses=Math.floor(2+strength*15);
    for(let i=0;i<pulses;i++) {
      const y = rand(group*25+i*3.7)*h;
      const offset=w*(rand(group*.13+i*7.51)-.5)*strength;
      const text=state.closing[(i+group)%3];
      const px=clamp(w*(.019+.034*rand(group+i*.31)),11,52);
      ctx.save();
      const hh=10+px*.94;
      ctx.beginPath();ctx.rect(i%2==0?w*.05:w*.34,y,w*.68,hh);ctx.clip();
      ctx.globalAlpha=clamp((i%3===0?.82:.50)*strength);
      fill(ctx,i%3===0?'#344161':'#242635',frame(offset,y,w,hh));
      type(ctx,text,w*.50+offset,y+hh*.57,px,i%3===0?'#c9c7d2':'#bca3a9',undefined,700,'center');
      if (strength>.50) {
        ctx.filter='blur(1px)';
        type(ctx,text,w*.51+offset,y+hh*.59,px,'#9d475b',undefined,700,'center');
        ctx.filter='none';
      }
      ctx.restore();
    }
  }
  ruled(ctx,t,w,h,strength);
  fieldBreak(ctx,backup,w,h,t,clamp(strength*.33 + rapid*.48+Math.max(0,Math.sin(t*11))*rapid*.22),79);
  if (t>26.25) noise(ctx,t,frame(0,0,w,h),smooth(t,26.25,27.24)*.48);
}

function spillIntoRoom(ctx,t,w,h,state) {
  if (state.reduced || t<20.94) return;
  const pressure=smooth(t,20.94,24.05);
  const near=smooth(t,22.43,26.88);
  const choke=smooth(t,26.91,27.55);
  const raster=Math.floor(t*16);
  const image=t<22.87&&loaded(state.video) ? state.video :
    state.images[t<23.66 ? 6 : t<24.58 ? 5 : t<25.36 ? 7 : t<26.02 ? 6 : 5];
  const aperture=frame(w*(.255-near*.35),h*(.114-near*.19),
    w*(.49+near*.72),h*(.67+near*.64));
  ctx.save();
  ctx.beginPath();
  const rim=5+near*13;
  for (let i=0;i<10;i++) {
    const y=aperture.y+aperture.h*i/9;
    const x=aperture.x+(rand(i*2+raster)-.5)*rim;
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  for (let i=9;i>=0;i--) {
    ctx.lineTo(aperture.x+aperture.w+(rand(i*3+31+raster)-.5)*rim,aperture.y+aperture.h*i/9);
  }
  ctx.closePath();
  ctx.clip();
  ctx.globalAlpha=Math.min(.99,pressure*(.32+.78*near));
  const zoom=1+near*.24;
  const shot=frame(aperture.x-aperture.w*(zoom-1)*.43,aperture.y-aperture.h*(zoom-1)*.53,
    aperture.w*zoom,aperture.h*zoom);
  ctx.filter='saturate(.53) brightness(.77) contrast(1.12)';
  draw(ctx,image,shot,'cover');
  ctx.filter='none';
  const shadow=ctx.createRadialGradient(w*.53,h*.44,w*.13,w*.51,h*.49,w*.60);
  shadow.addColorStop(0,'#080e1900');shadow.addColorStop(.76,'#070d1a69');shadow.addColorStop(1,'#080e19ef');
  fill(ctx,shadow,frame(0,0,w,h));
  ctx.restore();
  if (near>.16) {
    const tearY=h*(.22+.58*smooth(t,23.4,27.19));
    for (let i=0;i<12;i++) {
      const y=tearY+(i-6)*h*.025;
      const slip=(rand(i*3+raster*.71)-.5)*near*w*.22;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,y,w,2+h*.013*rand(i+11)*near);
      ctx.clip();
      draw(ctx,image,frame(shot.x+slip,shot.y+(i-6)*2,shot.w,shot.h),'cover',near*.78);
      ctx.restore();
    }
  }
  if (t>24.55) {
    const bandY=(h*.32+raster*9)%h;
    const traces=Math.floor(smooth(t,24.55,26.19)*6);
    const size=clamp(w*.019,12,25);
    for(let i=0;i<traces;i++) {
      const y=(bandY+i*h*.126)%h;
      const x=w*(.13+.69*rand(i*11+raster*.10));
      ctx.globalAlpha=.58+.21*rand(i*.8+raster);
      type(ctx,state.closing[i%3],x,y,size,'#e1d5d1',undefined,650,'center');
    }
    ctx.globalAlpha=1;
  }
  if (choke>0) {
    ctx.globalAlpha=choke*.88;
    fill(ctx,'#0b1019',frame(0,0,w,h));
    ctx.globalAlpha=1;
  }
  ruled(ctx,t,w,h,near*.92);
}

function countyTrace(ctx,t,w,h,state) {
  if (state.reduced || t<23.43 || t>=26.37) return;
  const drift=smooth(t,23.43,24.30)*(1-smooth(t,25.31,26.37));
  const line=Math.floor(t*16);
  for(const y of [h*.125+(line%7)*2,h*.65+(line%9)*3]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(w*.05,y,w*.90,Math.max(2,h*.009));
    ctx.clip();
    draw(ctx,state.countySnapshot,frame(w*.024,h*.035,w*.952,h*.93),'cover',drift*.12);
    ctx.restore();
  }
}

function phosphor(ctx, t, w, h, state) {
  const phase=smooth(t,33.62,34.05);
  fill(ctx,'#090910',frame(0,0,w,h));
  if (t>=34.65) return;
  if (t<34.05) {
    const vertical=(1-phase)*(h*.92);
    const box=frame(w*.034,h*.5-vertical*.5,w*.932,vertical);
    crt(ctx,state.countySnapshot,box,t,1,state.noise);
    const glow=ctx.createRadialGradient(w*.5,h*.5,1,w*.5,h*.5,w*.44);
    glow.addColorStop(0,'#cbd2de8a');glow.addColorStop(.66,'#6d82935a');glow.addColorStop(1,'#46566900');
    fill(ctx,glow,frame(w*.05,h*.5-2,w*.90,4));
  } else {
    const size=w*.46*Math.pow(1-smooth(t,34.05,34.36),3)+1;
    const dot=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,10+size*.11);
    dot.addColorStop(0,'rgba(181,192,206,'+((1-smooth(t,34.14,34.65))*.78)+')');
    dot.addColorStop(1,'#67758a00');
    fill(ctx,dot,frame(w*.5-size-13,h*.5-8,size*2+26,16));
    stroke(ctx,'#8493a02f',1,frame(w*.5-size,h*.5-.5,size*2,1));
  }
}

function finalScene(ctx,t,w,h,state) {
  if (t<5.12) {matchPaper(ctx,t,w,h,state);return;}
  if (t<17.89) {quietPage(ctx,t,w,h,state);return;}
  if (t<27.56) {
    quietPage(ctx,t,w,h,state);
    recover(ctx,t,w,h,state);
    spillIntoRoom(ctx,t,w,h,state);
    countyTrace(ctx,t,w,h,state);
    return;
  }
  if (t<29.98) {
    fill(ctx,'#11151d',frame(0,0,w,h));
    lines(ctx,state.system,w*.50,h*.49,w*.89,clamp(w*.037,13,38),w*.047,'#b8c2cc',500);
    return;
  }
  if (t<33.62) {
    pageCard(ctx,state.countySnapshot,w,h,frame(w*.027,h*.038,w*.946,h*.924));
    const box=frame(w*.055,h*.34,w*.89,h*.25);
    fill(ctx,'#eee9ed',box);
    stroke(ctx,'#7d5961',1,box);
    lines(ctx,state.logout,w*.5,h*.423,w*.78,clamp(w*.036,12,30),clamp(w*.047,18,37),'#664651',700);
    return;
  }
  if (state.reduced) fill(ctx,'#090910',frame(0,0,w,h));
  else phosphor(ctx,t,w,h,state);
}

const setup = {
  phone(poster){return {poster:picture(poster || archive+'blank-call-log.webp')};},
  stairs(poster,images){return {images:[images?.[0]||archive+'stairs-modern.webp',images?.[1]||archive+'stairs-county.webp'].map(picture)};},
  portal(poster,images){return {images:[images?.[0]||portal+'sanxia-forbidden.webp',images?.[1]||portal+'sanxia-open.webp'].map(picture)};},
  finale(poster,images,words) {
    return {
      images:[poster||archive+'sketch-03.webp', ...(images||[
        archive+'family.webp', archive+'sketch-01.webp', archive+'sketch-02.webp', archive+'sketch-03.webp',
        archive+'stairs-county.webp', portal+'post.webp', portal+'deer.webp', portal+'sanxia-open.webp',
        portal+'sanxia-forbidden.webp', portal+'moon-a.webp', portal+'moon-c.webp', portal+'moon-recovered.webp'
      ])].map(picture),
      labels:['家庭合照','图 2','图 3','图 4','楼道照片','县邮电大楼','人民公园','04-SX-01','04-SX-01','04-WS-02','04-WS-02','04-WS-02'],
      television:picture(mediaFx+'original-crt.webp'),
      closing:words?.closing ?? defaultClosing,
      system:words?.system ?? defaultSystem,
      logout:words?.logout ?? defaultLogout
    };
  }
};

function portalWords(source) {
  if (!source) return [];
  const selectors='.portal-mid .portal-list [data-portal-word],.portal-list [data-portal-word],.portal-ticker [data-portal-word],.portal-nav [data-portal-word],.portal-band [data-portal-word],.portal-footer [data-portal-word],[data-portal-word]';
  const collection=[...new Set(selectors.split(',').flatMap(q=>[...source.querySelectorAll(q)]))];
  return collection.flatMap((node,i)=>[...node.childNodes]
    .filter(text=>text.nodeType===3&&text.textContent.trim())
    .map(text=>({text,raw:text.textContent,i})));
}

export function play(kind, host, {muted=false,reduced=false,onDone=()=>{},onCue=()=>{},poster,images,source,takeover,words}={}) {
  if (!(kind in durations) || !host) throw new TypeError('Unknown reel or unavailable stage');
  addStyles();
  const stage=document.createElement('div');
  stage.className='fx-stage fx-'+kind;
  stage.classList.toggle('film-captions',muted||reduced);
  const size = {
    phone:[390,680],stairs:[960,720],portal:[960,600],
    finale:[innerWidth<610?540:1040,innerWidth<610?650:650]
  }[kind];
  const [w,h]=size;
  const film=canvas(w,h);
  film.className='fx-picture';
  film.style.aspectRatio=w+' / '+h;
  film.setAttribute('role','img');
  film.setAttribute('aria-label',cap[kind]);
  stage.append(film);
  const caption=document.createElement('span');
  caption.className='fx-caption';
  caption.setAttribute('aria-live','polite');
  stage.append(caption);
  host.replaceChildren(stage);

  const state=setup[kind](poster,images,words);
  state.reduced=Boolean(reduced);
  state.noise=noisePainter();
  state.backup=canvas(w,h);
  if (kind==='finale'||kind==='portal') {
    state.snapshot=pageFallback(source,w,h);
    // Network and font load failures keep the stage playable.
    snapshot(source,w/h).then(img=>{if (img?.width>0&&!stopped)state.snapshot=img;}).catch(()=>{});
  }
  if (kind==='finale') {
    state.countySnapshot=pageFallback(takeover||source,w,h);
    snapshot(takeover,w/h).then(img=>{if (img?.width>0&&!stopped)state.countySnapshot=img;}).catch(()=>{});
    state.video=document.createElement('video');
    state.video.src=archive+'clip.mp4';
    state.video.loop=true;
    state.video.muted=true;
    state.video.playsInline=true;
    state.video.preload='auto';
  }
  const audio=new Audio(mediaFx+kind+'.mp3');
  audio.muted=muted;audio.volume=.86;audio.preload='auto';
  const context=film.getContext('2d');
  const portals=kind==='portal'?portalWords(source):[];
  let started=performance.now(),hold=0,drawAt=-1,request,stopped=false,ended=false,portalN=0,said='';
  let waitingForAudio=!muted && !reduced, lastTime=0;
  const cues=new Set();
  const cue=id=>{if(!cues.has(id)){cues.add(id);onCue(id);}};
  const announce=text=>{if (text!==said){caption.textContent=text;said=text;}};
  const captions={
    phone:[[1.74,'[来电铃声]']],
    portal:[[4.22,'[系统提示音]'],[5.32,'[宣传幻灯片转录声]']],
    stairs:[[4.66,'[楼外有人说话]'],[6.81,'[电子提示音]']],
    finale:kind==='finale'?[[5.94,pageAudio[0]],[8.21,pageAudio[1]],[10.60,state.closing[0]],[12.98,state.closing[1]],[16,state.closing[2]],[19.06,'[县城报时声与人群声混在一起]'],[27.56,state.system],[29.98,state.logout]]:[]
  }[kind];
  function alignAudio() {
    if (waitingForAudio) {
      waitingForAudio=false;started=performance.now();
    } else if (audio.readyState>=2 && Math.abs(audio.currentTime-lastTime)>.38) {
      audio.currentTime=lastTime;
    }
  }
  function muzzle(e) {
    audio.muted=Boolean(e.detail);
    stage.classList.toggle('film-captions',audio.muted||reduced);
    // An automatically reached portal can be muted by the browser until the first tap.
    if (!audio.muted && audio.paused && !ended) {
      if (audio.readyState>=1) audio.currentTime=lastTime;
      audio.play().catch(()=>{});
    }
  }
  audio.addEventListener('playing',alignAudio);
  audio.play().catch(()=>{ waitingForAudio=false; });
  function restoreNodes(){
    for (const entry of portals) if (entry.text.textContent==='欢迎通行') entry.text.textContent=entry.raw;
    portalN=0;
  }
  function visibility() {
    if (document.hidden && !hold && !ended) {
      hold=performance.now();audio.pause();state.video?.pause();
    } else if (hold&&!ended) {
      started+=performance.now()-hold; hold=0;
      audio.play().catch(()=>{});
      if(state.clipTried)state.video?.play().catch(()=>{});
    }
  }
  host.addEventListener('argmute',muzzle);
  document.addEventListener('visibilitychange',visibility);
  function stop() {
    if(stopped)return;
    stopped=true;cancelAnimationFrame(request);restoreNodes();
    audio.pause();audio.removeAttribute('src');audio.load();
    if(state.video){state.video.pause();state.video.removeAttribute('src');state.video.load();}
    host.removeEventListener('argmute',muzzle);
    audio.removeEventListener('playing',alignAudio);
    document.removeEventListener('visibilitychange',visibility);
    stage.remove();
  }
  function tick(now) {
    if (stopped||ended) return;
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

