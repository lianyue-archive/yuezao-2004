(() => {
  const archive = 'https://lianyue-archive.github.io/';
  const countyBase = 'https://lianyue-archive.github.io/yuezao-2004/';
  const portal = 'https://lianyue-archive.github.io/yuezao-2004/portal/';
  const account = 'https://space.bilibili.com/1701412011/';
  window.ARG_PATH = (p) => new URL(String(p).replace(/^\/+/, ''), document.baseURI).href;
  window.ARG_URLS = {archive, countyBase, portal, account};
})();
