(() => {
  const portal = new URL('portal/', document.currentScript.src);
  const errorPage = new URL('404.html', portal);
  if (location.origin === portal.origin && location.pathname.startsWith(portal.pathname) && location.pathname !== errorPage.pathname) location.replace(errorPage.href);
})();
