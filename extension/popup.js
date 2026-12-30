const api = globalThis.browser ?? chrome;
const $ = (id) => document.getElementById(id);
const show = (key) => { $('state').textContent = api.i18n.getMessage(key); };

(async () => {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (!/^https?:/.test(tab?.url || '')) return show('unavailable');

  const host = new URL(tab.url).hostname;
  let { off = [] } = await api.storage.local.get('off');
  $('host').textContent = host;
  $('on').checked = !off.includes(host);
  $('on').disabled = false;
  show($('on').checked ? 'on' : 'off');

  $('on').addEventListener('change', async () => {
    off = off.filter((h) => h !== host);
    if (!$('on').checked) off.push(host);
    await api.storage.local.set({ off });
    show($('on').checked ? 'on' : 'off');
    api.tabs.reload(tab.id);
  });
})();
