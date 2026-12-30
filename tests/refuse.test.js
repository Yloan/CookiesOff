// Loads the real extension in Chromium and checks what it clicks on each page.
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

const EXT = join(__dirname, '../extension');
const MODULES = join(__dirname, '../node_modules');

// Every button records its id; `gone` hides the banner.
const page = (body, script = '') => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width">
<style>.bar{position:fixed;bottom:0;left:0;right:0;padding:16px;background:#eee}</style>
<h1>Page</h1><script>window.log=[];
const hit=(id)=>log.push(id);
const gone=(id,sel='.bar')=>{hit(id);document.querySelector(sel)?.remove()};${script}</script>${body}`;
const bar = (buttons, text = 'We use cookies to improve your visit.') => page(`<div class=bar><p>${text}</p>${buttons}</div>`);
const b = (id, text) => `<button onclick="gone('${id}')">${text}</button>`;

const refusals = {
  'Tout refuser': 'Tout accepter', 'Continuer sans accepter': 'Accepter et fermer', 'Refuser': 'Accepter',
  'Reject all': 'Accept all', 'Decline optional cookies': 'Allow all cookies', 'Only necessary cookies': 'OK',
  'Reject non-essential': 'Accept all', 'I do not accept': 'I accept', 'Refuser les cookies non nécessaires': 'Accepter',
  'N’accepter que les cookies essentiels': 'Tout accepter', 'Alle ablehnen': 'Alle akzeptieren',
  'Nur notwendige Cookies': 'Alle Cookies zulassen', 'Rechazar todo': 'Aceptar todo', 'Rifiuta tutti': 'Accetta tutti',
  'Continua senza accettare': 'Accetta', 'Rejeitar todos': 'Aceitar todos', 'Alles weigeren': 'Nu accepteren',
  'Neka alla': 'Godkänn alla', 'Odrzuć wszystkie': 'Akceptuję', 'すべて拒否': 'すべて許可', '全部拒绝': '全部接受',
};

const untouched = {
  'accept only': bar(b('accept', 'Accept all') + b('ok', 'OK')),
  'refuse and subscribe': bar(b('pay', 'Refuser et s’abonner') + b('accept', 'Tout accepter')),
  'accept analytics too': bar(b('mix', 'Accept necessary and analytics cookies') + b('accept', 'Accept all')),
  'decline outside any banner': page('<p>Our cookies are baked daily.</p>' + b('decline', 'Decline')),
  'decline in an unrelated dialog': page('<div role=dialog class=bar>Join the meeting?' + b('decline', 'Decline') + '</div>'),
  'permanent settings button': page('<div class=bar id=cookie-widget>' + b('settings', 'Cookie settings') + '</div>'),
  'refuse link leaving the page': bar('<a href="/elsewhere">Refuse all</a>' + b('accept', 'Accept all')),
  'toggle that cannot be switched off': bar(
    `<label><input type=checkbox checked onclick="event.preventDefault()"> Marketing</label>` + b('save', 'Save my choices') + b('accept', 'Accept all')),
  'choices made with radio buttons': bar(
    '<label><input type=checkbox> Ads</label><label><input type=radio checked> Yes</label>' + b('save', 'Save my choices')),
};

const settingsPage = page(`<div class=bar><p>Nous utilisons des cookies.</p>
  <button onclick="hit('open');panel.hidden=false">Paramétrer</button>${b('accept', 'Tout accepter')}
  <div id=panel hidden>
    <label><input type=checkbox checked id=need> Cookies nécessaires</label>
    <label><input type=checkbox checked id=ads> Marketing</label>
    <span role=switch aria-checked=true id=stats onclick="this.setAttribute('aria-checked','false')">Statistiques</span>
    <button onclick="gone('save:'+need.checked+','+ads.checked+','+stats.getAttribute('aria-checked'))">Enregistrer mes choix</button>
  </div></div>`);

const lib = (path) => `/lib/${path}`;
const pages = {
  settings: settingsPage,
  late: page('', `setTimeout(()=>{document.body.insertAdjacentHTML('beforeend','<div class=bar>cookies ${b('refuse', 'Reject all').replaceAll("'", "\\'")}</div>')},2500);`),
  shadow: page('<my-consent></my-consent>', `customElements.define('my-consent',class extends HTMLElement{connectedCallback(){
    const s=this.attachShadow({mode:'closed'});s.innerHTML='<div role=dialog>Cookies<button>Accept all</button><button>Deny all</button></div>';
    s.querySelectorAll('button').forEach(x=>x.onclick=()=>{hit(x.textContent);this.remove()})}});`),
  frame: page('<iframe src="http://localhost:PORT/framed" width=300 height=200></iframe>', 'onmessage=e=>hit(e.data);'),
  framed: page('<p>Cookies</p><button onclick="top.postMessage(\'accept\',\'*\')">Accept all</button><button onclick="top.postMessage(\'refuse\',\'*\');this.remove()">Reject all</button>'),
  stubborn: bar('<button onclick="hit(\'refuse\')">Reject all</button>'),
  reload: bar('<button onclick="sessionStorage.n=1+(+sessionStorage.n||0);location.reload()">Reject all</button>'),
  // Real consent libraries, unmodified.
  tarteaucitron: page('', '') + `<script src="${lib('tarteaucitronjs/tarteaucitron.min.js')}"></script><script>
    tarteaucitron.init({privacyUrl:'',hashtag:'#tac',cookieName:'tac',orientation:'middle',DenyAllCta:true,AcceptAllCta:true,highPrivacy:true,mandatory:true});
    tarteaucitron.user.gtagUa='G-TEST';(tarteaucitron.job=tarteaucitron.job||[]).push('gtag');</script>`,
  vanilla: page('', '') + `<link rel=stylesheet href="${lib('vanilla-cookieconsent/dist/cookieconsent.css')}">
    <script src="${lib('vanilla-cookieconsent/dist/cookieconsent.umd.js')}"></script><script>
    CookieConsent.run({hideFromBots:false,categories:{necessary:{enabled:true,readOnly:true},ads:{enabled:true}},language:{default:'fr',translations:{fr:{
      consentModal:{title:'Cookies',description:'Nous utilisons des cookies.',acceptAllBtn:'Tout accepter',showPreferencesBtn:'Gérer mes préférences'},
      preferencesModal:{title:'Préférences de cookies',acceptAllBtn:'Tout accepter',savePreferencesBtn:'Enregistrer mes choix',
        sections:[{title:'Nécessaires',linkedCategory:'necessary'},{title:'Publicité',linkedCategory:'ads'}]}}}}});</script>`,
  klaro: page('', '') + `<script>var klaroConfig={version:1,elementID:'klaro',storageMethod:'cookie',cookieName:'klaro',default:true,mustConsent:false,acceptAll:true,
    lang:'en',translations:{en:{purposes:{ads:'Ads'}}},services:[{name:'ads',purposes:['ads']}]};</script><script src="${lib('klaro/dist/klaro.js')}"></script>`,
};
Object.entries(refusals).forEach(([no, yes], i) => { pages[`text${i}`] = bar(b('accept', yes) + b('refuse', no)); });
Object.entries(untouched).forEach(([, html], i) => { pages[`leave${i}`] = html; });

let server, context, base;
before(async () => {
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname.slice(1);
    if (path.startsWith('lib/')) {
      res.setHeader('content-type', path.endsWith('.css') ? 'text/css' : 'text/javascript');
      try { return res.end(readFileSync(join(MODULES, path.slice(4)))); } catch { res.statusCode = 404; return res.end(); }
    }
    res.setHeader('content-type', 'text/html');
    res.end((pages[path] || 'none').replace('PORT', server.address().port));
  });
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}/`;
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    viewport: { width: 390, height: 844 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
});
after(async () => { await context?.close(); server?.close(); });

async function visit(path, wait) {
  const tab = await context.newPage();
  await tab.goto(base + path);
  if (typeof wait === 'number') await tab.waitForTimeout(wait);
  else await tab.waitForFunction(wait || (() => window.log.length), null, { timeout: 8000 });
  return tab;
}
const log = (tab) => tab.evaluate(() => window.log);

describe('pages', { concurrency: 8 }, () => {

Object.keys(refusals).forEach((text, i) => test(`refuses: ${text}`, async () => {
  const tab = await visit(`text${i}`);
  assert.deepEqual(await log(tab), ['refuse']);
  await tab.close();
}));

test('leaves alone what is not a refusal', async (t) => {
  await Promise.all(Object.keys(untouched).map((name, i) => t.test(name, async () => {
    const tab = await visit(`leave${i}`, 4000);
    assert.deepEqual(await log(tab), []);
    await tab.close();
  })));
});

test('opens settings, keeps necessary, switches the rest off, saves', async () => {
  const tab = await visit('settings', () => window.log.length > 1);
  assert.deepEqual(await log(tab), ['open', 'save:true,false,false']);
  await tab.close();
});

test('refuses a banner that appears late', async () => {
  const tab = await visit('late');
  assert.deepEqual(await log(tab), ['refuse']);
  await tab.close();
});

test('refuses inside a closed shadow root', async () => {
  const tab = await visit('shadow');
  assert.deepEqual(await log(tab), ['Deny all']);
  await tab.close();
});

test('refuses inside a cross-origin iframe', async () => {
  const tab = await visit('frame');
  assert.deepEqual(await log(tab), ['refuse']);
  await tab.close();
});

test('gives up on a button that does nothing', async () => {
  const tab = await visit('stubborn', 5000);
  assert.deepEqual(await log(tab), ['refuse', 'refuse']);
  await tab.close();
});

test('does not loop on a page that reloads forever', async () => {
  const tab = await visit('reload', 6000);
  assert.equal(await tab.evaluate(() => sessionStorage.n), '6');
  await tab.close();
});

test('real library: tarteaucitron', async () => {
  const tab = await visit('tarteaucitron', () => /gtag=(true|false)/.test(document.cookie));
  assert.match(await tab.evaluate(() => document.cookie), /gtag=false/);
  await tab.close();
});

test('real library: vanilla-cookieconsent, through its settings', async () => {
  const tab = await visit('vanilla', () => CookieConsent.validConsent());
  assert.deepEqual(await tab.evaluate(() => CookieConsent.getUserPreferences().acceptedCategories), ['necessary']);
  await tab.close();
});

test('real library: klaro', async () => {
  const tab = await visit('klaro', () => document.cookie.includes('klaro'));
  assert.match(decodeURIComponent(await tab.evaluate(() => document.cookie)), /"ads":false/);
  await tab.close();
});

});

test('the popup switches a site off', async () => {
  const tab = await context.newPage();
  await tab.goto('chrome://extensions');
  const id = await tab.evaluate(async () => (await chrome.developerPrivate.getExtensionsInfo())[0].id);
  await tab.goto(`chrome-extension://${id}/popup.html`);
  await tab.evaluate(() => chrome.storage.local.set({ off: ['127.0.0.1'] }));
  const off = await visit('text0', 3000);
  assert.deepEqual(await log(off), []);
  await tab.evaluate(() => chrome.storage.local.clear());
  await off.close();
  await tab.close();
});

test('the userscript is up to date (npm run build)', () => {
  const read = (path) => readFileSync(join(__dirname, '..', path), 'utf8');
  assert.ok(read('userscript/cookiesoff.user.js').endsWith(read('extension/refuse.js')));
  assert.ok(read('userscript/cookiesoff.user.js').includes(`@version      ${JSON.parse(read('extension/manifest.json')).version}\n`));
});
