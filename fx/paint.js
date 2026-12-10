const TAU = Math.PI * 2;

export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const scale = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t, a, b) => {
  const p = scale(t, a, b);
  return p * p * (3 - 2 * p);
};
export const rand = n => {
  const s = Math.sin(n * 73.193 + 9.74) * 43758.5453;
  return s - Math.floor(s);
};
export const picture = (url) => {
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  return image;
};
export const loaded = img => (img?.naturalWidth || img?.videoWidth || img?.width) && (img?.naturalHeight || img?.videoHeight || img?.height) &&
  (img?.tagName === 'IMG' ? img.complete && img.naturalWidth > 0 : img?.tagName === 'VIDEO' ? img.readyState >= 2 : !!img);
export function frame(x, y, w, h) { return { x, y, w, h }; }

export function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}

export function fitCanvas(el, container) {
  const {width, height} = container.getBoundingClientRect();
  if (width < 40 || height < 40) return false;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(910000 / (width * height)));
  const w = Math.round(width * ratio), h = Math.round(height * ratio);
  if (el.width === w && el.height === h) return false;
  el.width = w;
  el.height = h;
  return true;
}

function imageSize(img) { return [img.naturalWidth || img.videoWidth || img.width, img.naturalHeight || img.videoHeight || img.height]; }

export function sized(img, area, mode = 'contain') {
  if (!loaded(img)) return area;
  const [w, h] = imageSize(img);
  const z = (mode === 'contain' ? Math.min : Math.max)(area.w / w, area.h / h);
  return frame(area.x + (area.w-w*z)*.5, area.y + (area.h-h*z)*.5, w*z, h*z);
}

export function draw(ctx, img, area, mode = 'contain', opacity = 1) {
  if (!loaded(img)) return;
  const d = mode === 'stretch' ? area : sized(img, area, mode);
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  ctx.globalAlpha *= clamp(opacity);
  ctx.drawImage(img, d.x, d.y, d.w, d.h);
  ctx.restore();
}

export function fill(ctx, color, area) {
  ctx.fillStyle = color;
  ctx.fillRect(area.x, area.y, area.w, area.h);
}

export function stroke(ctx, color, line, area) {
  ctx.lineWidth = line;
  ctx.strokeStyle = color;
  ctx.strokeRect(area.x, area.y, area.w, area.h);
}

export function type(ctx, text, x, y, size, fillStyle, family = '"Microsoft YaHei","PingFang SC",sans-serif', weight = 400, align = 'left') {
  ctx.fillStyle = fillStyle;
  ctx.font = weight + ' ' + size + 'px ' + family;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function lines(ctx, text, cx, cy, width, size, rowHeight, color, weight = 400) {
  ctx.font = weight + ' ' + size + 'px "Microsoft YaHei","PingFang SC",sans-serif';
  const words = text.match(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}|[A-Za-z0-9_:-]+|./gsu) || [];
  let line = '', n = 0;
  for (const word of words) {
    const punctuation = /^[，。！？；、：）】》]$/u.test(word);
    if (word==='\n' || (!punctuation&&line&&ctx.measureText(line + word).width>width)) {
      type(ctx, line.trimEnd(), cx, cy + n * rowHeight, size, color, undefined, weight, 'center');
      n++; line = '';
    }
    if (word!=='\n') line += line ? word : word.trimStart();
  }
  if (line) type(ctx, line.trimEnd(), cx, cy+n*rowHeight, size, color, undefined, weight, 'center');
  return n+1;
}

export function noisePainter() {
  const texture = canvas(232, 212);
  const ink = texture.getContext('2d');
  const raster = ink.createImageData(texture.width, texture.height);
  let last = -1;
  return (ctx, t, area, opacity, vertical = false) => {
    const tick = Math.floor(t*21);
    if (tick !== last) {
      last = tick;
      let n = tick * 1376312589 + 156534969;
      for (let y=0; y<texture.height; y++) {
        const gate = Math.sin(y*.75 + tick*.37);
        for (let x=0; x<texture.width; x++) {
          n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
          const drift = Math.sin(x*.09 + y*.34 + tick*.17);
          const level = (n & 95) + 27 + 12 * gate + 17 * drift;
          const offset = (y*texture.width+x)*4;
          raster.data[offset] = level*.87;
          raster.data[offset+1] = level*.92;
          raster.data[offset+2] = level;
          raster.data[offset+3] = 255;
        }
      }
      ink.putImageData(raster, 0, 0);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (vertical) {
      ctx.beginPath();
      ctx.ellipse(area.x+area.w*.51, area.y+area.h*.51, area.w*.56, area.h*.69, 0, 0, TAU);
      ctx.clip();
    }
    draw(ctx, texture, area, 'stretch', opacity);
    ctx.restore();
  };
}

export function ruled(ctx, t, w, h, strength) {
  ctx.save();
  ctx.fillStyle = '#101018';
  ctx.globalAlpha = strength * .23;
  for (let y=Math.floor(t*19)%4; y<h; y+=4) ctx.fillRect(0,y,w,1);
  const band = (t * 133) % (h+80) - 80;
  const gradient = ctx.createLinearGradient(0, band,0,band+85);
  gradient.addColorStop(0,'#b3c5d800'); gradient.addColorStop(.6,'#b3c5d880');
  gradient.addColorStop(1,'#b3c5d800');
  ctx.fillStyle = gradient; ctx.globalAlpha = strength*.46;
  ctx.fillRect(0,band,w,85);
  ctx.restore();
}

export function fieldBreak(ctx, backup, w, h, t, severity, temporalSeed = 0) {
  if (severity <= .015) return;
  const copy = backup.getContext('2d');
  copy.globalAlpha = 1;
  copy.clearRect(0,0,w,h);
  copy.drawImage(ctx.canvas,0,0);
  const group = Math.floor(t * 14) + temporalSeed;
  for (let n=0; n<4+Math.ceil(severity*11); n++) {
    const y = Math.min(h-1, Math.floor(rand(group*27+n*.53)*h));
    const height = Math.min(h-y, 1 + Math.floor((3+22*severity)*rand(group+n*13.8)));
    const delta = Math.floor((rand(group*.25+n*3.51)-.5)*w*.35*severity);
    ctx.drawImage(backup,0,y,w,height,delta,y,w,height);
    if (n % 3 === 0) {
      ctx.fillStyle = 'rgba(43,21,28,.22)';
      ctx.fillRect(delta,y,w,Math.max(1,height*.23));
    }
    if (n % 4 === 0 && severity>.45) {
      ctx.globalAlpha = .2;
      ctx.drawImage(backup,Math.floor(w*.15),y,Math.floor(w*.75),height,0,y,w,height);
      ctx.globalAlpha = 1;
    }
  }
}

export function crt(ctx, img, box, t, gain, noise) {
  ctx.save(); ctx.beginPath(); ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();
  fill(ctx,'#0f1115',box);
  if (loaded(img)) {
    ctx.filter = 'saturate(' + (.54-gain*.29) + ') brightness(' + (.77-gain*.19) + ')';
    const field = Math.max(0,Math.sin(t*11))*box.w*gain*.017;
    draw(ctx,img,frame(box.x-field,box.y,box.w+2*field,box.h),'cover');
    ctx.filter = 'none';
  }
  const hh = 1+Math.floor(box.h/430);
  ctx.fillStyle='rgba(22,16,26,.36)';
  for(let y=box.y;y<box.y+box.h;y+=3*hh)ctx.fillRect(box.x,y,box.w,hh);
  noise(ctx,t,box,.11+gain*.35);
  stroke(ctx,'#676676',1,box);
  ctx.restore();
}

export function panel(ctx, box, label, paintInside, emphasis = 0) {
  ctx.save();
  fill(ctx, '#070a16' + (emphasis > .6 ? '85' : '5a'),frame(box.x+3,box.y+5,box.w,box.h));
  fill(ctx, '#c5cbd3',box);
  const cap = clamp(box.h*.14,17,31);
  const top = ctx.createLinearGradient(box.x,box.y,box.x+box.w,box.y);
  top.addColorStop(0,emphasis>.5?'#25344b':'#263e5d');top.addColorStop(1,emphasis>.5?'#394559':'#637d9e');
  fill(ctx,top,frame(box.x+2,box.y+2,box.w-4,cap-1));
  const px=clamp(box.w*.058,9,13);
  ctx.beginPath();
  ctx.rect(box.x+7,box.y+2,box.w-30,cap-1);
  ctx.clip();
  type(ctx,label,box.x+7,box.y+cap*.51,px,'#e9eff7',undefined,600);
  ctx.restore();
  stroke(ctx,'#526174',1,box);stroke(ctx,'#e0e5ec',1,frame(box.x+1,box.y+1,box.w-3,box.h-3));
  const cross=frame(box.x+box.w-cap*.93,box.y+3,cap*.78,cap*.77);
  fill(ctx,'#bbc2cf',cross);stroke(ctx,'#565e71',1,cross);
  type(ctx,'×',cross.x+cross.w*.5,cross.y+cross.h*.49,cross.h*.88,'#303c50',undefined,600,'center');
  paintInside?.(frame(box.x+5,box.y+cap+5,box.w-10,box.h-cap-10));
}

export function trackSignal(ctx, backup, w, h, t, strength, seed) {
  if (strength <= .02) return;
  const copy = backup.getContext('2d');
  copy.clearRect(0,0,w,h);
  copy.drawImage(ctx.canvas,0,0);
  const field = Math.floor(t * 23) + seed;
  const scan = h * (.52 + .35 * Math.sin(t * 2.87));
  const stripes = Math.floor(6 + strength * 24);
  ctx.save();
  for (let i = 0; i < stripes; i++) {
    const coordinate = (i / stripes) * h;
    const y = Math.floor(clamp(coordinate + (rand(i * 4.7 + field * .12) - .5) * h * .14, 0, h - 2));
    const lines = Math.min(h - y, Math.ceil(1 + rand(i * 13.2 + field) * (2 + h * .022) * strength));
    const skew = Math.sin(i * .67 + t * 6.3) * .52 + (rand(i * .31 + field * .027) - .5) * .72;
    const lock = Math.exp(-Math.abs(scan - y) / (h * .19));
    const slip = Math.trunc((skew + lock * .39) * strength * w * .18);
    const from = Math.round(clamp(y + Math.sin(t * 7.8 + i * 1.16) * lock * h * .033 * strength, 0, h - lines));
    ctx.drawImage(backup,0,from,w,lines,slip,y,w,lines);
    if (Math.abs(slip) > 2) {
      const offset = slip > 0 ? 0 : w + slip;
      const edge = slip > 0 ? w - slip : 0;
      ctx.drawImage(backup,edge,from,Math.abs(slip),lines,offset,y,Math.abs(slip),lines);
    }
    if (i % 3 === 0) {
      ctx.globalAlpha = strength * .29;
      fill(ctx,i % 2 ? '#6b4859' : '#506b90',frame(0,y,w,Math.min(2,lines)));
      ctx.globalAlpha = 1;
    }
  }
  const loss = ctx.createLinearGradient(0,scan-h*.095,0,scan+h*.095);
  loss.addColorStop(0,'#11182800');
  loss.addColorStop(.54,'#101726a0');
  loss.addColorStop(.56,'#a1afbd83');
  loss.addColorStop(.58,'#1a223ba0');
  loss.addColorStop(1,'#15192700');
  ctx.globalAlpha = strength * .62;
  fill(ctx,loss,frame(0,scan-h*.095,w,h*.19));
  ctx.restore();
}

export function wobble(value, t, speed) { return Math.sin(t*speed)*value + Math.cos(t*speed*.55)*value*.38; }

