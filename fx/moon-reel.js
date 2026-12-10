import {fitCanvas,frame,noisePainter,rand,ruled,smooth} from './paint.js?v=3';

const atlasUrl = "media/portal/moon-stills.webp";
const soundUrl = "media/fx/moon-scare.mp3";
const words = ["恢复良好", "症状消失", "全部康复"];
const endAt = 7.45;
const soundAt = .58;
let atlas;

export function prepareMoonEnding() {
  if (!atlas) {
    atlas = new Image();
    atlas.src = atlasUrl;
    atlas.decode?.().catch(() => {});
  }
  return atlas;
}

// All rectangles refer to the original film's 640 × 480 frames in the contact sheet.
const cuts = {
  outline: [0, 68, 69, 155, 334],
  thorax: [2, 118, 84, 191, 259],
  warped: [3, 48, 83, 300, 328],
  scan: [4, 24, 100, 375, 244],
  traces: [5, 38, 84, 389, 302],
};
const progress = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)));

function srcRect(cut) {
  const [cell, x, y, w, h] = cuts[cut];
  return [(cell % 3) * 640 + x, Math.floor(cell / 3) * 480 + y, w, h];
}

function drawCrop(ctx, photo, rect, x, y, width, height) {
  if (!photo?.naturalWidth) return;
  const [sx, sy, sw, sh] = rect;
  const scale = Math.max(width / sw, height / sh);
  const cw = width / scale, ch = height / scale;
  ctx.drawImage(photo, sx + (sw - cw) / 2, sy + (sh - ch) / 2, cw, ch, x, y, width, height);
}

function makePrint(parent, original, kind, index) {
  const canvas = document.createElement("canvas");
  canvas.className = "moon-impression";
  canvas.setAttribute("aria-hidden", "true");
  parent.append(canvas);
  const ctx = canvas.getContext("2d");
  return {canvas, ctx, original, kind, index};
}

function printPhoto(print, sheet, t, beat) {
  const {canvas, ctx, original, kind, index} = print;
  if (!ctx) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (beat === "quiet" || beat === "clear") return;
  const load = progress(.84, 5.85, t);
  const field = Math.floor(t * 14);
  const sky = original?.naturalWidth ? [0, 0, original.naturalWidth, original.naturalHeight] : null;
  const stripe = (yy, hh, dx) => {
    if (!sky) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, yy, w, hh); ctx.clip();
    drawCrop(ctx, original, sky, dx, 0, w, h);
    ctx.restore();
  };
  if (kind === "mast") {
    // Only short horizontal strips of the actual GIF lose registration. Its name remains legible.
    const lines = beat === "peak" ? 6 : beat === "spill" ? 4 : 2;
    const amplitude = beat === "return" ? 3 : 2 + load * 13;
    for (let i = 0; i < lines; i++) {
      const row = (.17 + ((i * .193 + field * .003) % .73)) * h;
      stripe(row, (i === 1 ? .11 : .028) * h, Math.sin(i * 3.7 + field * .4) * amplitude);
    }
    return;
  }

  if (kind === "feature") {
    // The sharpest error lasts less than half a second and fits inside the existing film box.
    if (beat !== "peak") return;
    ctx.fillStyle = "#a6b0b6";
    ctx.fillRect(0, 0, w, h);
    const rect = srcRect("warped");
    drawCrop(ctx, sheet, rect, 0, 0, w * .56, h);
    ctx.save();
    ctx.translate(w, 0); ctx.scale(-1, 1);
    drawCrop(ctx, sheet, srcRect("traces"), 0, 0, w * .46, h);
    ctx.restore();
    return;
  }

  const lead = kind === "poster";
  const onset = lead ? 1.18 : [.98, 2.20, 2.95, 3.46][index];
  if (t < onset) return;
  const amount = progress(onset, onset + .86, t);
  const decay = beat === "return" ? 1 - progress(6.49, 6.99, t) : 1;
  if (!decay) return;
  ctx.save();
  ctx.globalAlpha = (.29 + .70 * load) * amount * decay;
  if (beat === "peak" || (beat === "spill" && !lead && t > 5.31)) {
    // The four existing photo windows register adjoining pieces of one film frame.
    const rect = srcRect("warped");
    const portion = lead ? rect : [rect[0] + index * rect[2] * .18, rect[1] + 12, rect[2] * .48, rect[3] - 24];
    drawCrop(ctx, sheet, portion, 0, 0, w, h);
  } else {
    const first = lead ? "outline" : ["thorax", "warped", "scan", "traces"][index];
    const second = lead ? "warped" : ["scan", "traces", "warped", "thorax"][index];
    const cut = (t > 3.73 + index * .13 && (field + index) % 14 > 3) ? second : first;
    const reveal = (.17 + .83 * progress(onset, 3.83 + index * .11, t)) * w;
    ctx.save();
    ctx.beginPath(); ctx.rect(lead ? 0 : (w - reveal) * .56, 0, reveal, h); ctx.clip();
    drawCrop(ctx, sheet, srcRect(cut), 0, 0, w, h);
    ctx.restore();
    // A strip of the original photograph keeps its connection to the corrupted image.
    stripe(h * (.26 + .06 * index), h * (.06 + (1 - load) * .11), 2 + load * 5);
  }
  ctx.fillStyle = "rgba(31,47,71,.15)";
  for (let y = (field + index) % 4; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  ctx.restore();
}

function collectLines(stage) {
  const rows = [];
  function group(selector, begin, step, order) {
    [...stage.querySelectorAll(selector)].forEach((el, i) => {
      const copy = document.createElement("span");
      copy.className = "moon-overprint";
      copy.setAttribute("aria-hidden", "true");
      el.append(copy);
      rows.push({el, copy, starts:begin + step * i, phrase:(order + i) % 3, visible:false});
    });
  }
  group(".portal-mid .portal-box:first-child .portal-list li:nth-child(n+3) a", 1.02, .72, 0);
  group(".portal-ticker div a", 2.03, .72, 1);
  group(".portal-mid .portal-box:first-child .portal-list li:nth-child(-n+2) a", 2.38, .42, 1);
  group(".portal-right .portal-list a", 2.5, .26, 1);
  group(".portal-photo-title", 2.59, .34, 0);
  group(".portal-feature h3 a, .portal-feature-copy p", 2.92, .36, 0);
  group(".portal-band > span", 3.18, .16, 1);
  group(".portal-left .portal-list a", 3.42, .19, 1);
  group(".portal-nav a:nth-child(n+2):nth-child(-n+5)", 4.49, .15, 2);
  return rows;
}

function markLine(row, t, beat) {
  const {el, copy, starts, phrase} = row;
  const active = t >= starts && beat !== "clear" && !(beat === "return" && t > 6.52 + phrase * .16);
  if (active !== row.visible) {
    el.classList.toggle("moon-type", active);
    row.visible = active;
  }
  if (!active) return;
  let phraseText = words[phrase];
  if (t > 4.13 + phrase * .16 && beat !== "return") phraseText = words[2];
  if (el.closest(".portal-list") && t > 2.34 && t < 5.95 && phrase === 0) phraseText += "　" + phraseText;
  if (copy.textContent !== phraseText) {
    copy.textContent = phraseText;
    copy.dataset.ink = phraseText;
  }
}

function spillSignal(canvas, ctx, noise, sheet, t) {
  const w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const amount=smooth(t,4.36,6.05)*(1-smooth(t,6.30,6.96));
  if (amount<=.01 || w<40 || h<40) return;
  const field=Math.floor(t*15);
  const upright=h>w;
  const plate=srcRect(t<5.65?'scan':'warped');
  const size=upright?w*.92:h*.88;
  const y=h*(upright?.23:.11),x=(w-size)*.5;
  const traces=Math.floor(2+amount*13);
  for (let i=0;i<traces;i++) {
    const row=h*((i+.43)/traces)+(rand(i*3.8+field*.09)-.5)*h*.095;
    const slip=w*(rand(i*8.23+field*.03)-.5)*amount*.26;
    const high=h*(.007+.042*amount*rand(i*.16+field*.052));
    ctx.save();ctx.beginPath();ctx.rect(0,row,w,high);ctx.clip();
    ctx.globalAlpha=amount*.68;
    ctx.fillStyle='#253149';ctx.fillRect(0,row,w,high);
    drawCrop(ctx,sheet,plate,x+slip,y,size,h*(upright?.61:.80));
    ctx.restore();
  }
  noise(ctx,t,frame(0,0,w,h),amount*.15);
  ruled(ctx,t,w,h,amount*.52);
}

export function playMoonEnding({stage = document.querySelector(".portal-stage"), muted = false, volume = 1} = {}) {
  if (!stage?.querySelector(".portal-content > .portal-grid") || document.querySelector("#moon-effects")) return;
  const sheet = prepareMoonEnding();
  const rows = collectLines(stage);
  const prints = [];
  for (const [i, img] of [...stage.querySelectorAll(".portal-miniature img")].entries()) {
    prints.push(makePrint(img.parentElement, img, "photo", i));
  }
  const film = stage.querySelector(".portal-film-still img");
  const banner = stage.querySelector(".portal-mast img");
  if (film) {
    prints.push(makePrint(film.parentElement, film, "poster", 0));
    prints.push(makePrint(stage.querySelector(".portal-feature"), film, "feature", 0));
  }
  if (banner) prints.push(makePrint(stage.querySelector(".portal-mast"), banner, "mast", 0));

  const raster=document.createElement('canvas');
  raster.id='moon-raster';
  raster.setAttribute('aria-hidden','true');
  const signal=raster.getContext('2d');
  const noise=noisePainter();
  let needsSize=true;
  const monitor=new ResizeObserver(()=>{needsSize=true;});
  monitor.observe(raster);
  document.body.append(raster);
  const controls = document.createElement("div");
  controls.id = "moon-effects";
  controls.className = "moon-fx-controls";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "演出播放控制");
  const mute = document.createElement("button"), skip = document.createElement("button");
  mute.type = skip.type = "button";
  skip.textContent = "跳过异常演出";
  controls.append(mute, skip);
  document.body.append(controls);
  const audio = new Audio(soundUrl);
  audio.volume = .76 * volume;
  audio.muted = muted;
  audio.preload = "auto";
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let request = 0, stopped = false, lastFrame = -1;
  let anchor = performance.now(), hiddenAt = document.hidden ? anchor : null;
  let elapsed = 0, audioStarted = false;
  function soundLabel() { mute.textContent = audio.muted || audio.paused ? "开启声音" : "静音"; }
  function playSound() {
    if (stopped || document.hidden || elapsed < soundAt || elapsed >= 7.12) return;
    const offset = elapsed - soundAt;
    if (Number.isFinite(audio.duration) && offset < audio.duration) audio.currentTime = offset;
    audio.play().then(soundLabel, soundLabel);
  }
  function visibility() {
    if (document.hidden) {
      if (hiddenAt === null) hiddenAt = performance.now();
      audio.pause();
    } else if (hiddenAt !== null) {
      anchor += performance.now() - hiddenAt;
      hiddenAt = null;
      if (audioStarted) playSound();
    }
  }
  function onKey(event) { if (event.key === "Escape") finish(); }
  function onPreference(event) { if (event.matches) finish(); }
  function finish() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(request);
    window.removeEventListener("pagehide", finish);
    window.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", visibility);
    preference.removeEventListener("change", onPreference);
    monitor.disconnect();
    raster.remove();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    for (const {copy, el} of rows) { el.classList.remove("moon-type"); copy.remove(); }
    for (const {canvas} of prints) canvas.remove();
    delete stage.dataset.moonBeat;
    const restoreFocus = controls.contains(document.activeElement);
    controls.remove();
    if (restoreFocus) stage.querySelector(".portal-nav a")?.focus({preventScroll:true});
  }
  function tick(now) {
    if (hiddenAt === null) {
      elapsed = (now - anchor) / 1000;
      if (elapsed >= endAt) return finish();
      if (elapsed >= soundAt && !audioStarted) { audioStarted = true; playSound(); }
      const frame = Math.floor(elapsed * 18);
      if (frame !== lastFrame) {
        lastFrame = frame;
        const beat = elapsed < .83 ? "quiet" : elapsed < 2.38 ? "press" : elapsed < 4.38 ? "spread"
          : elapsed < 5.99 ? "spill" : elapsed < 6.43 ? "peak" : elapsed < 7.01 ? "return" : "clear";
        stage.dataset.moonBeat = beat;
        controls.hidden = beat === "quiet";
        if (needsSize) {needsSize=false;fitCanvas(raster,raster);}
        for (const row of rows) markLine(row, elapsed, beat);
        for (const print of prints) printPhoto(print, sheet, elapsed, beat);
        if (signal) spillSignal(raster,signal,noise,sheet,elapsed);
      }
    }
    request = requestAnimationFrame(tick);
  }
  mute.addEventListener("click", () => {
    audio.muted = !(audio.muted || audio.paused);
    if (!audio.muted) playSound();
    soundLabel();
  });
  skip.addEventListener("click", finish);
  window.addEventListener("pagehide", finish, {once:true});
  window.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", visibility);
  preference.addEventListener("change", onPreference);
  audio.addEventListener("playing", soundLabel);
  stage.dataset.moonBeat = "quiet";
  controls.hidden = true;
  soundLabel();
  request = requestAnimationFrame(tick);
  return finish;
}
