const params = new URLSearchParams(location.search);
const archive = document.querySelector("[data-back-archive]");
const config = window.ARG_URLS;
if (archive && config?.archive) archive.href = config.archive;

const key = "yuezao-2004.passage-pending";
const seenKey = "yuezao-2004.passage-shown";
const backKey = "yuezao-2004.return-file";
const moonSeen = "yuezao-2004.moon-home-shown";
const moonPending = "yuezao-2004.moon-home-pending";
const runKey = 'yuezao-2004.run';
const requestedRun = 'yuezao-2004.requested-run';
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const home = !!document.querySelector(".portal-content > .portal-grid");
const visit = params.get("return");
const read = (name) => {
  try { return sessionStorage.getItem(name); } catch { return null; }
};
const write = (name,value) => {
  try {
    if (value) sessionStorage.setItem(name,value);
    else sessionStorage.removeItem(name);
  } catch {}
};
const from = params.get("from");
const originPage = /^(?:post-[1-5]|file-0[1-4]|last)$/.test(from || '') ? from : '';
function filmBookmark(name, value) {
  try {
    if (value === undefined) return localStorage.getItem(name);
    if (value) localStorage.setItem(name,value); else localStorage.removeItem(name);
  } catch {}
}
const validRestart = /^[0-9a-z]{1,16}$/;
const incomingRun = params.get('restart') || '';
const sharedRun = filmBookmark(requestedRun) || '';
const restart = validRestart.test(sharedRun) ? sharedRun : (originPage ? incomingRun : '');
if (validRestart.test(restart)) {
  // Bookmarks are shared by the browser. The return route and the completed
  // performances belong to each tab, including tabs opened by typing the address.
  if (read(runKey) !== restart) {
    [key,seenKey,backKey,moonSeen,moonPending].forEach(name=>write(name,''));
    write(runKey,restart);
  }
  if (filmBookmark(runKey) !== restart) {
    for (const film of ['moon','sanxia']) {
      filmBookmark('yuezao-2004.film.'+film,'');
      filmBookmark('yuezao-2004.film.'+film+'.open','');
    }
    filmBookmark(runKey,restart);
  }
}
if (visit || originPage) {
  write("yuezao-2004.quiet", params.has("silent") ? "1" : "");
  write("yuezao-2004.still", params.has("reduced") ? "1" : "");
  if (visit === "1" && home) {
    write(key, "1");
    write(seenKey, "");
    write(moonSeen, "");
  }
  write(backKey, visit ? (visit === "2" ? "file-03" : "file-02") : originPage);
  const clean = new URL(location.href);
  ['return','from','restart','silent','reduced'].forEach(name=>clean.searchParams.delete(name));
  history.replaceState(history.state, "", clean);
}
if (archive && (visit || read(backKey))) {
  const href = new URL(archive.href);
  href.hash = visit === "2" ? "file-03" : (read(backKey) || "file-02");
  archive.href = href;
}

for (const collapse of document.querySelectorAll(".local-rendition")) {
  const video = collapse.querySelector("video");
  if (!video) continue;
  rememberFilm(collapse, video);
  if (collapse.querySelector('summary[data-view-film="moon"]')) watchMoonEnding(collapse, video);
}

// Players leave the tape to compare a numbered plate and then come back.
// Restore a paused player only after its metadata is available.
function rememberFilm(panel, video) {
  const film = panel.querySelector('summary[data-view-film]').dataset.viewFilm;
  const storageKey = 'yuezao-2004.film.' + film;
  const bookmark = Number(filmBookmark(storageKey));
  let restoring = bookmark > 0;
  let lastSecond = -1;
  if (restoring) {
    video.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(video.duration) && bookmark < video.duration - 1) video.currentTime = bookmark;
      restoring = false;
    }, {once:true});
    if (filmBookmark(storageKey + '.open')) panel.open = true;
  }
  function savePosition() {
    if (restoring || !Number.isFinite(video.duration)) return;
    const second = Math.floor(video.currentTime);
    if (second === lastSecond) return;
    lastSecond = second;
    filmBookmark(storageKey, second > 0 && !video.ended ? String(second) : '');
  }
  function prepare() {
    if (video.preload === 'none') video.preload = 'metadata';
  }
  if (panel.open) prepare();
  panel.addEventListener('toggle', () => {
    filmBookmark(storageKey + '.open', panel.open ? '1' : '');
    if (panel.open) prepare();
    else video.pause();
  });
  if (quietSound()) video.muted = true;
  video.addEventListener('timeupdate', savePosition);
  video.addEventListener('seeked', savePosition);
  video.addEventListener('ended', () => {
    filmBookmark(storageKey, ''); filmBookmark(storageKey + '.open', '');
  });
  window.addEventListener('pagehide', savePosition);
}
const stage = document.querySelector(".portal-stage");
const returningFromMoon = home && params.get("reel") === "04-WS-02";
if (returningFromMoon) {
  const clean = new URL(location.href);
  ["reel", "level"].forEach(name => clean.searchParams.delete(name));
  history.replaceState(history.state, "", clean);
  if (consumeMoonReturn() && !read(moonSeen)) {
    write(moonSeen, "1");
    if (!quietMotion()) showMoonHome(stage);
  }
} else if (home && (visit === "1" || read(key)) && !read(seenKey)) {
  const timer = setTimeout(begin, 850);
  stage.addEventListener("pointerdown", () => {
    clearTimeout(timer);
    begin();
  }, { once: true, passive: true });
}

let starting = false;

function quietMotion() {
  return params.has("reduced") || read("yuezao-2004.still") === "1" || motionQuery.matches;
}

function quietSound() {
  return params.has("silent") || read("yuezao-2004.quiet") === "1";
}

function consumeMoonReturn() {
  try {
    const armed = sessionStorage.getItem(moonPending) === "1";
    sessionStorage.removeItem(moonPending);
    return armed;
  } catch {
    // The transient navigation parameter also supports browsers with storage disabled.
    return true;
  }
}

function watchMoonEnding(collapse, video) {
  if (quietSound()) video.muted = true;
  if (read(moonSeen)) return;
  video.addEventListener("play", () => {
    if (!quietMotion()) import(window.ARG_PATH("fx/moon-reel.js?v=3")).then(reel => reel.prepareMoonEnding()).catch(() => {});
  }, { once:true });
  video.addEventListener("ended", () => {
    if (!video.ended || !collapse.open || read(moonSeen)) return;
    collapse.open = false;
    write(moonPending, "1");
    const next = new URL(window.ARG_URLS.portal);
    next.searchParams.set("reel", "04-WS-02");
    next.searchParams.set("level", String(video.volume));
    if (quietSound() || video.muted || video.volume === 0) next.searchParams.set("silent", "1");
    if (quietMotion()) next.searchParams.set("reduced", "1");
    location.assign(next);
  });
}

async function showMoonHome(stage) {
  let left = false;
  window.addEventListener("pagehide", () => { left = true; }, { once:true });
  try {
    const reel = await import(window.ARG_PATH("fx/moon-reel.js?v=3"));
    if (left || quietMotion()) return;
    const level = params.has("level") ? Number(params.get("level")) : 1;
    reel.playMoonEnding({stage, muted:quietSound(), volume:Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 1});
  } catch {
    // The returned county homepage also works on its own.
  }
}

async function begin() {
  if (starting) return;
  starting = true;
  const reduced = quietMotion();
  if (reduced) {
    write(key,"");
    write(seenKey,"1");
    return;
  }
  let reels;
  try {
    reels = await import(window.ARG_PATH("fx/reels.js?v=3"));
  } catch {
    write(key, "");
    return;
  }
  const overlay = document.createElement("div");
  overlay.id = "portal-effects";
  const host = document.createElement("div");
  host.id = "portal-fx-layer";
  const tools = document.createElement("div");
  tools.id = "portal-fx-tools";
  const mute = document.createElement("button");
  const skip = document.createElement("button");
  let muted = quietSound();
  let stop;
  let closed = false;
  const wasInert=stage.inert;
  mute.type = skip.type = "button";
  tools.setAttribute("role","group");
  tools.setAttribute("aria-label","演出播放控制");
  mute.textContent = muted ? "开启声音" : "静音";
  skip.textContent = "跳过异常演出";
  function finish() {
    if (closed) return;
    closed = true;
    stop?.();
    write(key, "");
    write(seenKey, "1");
    stage.inert=wasInert;
    overlay.remove();
    window.removeEventListener("pagehide", finish);
    window.removeEventListener("keydown", keyClose);
  }
  function keyClose(event) {
    if (event.key === "Escape") finish();
  }
  mute.addEventListener("click", () => {
    muted = !muted;
    mute.textContent = muted ? "开启声音" : "静音";
    host.dispatchEvent(new CustomEvent("argmute", { detail: muted }));
  });
  skip.addEventListener("click", finish);
  tools.append(mute, skip);
  overlay.append(host, tools);
  document.body.append(overlay);
  stage.inert=true;
  window.addEventListener("pagehide", finish);
  window.addEventListener("keydown", keyClose);
  try {
    stop = reels.play("portal", host, {source:stage, muted, reduced, onDone:finish,onSoundState:silent=>{
      muted=silent;
      mute.textContent=silent?"开启声音":"静音";
    }});
  }
  catch { finish(); }
}
