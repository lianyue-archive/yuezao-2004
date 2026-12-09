// An actual link works independently of this enhancement.
document.querySelectorAll('[data-back-archive]').forEach(el=>{
  if(window.ARG_URLS?.archive)el.href=window.ARG_URLS.archive;
});
