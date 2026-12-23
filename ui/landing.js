'use strict';
// The invitation is after "#": the browser keeps it, the server never receives it.
const code = location.hash.slice(1);
if (/^bfp2-hub:[A-Za-z0-9_-]+$/.test(code)) {
  const $ = (id) => document.getElementById(id), win = $('win');
  win.checked = /Windows/.test(navigator.userAgent);
  const show = () => { $('cmd').textContent = `${win.checked ? 'npx.cmd' : 'npx'} -y ${location.origin}/bfp-${document.documentElement.dataset.version}.tgz join ${code}`; };
  win.onchange = show; show();
  $('invited').hidden = false; $('closed').hidden = true;
  $('copy').onclick = async () => { await navigator.clipboard.writeText($('cmd').textContent); $('copy').textContent = 'انتسخ'; };
}
