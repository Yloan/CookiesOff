// The optional "cookies or pay" userscript, running next to the extension.
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright');

const EXT = join(__dirname, '../extension');
const SCRIPT = readFileSync(join(__dirname, '../userscript/cookiesoff-murs.user.js'), 'utf8');

const article = `<header>Journal</header><main><article><h1>Titre</h1>${'<p>Un paragraphe de l’article déjà présent dans la page.</p>'.repeat(60)}</article></main>`;
const page = (body, head = '') => `<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width">${head}
<style>.back{position:fixed;inset:0;background:#000a;z-index:8}.wall{position:fixed;inset:25% 0 0;background:#fff;z-index:9;overflow:auto}</style>
<script>window.log=[]</script></head><body>${body}</body></html>`;
const lock = '<style>html,body{overflow:hidden}body{position:fixed;width:100%}</style>';
const btn = (text) => `<button onclick="log.push('${text.replace(/['’]/g, '')}')">${text}</button>`;

// Rebuilt from the wording of real walls, not copies of the sites.
const refuseAndSubscribe = `<a href="/abo">Refuser et s'abonner &gt;</a><p>Nous et nos 156 partenaires utilisons des cookies.</p>
  <a href="/login">Déjà abonné ? Je m'identifie</a>${btn('Tout accepter')}${btn('En savoir plus')}`;
const joinPlus = `<p>Continuez votre lecture gratuitement en autorisant les cookies publicitaires.</p><p>À partir de 0,83 €.</p>
  ${btn('J’accepte les cookies')}${btn('Je rejoins Journal+')}<a href="/login">Se connecter</a>`;
const wall = (inner) => `<div class=back></div><div id=w class=wall>${inner}</div>`;
const paid = (value) => `<script type="application/ld+json">{"@type":"NewsArticle","isAccessibleForFree":${value}}</script>`;

const pages = {
  lepoint: page(article + wall(refuseAndSubscribe), lock),
  frandroid: page(article + `<div id=w class=back><div role=dialog class=wall>${joinPlus}</div></div>`, lock),
  frame: page(article + '<div id=w><iframe class=wall src="http://localhost:PORT/framed"></iframe></div>', lock),
  framed: page(joinPlus),
  paid: page(article + wall(refuseAndSubscribe), lock + paid('false')),
  paidText: page(article + wall(refuseAndSubscribe), lock + paid('"False"')),
  tier: page(article + wall(refuseAndSubscribe), lock + '<meta property="article:content_tier" content="locked">'),
  free: page(article + wall(refuseAndSubscribe), lock + paid('true')),
  empty: page(wall(refuseAndSubscribe), lock),
  plain: page(article + `<div id=w class=wall><p>Nous utilisons des cookies.</p>${btn('Accepter')}</div>`),
  offer: page(article + `<div id=w class=wall><p>Abonnez-vous dès 1 €.</p>${btn('J’accepte l’offre')}</div>`),
  refusable: page(article + `<div id=w class=wall><p>Cookies, ou abonnement à 1 €.</p>${btn('Tout accepter')}<button onclick="log.push('refus');w.remove()">Continuer sans accepter</button></div>`),
};

let server, context;
before(async () => {
  server = createServer((req, res) => {
    res.setHeader('content-type', 'text/html');
    res.end((pages[req.url.slice(1)] || 'none').replace('PORT', server.address().port));
  });
  await new Promise((r) => server.listen(0, r));
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    viewport: { width: 390, height: 844 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  await context.addInitScript(`addEventListener('DOMContentLoaded', () => { ${SCRIPT}\n });`);
});
after(async () => { await context?.close(); server?.close(); });

async function state(path) {
  const tab = await context.newPage();
  await tab.goto(`http://127.0.0.1:${server.address().port}/${path}`);
  await tab.waitForTimeout(4000);
  const result = await tab.evaluate(() => {
    scrollTo(0, 300);
    const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    return { wall: !!document.querySelector('#w')?.getClientRects().length, scrolls: scrollY > 0, article: !!mid?.closest('article'), clicked: window.log };
  });
  await tab.close();
  return result;
}

const uncovered = { wall: false, scrolls: true, article: true, clicked: [] };
describe('walls', { concurrency: 6 }, () => {
  for (const path of ['lepoint', 'frandroid', 'frame', 'free']) {
    test(`uncovers the page and accepts nothing: ${path}`, async () => assert.deepEqual(await state(path), uncovered));
  }
  for (const path of ['paid', 'paidText', 'tier', 'empty']) {
    test(`leaves the page as it is: ${path}`, async () => {
      const s = await state(path);
      assert.deepEqual([s.wall, s.scrolls, s.clicked], [true, false, []]);
    });
  }
  for (const path of ['plain', 'offer']) {
    test(`is not a cookies-or-pay wall: ${path}`, async () => {
      const s = await state(path);
      assert.deepEqual([s.wall, s.clicked], [true, []]);
    });
  }
  test('lets CookiesOff refuse when it can', async () => assert.deepEqual((await state('refusable')).clicked, ['refus']));
});

test('the extension package does not contain the option', () => {
  const files = readdirSync(EXT, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(js|json|html)$/.test(f.name));
  assert.ok(files.length > 3);
  for (const f of files) assert.doesNotMatch(readFileSync(join(f.parentPath, f.name), 'utf8'), /cookiesoff:wall|isAccessibleForFree/);
});
