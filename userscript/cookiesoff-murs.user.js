// ==UserScript==
// @name         CookiesOff : murs « cookies ou payer »
// @namespace    https://github.com/Yloan/CookiesOff
// @version      0.1.0
// @description  Option de CookiesOff : masque les murs « accepter les cookies ou payer », sans rien accepter
// @license      MIT
// @match        *://*/*
// @run-at       document-end
// @inject-into  content
// @grant        none
// ==/UserScript==

/* Kept apart from the extension on purpose: installing this script is what
 * turns the option on, and it never ships in the store package.
 *
 * It hides a "accept cookies or pay" wall and gives scrolling back. It accepts
 * nothing, fetches nothing, and only uncovers what the page already shows
 * behind the wall. A page that declares itself reserved for subscribers is
 * left untouched.
 */
(() => {
  'use strict';

  const WATCH_MS = 30000;
  const DELAY_MS = 1500; // CookiesOff refuses first whenever it can
  const MESSAGE = 'cookiesoff:wall';

  const COOKIES = /cookie|traceur|consent|einwilligung/i;
  const ACCEPT = /accept|autoris|agree|allow|consen|akzept|zustimm|aceptar|acepto|accett/i;
  const PAY = /abonn|subscri|suscri|abbona|€|\$\s?\d|£|\bpayer\b|payant|sans publicité|ad-?free|werbefrei/i;
  const BUTTONS = 'button,a,[role=button],input[type=button],input[type=submit]';

  const parent = (el) => el.parentElement || el.getRootNode().host || null;
  const hide = (el) => el.style.setProperty('display', 'none', 'important');
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden';
  };

  // Publishers declare subscriber content with schema.org or a meta tag.
  function subscribersOnly() {
    const tier = document.querySelector('meta[property="article:content_tier"]')?.content;
    if (/locked|metered/i.test(tier || '')) return true;
    if (document.querySelector('[itemprop=isAccessibleForFree]:is([content=false i],[content="0"])')) return true;
    return [...document.querySelectorAll('script[type="application/ld+json"]')]
      .some((s) => /"isAccessibleForFree"\s*:\s*"?(false|0|no)\b|"isAccessibleForFree"\s*:\s*"[^"]*\/False"/i.test(s.textContent));
  }

  function roots() {
    const list = [document];
    for (let i = 0; i < list.length; i++) {
      for (const el of list[i].querySelectorAll('*')) if (el.shadowRoot) list.push(el.shadowRoot);
    }
    return list;
  }

  const isWall = (text) => text.length < 20000 && COOKIES.test(text) && PAY.test(text);

  function findWall() {
    for (const root of roots()) {
      for (const button of root.querySelectorAll(BUTTONS)) {
        const label = button.value || button.textContent;
        if (label.length > 80 || !ACCEPT.test(label) || PAY.test(label) || !visible(button)) continue;
        if (window !== top) {
          if (isWall(document.body.textContent)) return document.body;
          continue;
        }
        let wall = null;
        for (let n = button; n && n !== document.body && n !== document.documentElement; n = parent(n)) {
          if (n.querySelector('article,[itemprop=articleBody]')) break;
          const floats = /fixed|sticky/.test(getComputedStyle(n).position) || n.localName === 'dialog' ||
            n.getAttribute('role') === 'dialog' || n.getAttribute('aria-modal') === 'true';
          // Once found, keep climbing through the wrappers that hold only the wall.
          if (wall ? n.textContent.length < wall.textContent.length + 200 : floats && isWall(n.textContent)) wall = n;
        }
        if (wall) return wall;
      }
    }
    return null;
  }

  function uncover(wall) {
    if (subscribersOnly()) return stop();
    const before = wall.style.cssText;
    hide(wall);
    // Nothing behind the wall: the site withheld the page, so leave it as is.
    if (document.body.innerText.trim().length < 400) {
      wall.style.cssText = before;
      return stop();
    }
    // Empty sheets laid over the page to dim it.
    for (let i = 0; i < 5; i++) {
      const sheet = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      if (!sheet || sheet === document.body || sheet === document.documentElement) break;
      const r = sheet.getBoundingClientRect();
      if (getComputedStyle(sheet).position !== 'fixed' || r.width < innerWidth * 0.9 || r.height < innerHeight * 0.9 ||
          sheet.textContent.trim() || sheet.querySelector('img,video,canvas,iframe,input')) break;
      hide(sheet);
    }
    for (const el of [document.documentElement, document.body]) {
      const s = getComputedStyle(el);
      if (/hidden|clip/.test(s.overflowY)) el.style.setProperty('overflow', 'visible', 'important');
      if (s.position === 'fixed') el.style.setProperty('position', 'static', 'important');
      if (s.touchAction === 'none') el.style.setProperty('touch-action', 'auto', 'important');
    }
  }

  let observer, poll, timer, seen;
  const deadline = Date.now() + WATCH_MS;
  function stop() {
    observer?.disconnect();
    clearInterval(poll);
    clearTimeout(timer);
    observer = null;
  }
  function tick() {
    timer = 0;
    if (!observer) return;
    if (Date.now() > deadline) return stop();
    const wall = findWall();
    if (!wall) return;
    seen ||= Date.now();
    if (Date.now() - seen < DELAY_MS) return;
    if (window === top) uncover(wall);
    else { window.parent.postMessage(MESSAGE, '*'); stop(); }
  }

  // A wall inside an iframe asks its parent page to hide that same iframe.
  if (window === top) {
    window.addEventListener('message', (e) => {
      if (e.data !== MESSAGE || !observer) return;
      const frame = roots().flatMap((r) => [...r.querySelectorAll('iframe')]).find((f) => f.contentWindow === e.source);
      if (!frame) return;
      let wall = frame;
      while (parent(wall) && parent(wall) !== document.body && parent(wall).textContent.trim().length < 50 &&
        !parent(wall).querySelector('article,main')) wall = parent(wall);
      uncover(wall);
    });
  }

  observer = new MutationObserver(() => { timer ||= setTimeout(tick, 250); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  poll = setInterval(tick, 800);
  tick();
})();
