import {canvas,clamp,crt,draw,fill,frame,lines,loaded,panel,picture,rand,ruled,sized,smooth,stroke,trackSignal,type,wobble} from './paint.js?v=3';

export const pageAudio = ['框里亮着的根本不是电视。','就是我现在正在打字的这个页面。'];
const voicesAt = [10.60,12.98,16];
const defaultClosing = ['电视机没插电，可它还在亮。','全屋噪点，关不掉，也逃不掉。','外面有人声，在念我写的字。'];
const feeds = [
  ['家庭合照','archive/family.webp'],['草图 01','archive/sketch-01.webp'],['草图 02','archive/sketch-02.webp'],
  ['草图 03','archive/sketch-03.webp'],['楼道照片 B','archive/stairs-county-aligned.webp'],['县邮电综合大楼','portal/post.webp'],
  ['南关商业街','portal/shop.webp'],['人民公园','portal/deer.webp'],['县一中','portal/classroom.webp'],
  ['月噪林场','archive/matchbox.webp'],['小学评语单','archive/report.webp'],['手机截图','archive/device-phone.webp'],
  ['04-SX-01','portal/sanxia-open.webp'],['04-SX-01','portal/sanxia-forbidden.webp'],['04-SX-01','portal/sanxia-rollcall.webp'],
  ['04-WS-02','portal/moon-a.webp'],['04-WS-02','portal/moon-c.webp'],['04-WS-02','portal/moon-recovered.webp']
];

export function prepareFinale(poster, sourceImages, words) {
  const video = document.createElement('video');
  video.src = 'media/archive/clip.mp4';
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const channels=(sourceImages?.length ? sourceImages.map((url,i)=>[feeds[i]?.[0] || '离线快照',url]) :
    feeds.map(([label,url])=>[label,'media/'+url])).map(([label,url])=>({label,image:picture(url)}));
  return {
    paper:picture(poster || 'media/archive/sketch-03.webp'),
    television:picture('media/fx/original-crt.webp'),
    channels, video,
    closing:words?.closing ?? defaultClosing,
    system:words?.system ?? '[ 正在读取当前页面：1 人在线 · 声音已同步 ]',
    logout:words?.logout ?? '该用户（恋月癖）已于 2026-09-21 09:14 永久注销账号，当前离线备份已终止同步。'
  };
}

function pageCard(ctx, img, bounds) {
  fill(ctx,'#e6e7e9',bounds);
  draw(ctx,img,bounds,'cover');
  stroke(ctx,'#686e80',1,bounds);
}

function matchPaper(ctx,t,w,h,state) {
  const {paper,snapshot}=state;
  const zoom=smooth(t,1.32,4.76);
  const upright=h>w;
  const sheet=sized(paper,frame(w*(.17-zoom*.15),h*(.06-zoom*.04),w*(.66+zoom*.30),h*.93),'contain');
  // The outermost hand-drawn frame is where the live page first appears.
  const box=frame(sheet.x+sheet.w*.06,sheet.y+sheet.h*.126,sheet.w*.885,sheet.h*.735);
  const reveal=smooth(t,1.42,4.40);
  const page=frame(0,0,w,h);
  fill(ctx,'#d1d2d8',page);
  if (upright) {
    const light=ctx.createLinearGradient(0,0,0,h);
    light.addColorStop(0,'#a9acb5');light.addColorStop(.44,'#ece9e4');light.addColorStop(1,'#898d9b');
    fill(ctx,light,page);
    draw(ctx,paper,page,'cover',.13*(1-reveal));
  }
  if (t>=1.4) {
    pageCard(ctx,snapshot,box);
    for (const [x,y,ww,hh] of [[.135,.21,.74,.58],[.237,.29,.54,.415],[.333,.37,.35,.268]]) {
      ctx.globalAlpha=.68*reveal;
      pageCard(ctx,snapshot,frame(sheet.x+sheet.w*x,sheet.y+sheet.h*y,sheet.w*ww,sheet.h*hh));
    }
    ctx.globalAlpha=1;
  }
  ctx.save();
  if (t>=1.4) ctx.globalCompositeOperation='multiply';
  draw(ctx,paper,sheet,'stretch',1-reveal*.90);
  ctx.restore();
  if (t>=3.65) {
    ctx.globalAlpha=smooth(t,3.65,5.10);
    pageCard(ctx,snapshot,page);
    ctx.globalAlpha=1;
  }
}

function quietPage(ctx,t,w,h,state) {
  pageCard(ctx,state.snapshot,frame(0,0,w,h));
  if (t<6.68) return;
  const upright=h>w;
  const width=w*(upright?.93:.76);
  const font=clamp(w*(upright?.047:.024),14,29);
  const card=frame((w-width)*.5,h*(upright?.54:.58),width,Math.min(h*.30,font*7.5));
  panel(ctx,card,'恋月癖  ·  2026-09-21 02:17',inside=>{
    fill(ctx,'#eeeced',inside);
    if (t<10.60) {
      lines(ctx,pageAudio[t<8?0:1],w*.50,inside.y+inside.h*.47,inside.w*.91,font,font*1.24,'#383745',500);
      return;
    }
    for (const [i, at] of voicesAt.entries()) {
      if (t<at) break;
      ctx.globalAlpha=state.reduced?1:smooth(t,at,at+.32);
      type(ctx,state.closing[i],w*.5,inside.y+inside.h*(.24+i*.26),font,'#2b283a',bodyFont,600,'center');
      ctx.globalAlpha=1;
    }
  });
}

const bodyFont = '"Microsoft YaHei","PingFang SC",sans-serif';

function channelAt(channels,index) {
  return channels[index % channels.length];
}

function openTelevision(ctx,t,w,h,state) {
  const open=smooth(t,17.89,21.65);
  const push=smooth(t,20.93,24.30);
  const upright=h>w;
  const input=channelAt(state.channels,Math.floor((t-17.89)*1.8));
  const image=loaded(state.video)&&t>19.85&&t<22.54?state.video:input.image;
  const pocket=frame(w*(.37-open*.13),h*(upright?.38:.27),w*(.26+open*.22),h*(.19+open*.08));
  if (t<20.32) {
    ctx.globalAlpha=.24+.76*open;
    crt(ctx,image,pocket,t,.21+open*.28,state.noise);
    ctx.globalAlpha=1;
    return;
  }
  const drift=w*.022*Math.sin(t*1.77);
  const placement=frame(w*(.025-push*.20)+drift,h*((upright?.21:.04)-push*.11),
    w*(.95+push*.40),h*((upright?.57:.91)+push*.17));
  const shot=sized(state.television,placement,'contain');
  draw(ctx,state.television,shot,'stretch',.96);
  const glass=frame(shot.x+shot.w*.217,shot.y+shot.h*.099,shot.w*.565,shot.h*.751);
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(glass.x,glass.y,glass.w,glass.h,glass.w*.073);
  else ctx.rect(glass.x,glass.y,glass.w,glass.h);
  ctx.clip();
  crt(ctx,image,glass,t,.42+push*.43,state.noise);
  ctx.restore();
}

function replaceRoom(ctx,t,w,h,state) {
  if (t<21.2) return;
  const pressure=smooth(t,21.20,24.46);
  const near=smooth(t,22.05,26.75);
  const field=Math.floor(t*15);
  const shift=t<22.79?5:t<23.78?4:t<24.78?7:t<25.89?6:5;
  const image=t<22.1&&loaded(state.video)?state.video:channelAt(state.channels,shift).image;
  const open=frame(w*(.28-near*.38),h*(.21-near*.30),w*(.44+near*.76),h*(.54+near*.64));
  const full=frame(0,0,w,h);
  const surface=frame(open.x-w*.13*near,open.y-h*.14*near,open.w*(1+.28*near),open.h*(1+.35*near));
  ctx.save();
  ctx.beginPath();
  for (let band=0;band<=13;band++) {
    const x=open.x+(rand(band*5.1+field*.03)-.5)*w*.044;
    const y=open.y+open.h*band/13;
    if (band===0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }
  for (let band=13;band>=0;band--) {
    const x=open.x+open.w+(rand(band*7.9+field*.06)-.5)*w*.059;
    ctx.lineTo(x,open.y+open.h*band/13);
  }
  ctx.closePath();
  ctx.clip();
  ctx.globalAlpha=pressure*(.47+near*.47);
  draw(ctx,image,surface,'cover');
  fill(ctx,'#11182682',full);
  ctx.restore();

  // Different rows of the infiltrating channel arrive out of registration.
  for (let i=0;i<Math.floor(near*14);i++) {
    const y=h*(.09+rand(i*3.2+field*.02)*.82);
    const thickness=h*(.008+rand(i*5.8+field*.05)*.019);
    const slip=(rand(i*6.7+field*.08)-.5)*w*.22*near;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,y,w,thickness);
    ctx.clip();
    draw(ctx,image,frame(surface.x+slip,surface.y+slip*.13,surface.w,surface.h),'cover',near*.53);
    ctx.restore();
  }
}

function feedWindow(ctx, box, channel, t, alpha, urgency, variant) {
  ctx.save();
  ctx.globalAlpha=alpha;
  panel(ctx,box,channel.label,inside=>{
    fill(ctx,variant%3===0?'#78808c':'#202735',inside);
    draw(ctx,channel.image,inside,variant%4===1?'contain':'cover',.87);
    fill(ctx,variant%3===1?'#39263849':'#11182552',inside);
    const step=inside.h>160?4:3;
    const shift=Math.floor(t*13+variant)%step;
    ctx.fillStyle='#1010163e';
    for (let y=inside.y+shift;y<inside.y+inside.h;y+=step) ctx.fillRect(inside.x,y,inside.w,1);
  },urgency);
  ctx.restore();
}

function pileWindows(ctx,t,w,h,state) {
  const up=h>w;
  const growth=smooth(t,18.04,26.27);
  const force=smooth(t,21.04,26.8);
  const bands=up?6:4;
  const columns=up?2:4;
  for (let i=0;i<40;i++) {
    const start=i<12?18.05+i*.26:i<28?21.17+(i-12)*.145:23.76+(i-28)*.21;
    const born=smooth(t,start,start+.31);
    if (born===0) continue;
    const size=rand(i*8.21+1.2);
    const c=i%columns;
    const r=Math.floor(i/columns)%bands;
    const wide=w*(up?.47+size*.34:.26+size*.22)*(1+force*.14);
    const high=clamp(wide*(.45+rand(i*4.19)*.24),h*.091,h*(up?.36:.39));
    const cx=w*((c+.5)/columns+(rand(i*.83)-.5)*.19);
    const cy=h*((r+.5)/bands+(rand(i*4.27)-.5)*.14);
    const vx=(1-born)*(c<columns*.5?-1:1)*w*.12+wobble(w*force*.022,t+i*.31,6.4+i*.18);
    const vy=(1-born)*(r%2?1:-1)*high*.34+wobble(h*force*.016,t+i*.67,7.1+i*.13);
    const box=frame(cx-wide*.50+vx,cy-high*.5+vy,wide,high);
    const sample=channelAt(state.channels,i+Math.max(0,Math.floor((t-start)*(.92+growth*.36))));
    feedWindow(ctx,box,sample,t,born*(.63+growth*.29),force,i);
  }

  // Hold recognizable material in the foreground while the smaller windows misregister behind it.
  const focus=smooth(t,22.34,24.67);
  if (focus>0) {
    const ww=w*(up?.91:.67);
    const hh=Math.min(h*(up?.32:.65),ww*.64);
    const center=frame(w*.5-ww*.5+wobble(w*.019*force,t,7.1),h*(up?.43:.32)-hh*.5,ww,hh);
    const sample=channelAt(state.channels,t<23.48?0:t<24.59?17:t<25.68?12:5);
    feedWindow(ctx,center,sample,t,focus*.93,force,0);
  }
  const close=smooth(t,24.60,26.14);
  if (close>0) {
    const ww=w*(up?.89:.49);
    const hh=Math.min(ww*.49,h*.36);
    const lower=frame(w*(up?.08:.46)-wobble(w*.024,t,8.1),h*.76-hh*.44,ww,hh);
    const sample=channelAt(state.channels,t<25.60?4:t<26.47?13:16);
    feedWindow(ctx,lower,sample,t,close*.94,force,4);
  }
}

function transmitVoices(ctx,t,w,h,state) {
  const amount=smooth(t,20.32,26.87);
  const layer=Math.floor(t*4);
  for (let i=0;i<Math.round(amount*28);i++) {
    const row=(i+.46)/28;
    const y=h*row + wobble(h*.018,t+i*.37,3.58);
    const px=clamp(w*(.033+rand(i*.39)*.035),12,h>w?30:46);
    const start=w*(.05+rand(i*3.13)*.58)-amount*w*.14;
    const end=w*(.52+rand(i*.81)*.43);
    const text=state.closing[(i+Math.floor(layer*.22))%state.closing.length];
    ctx.save();
    ctx.beginPath();
    ctx.rect(start,y-px*.52,end,px*1.08);
    ctx.clip();
    ctx.globalAlpha=amount*(.27+.43*rand(i*.18));
    fill(ctx,i%4===1?'#282d47':'#1b1a27',frame(start,y-px*.51,end,px));
    type(ctx,text,start+8+(rand(i*.4+layer*.6)-.5)*px*.8,y,px,i%4===1?'#d4d5df':'#c1acb5',bodyFont,650);
    ctx.restore();
  }
}

function bringVoicesForward(ctx,t,w,h,state) {
  const toward=smooth(t,24.4,26.5);
  if (!toward) return;
  const font=clamp(w*.063,18,h>w?34:61);
  for (const [i,at] of [24.5,25.22,25.84].entries()) {
    const arrive=smooth(t,at,at+.40);
    if (!arrive) continue;
    const y=h*(.26+i*.22)+wobble(h*.018,t+i*.87,5.1);
    const x=w*(i===1?.51:.48)+wobble(w*.036,t+i*.45,5.8);
    ctx.save();
    ctx.globalAlpha=arrive*(.48+toward*.20);
    fill(ctx,'#1d1e2b',frame(w*.024,y-font*.57,w*.952,font*1.19));
    type(ctx,state.closing[i],x+3,y+1,font,'#8b5667',bodyFont,700,'center');
    type(ctx,state.closing[i],x,y,font,'#d2cbd4',bodyFont,700,'center');
    ctx.restore();
  }
}

function overload(ctx,t,w,h,state) {
  if (state.reduced) return;
  if (t>19&&state.video.paused&&!state.clipTried) {
    state.clipTried=true;
    state.video.play().catch(()=>{});
  }
  const full=frame(0,0,w,h);
  const load=smooth(t,17.89,24.73);
  const peak=smooth(t,22.05,27.28);
  const shade=ctx.createRadialGradient(w*.46,h*.42,w*.059,w*.53,h*.5,Math.hypot(w,h)*.55);
  shade.addColorStop(0,'#0e152722');shade.addColorStop(.66,'#101728cc');shade.addColorStop(1,'#131622');
  ctx.globalAlpha=load*.94;
  fill(ctx,shade,full);
  ctx.globalAlpha=1;
  openTelevision(ctx,t,w,h,state);
  replaceRoom(ctx,t,w,h,state);
  if (peak>.06) {
    ctx.globalAlpha=peak*.26;
    draw(ctx,state.countySnapshot,full,'cover');
    ctx.globalAlpha=1;
  }
  pileWindows(ctx,t,w,h,state);
  transmitVoices(ctx,t,w,h,state);

  const snow=smooth(t,23.2,27.43);
  const rising=h*(.97-snow*1.19);
  const sweep=ctx.createLinearGradient(0,rising-h*.18,0,rising+h*.22);
  sweep.addColorStop(0,'#0c111a00');sweep.addColorStop(.64,'#1b243886');sweep.addColorStop(1,'#171e329d');
  ctx.globalAlpha=snow*.79;
  fill(ctx,sweep,full);
  ctx.globalAlpha=1;
  state.noise(ctx,t,full,load*.21);
  const clippedTop=Math.max(0,rising);
  const staticLift=snow*snow*(.38+.23*smooth(t,26.50,27.40));
  if (h-clippedTop>1) state.noise(ctx,t,frame(0,clippedTop,w,h-clippedTop),staticLift);
  bringVoicesForward(ctx,t,w,h,state);
  ruled(ctx,t,w,h,load*.92);
  trackSignal(ctx,state.backup,w,h,t,load*.61+peak*.43,716);
}

function logoutPage(ctx,t,w,h,state) {
  const full=frame(0,0,w,h);
  const reveal=state.reduced?1:smooth(t,29.98,30.71);
  fill(ctx,'#11151d',full);
  ctx.globalAlpha=reveal;
  pageCard(ctx,state.countySnapshot,full);
  ctx.globalAlpha=1;
  fill(ctx,'#0a112a21',full);
  const upright=h>w;
  const width=w*(upright?.94:.74);
  const box=frame((w-width)*.5,h*.39,width,clamp(h*.25,122,h*.45));
  const px=clamp(w*(upright?.051:.024),16,33);
  ctx.globalAlpha=state.reduced?1:smooth(t,30.25,30.88);
  panel(ctx,box,'月噪县信息港 · 账号状态',inside=>{
    fill(ctx,'#e9e5e9',inside);
    lines(ctx,state.logout,w*.5,inside.y+Math.max(px*.89,inside.h*.21),inside.w*.88,px,px*1.4,'#4a3b4b',650);
  },.72);
  ctx.globalAlpha=1;
  if (!state.reduced) ruled(ctx,t,w,h,(1-smooth(t,30.44,30.89))*.57+smooth(t,32.62,33.62)*.37);
}

function powerOff(ctx,t,w,h,state) {
  if (!state.cutPlate) {
    state.cutPlate=canvas(w,h);
    state.cutPlate.getContext('2d').drawImage(ctx.canvas,0,0);
  }
  fill(ctx,'#080910',frame(0,0,w,h));
  if (state.reduced || t>=34.76) return;
  const collapse=smooth(t,33.62,34.02);
  if (t<34.02) {
    const width=w*(1-.065*collapse);
    const high=Math.max(1,h*Math.pow(1-collapse,1.38));
    const box=frame((w-width)*.5,h*.5-high*.5,width,high);
    draw(ctx,state.cutPlate,box,'stretch');
    const fringe=ctx.createLinearGradient(0,h*.5-5,0,h*.5+5);
    fringe.addColorStop(0,'#647d9f00');fringe.addColorStop(.5,'#abbfdbba');fringe.addColorStop(1,'#647d9f00');
    ctx.globalAlpha=.78*collapse;
    fill(ctx,fringe,frame(box.x,h*.5-5,box.w,10));
    ctx.globalAlpha=1;
  } else {
    const length=w*.46*Math.pow(1-smooth(t,34.02,34.33),2)+1;
    ctx.globalAlpha=(1-smooth(t,34.10,34.76))*.81;
    fill(ctx,'#bec9dd',frame(w*.50-length,h*.50-1,length*2,2));
    const residue=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,11+length*.065);
    residue.addColorStop(0,'#b9cbe7b5');residue.addColorStop(1,'#333f5900');
    fill(ctx,residue,frame(w*.50-30,h*.50-17,60,34));
    ctx.globalAlpha=1;
  }
}

export function finalScene(ctx,t,w,h,state) {
  if (t<5.12) return matchPaper(ctx,t,w,h,state);
  if (t<27.56) {
    quietPage(ctx,t,w,h,state);
    if (t>=17.89) overload(ctx,t,w,h,state);
    return;
  }
  if (t<29.98) {
    fill(ctx,'#11151d',frame(0,0,w,h));
    const size=clamp(w*(h>w?.047:.030),15,36);
    const text=h>w?state.system.replace(' · ','\n· '):state.system;
    lines(ctx,text,w*.50,h*.47,w*.90,size,size*1.43,'#b8c2cc',550);
    return;
  }
  if (t<33.62) return logoutPage(ctx,t,w,h,state);
  powerOff(ctx,t,w,h,state);
}
