// ==UserScript==
// @name         CookiesOff
// @namespace    https://github.com/Yloan/CookiesOff
// @version      0.1.0
// @description  Refuse automatiquement les cookies sur tous les sites
// @license      MIT
// @match        *://*/*
// @run-at       document-end
// @inject-into  content
// @grant        none
// ==/UserScript==
/* CookiesOff: refuses cookie banners. MIT licence.
 *
 * Order of preference, on every banner:
 *   1. the "refuse all" button;
 *   2. the "necessary only" / "continue without accepting" button;
 *   3. open the settings, switch every optional toggle off, save.
 * An "accept" button is never clicked. When none of the above exists, the
 * banner is left alone for the visitor to decide.
 */
(() => {
  'use strict';

  const WATCH_MS = 30000; // how long a page is watched for a late banner
  const SETTINGS_DELAY_MS = 1200; // give a refuse button time to appear first
  const MAX_CLICKS = 6; // per site and per minute, so a wall cannot loop us

  // Refuse buttons of common consent platforms, whatever the page language.
  const KNOWN = [
    '#onetrust-reject-all-handler', '.ot-pc-refuse-all-handler',
    '#CybotCookiebotDialogBodyButtonDecline',
    '#didomi-notice-disagree-button', '.didomi-continue-without-agreeing',
    '#axeptio_btn_dismiss', '#tarteaucitronAllDenied2',
    '[data-testid=uc-deny-all-button]', '.cky-btn-reject', '.cmplz-deny',
    '#cookiescript_reject', '.osano-cm-denyAll', '.iubenda-cs-reject-btn',
    '.fc-cta-do-not-consent', '#truste-consent-required',
    '.moove-gdpr-infobar-reject-btn', '#shopify-pc__banner__btn-decline',
    '.sp_choice_type_13', '.ch2-deny-all-btn', '#hs-eu-decline-button',
    '#cn-refuse-cookie', '#ppms_cm_reject-all',
  ].join();

  const norm = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const words = (s) => norm(s).match(/[\p{L}\p{N}]+/gu) || [];
  const set = (s) => new Set(words(s));

  // A button is understood only when every one of its words is known. This is
  // what keeps "refuse and subscribe" or "decline invitation" out.
  // en, fr, de, es, it, pt, nl, sv, da, no, fi, pl, cs, ro
  const REFUSE = set(`reject decline refuse deny disagree disallow refuser refuse rejeter decliner
    ablehnen verweigern rechazar rechazo denegar rifiuta rifiutare rifiuto rejeitar recusar weigeren weiger afwijzen
    avvisa neka afvis avvis hylkaa kiella odrzuc odmow odmitnout odmitam zamitnout respinge refuza`);
  const ACCEPT = set(`accept accepting agree agreeing allow consent consenting ok okay accepter acceptez autoriser
    akzeptieren zustimmen zustimmung erlauben zulassen einverstanden aceptar acepto permitir accetta accettare accetto
    consenti aceitar aceito accepteren accepteer toestaan akkoord acceptera godkann tillat accepter tillad godkend
    godta aksepter hyvaksy salli akceptuj akceptuje zezwol zgadzam prijmout souhlasim povolit accepta accept`);
  const NOT = set(`no not don dont non ne pas nicht nein kein keine nao niet nee geen inte nej ikke nei ei nie ne`);
  const WITHOUT = set(`without sans ohne sin senza sem zonder utan uden uten ilman bez fara`);
  const ONLY = set(`only just uniquement seulement que nur ausschliesslich ausschließlich solo solamente solamente soltanto
    apenas somente alleen enkel endast bara kun bare vain tylko pouze jen numai doar`);
  const NEEDED = set(`necessary essential required needed necessaire necessaires essentiel essentiels essentielles
    requis obligatoires notwendige notwendigen notwendig erforderliche erforderlichen essenzielle essenziellen essentielle
    necesarias necesaria necesarios esenciales tecnicas necessari essenziali tecnici necessarios essenciais
    noodzakelijke noodzakelijk functionele essentiele nodvandiga nodvendige valttamattomat valttamattomia niezbedne
    konieczne nezbytne nutne necesare esentiale`);
  const OPTIONAL = set(`optional additional unnecessary nonessential facultatifs optionnels optionale optionalen opcionales
    facoltativi opzionali opcionais optionele valfria valgfrie valgfrie valinnaiset opcjonalne volitelne optionale`);
  const ALL = set(`all everything tout tous toutes alle alles todo todas todos tutti tutto tudo alla allt kaikki
    wszystkie wszystko vse vsechny toate`);
  const SETTINGS = set(`settings preferences options customize customise manage choices more parametrer parametres
    personnaliser gerer configurer choix einstellungen anpassen verwalten konfigurieren configurar configuracion
    ajustes preferencias gestionar personalizar personalizza impostazioni preferenze gestisci definicoes opcoes gerir
    instellingen aanpassen voorkeuren beheren installningar anpassa hantera indstillinger tilpas innstillinger tilpass
    asetukset muokkaa ustawienia dostosuj zarzadzaj nastaveni upravit prizpusobit setari personalizeaza`);
  const SAVE = set(`save confirm submit apply enregistrer sauvegarder valider confirmer speichern bestatigen guardar
    confirmar salva conferma salvar opslaan bevestigen spara bekrafta gem bekraeft bekræft lagre bekreft tallenna
    vahvista zapisz potwierdz ulozit potvrdit salveaza confirma`);
  const CHOSEN = set(`selection selected choice choices current choix auswahl ausgewahlte seleccion seleccionadas
    selezione selezionati selecao selecionados selectie geselecteerde urval valda valg valgte valinnat wybor wybrane
    vyber vybrane selectia`);
  const FILLER = set(`cookie cookies i we you my your the these this to of for and with use using continue proceed close
    strictly technically but except sauf hors ausser
    thanks thank please do s l d n j je les le la des de du et mes vos ces continuer poursuivre fermer merci strictement
    techniquement und die der den das ich mir technisch technische unbedingt weiter fortfahren
    schliessen schließen danke meine el los las y mis con continuar cerrar gracias estrictamente il i gli e ed miei
    continua chiudi grazie strettamente os as o a e meus continuar fechar obrigado estritamente de het en mijn
    doorgaan sluiten strikt bedankt och mina fortsatt fortsatter og mine fortsaet fortsæt absolut noedvendige och
    ja jatka moje i kontynuuj soubory si`);
  // Fine to name when refusing, never when accepting.
  const TRACKING = set(`other tracking trackers technologies party third marketing analytics analytical statistics
    advertising ads tiers traceurs traceur publicite publicitaires statistiques werbung statistik tracker`);
  const has = (list, dict) => list.some((w) => dict.has(w));

  // 'refuse-all' | 'refuse' | 'settings' | 'save' | 'accept' | null
  function meaning(text) {
    if (!text || text.length > 80) return null;
    if (/^(すべて|全て)?(の)?(cookie|クッキー)?(を)?拒否(する)?$|^(全部|全部都)?拒[绝絕](所有|全部)?(cookie)?$|^모두\s?거부$/i.test(text.trim())) {
      return 'refuse-all';
    }
    let list = words(text);
    if (!list.length || list.length > 10) return null;

    // "non essential", "nicht notwendige"… is one idea: optional.
    const joined = [];
    for (const w of list) {
      if (NEEDED.has(w) && NOT.has(joined.at(-1))) joined[joined.length - 1] = 'optional';
      else joined.push(w);
    }
    list = joined;

    const only = (...dicts) => list.every((w) => FILLER.has(w) || dicts.some((d) => d.has(w)));
    const refuse = has(list, REFUSE);
    const accept = has(list, ACCEPT);
    const not = has(list, NOT);
    const needed = has(list, NEEDED);

    if (refuse && !not && !accept && !needed && only(REFUSE, ALL, OPTIONAL, TRACKING)) {
      return has(list, ALL) || has(list, OPTIONAL) ? 'refuse-all' : 'refuse';
    }
    if (has(list, WITHOUT) && !refuse && !not && only(WITHOUT, ACCEPT, TRACKING)) return 'refuse';
    if (not && !refuse && !has(list, ALL) && !has(list, OPTIONAL) && !has(list, ONLY) && only(NOT, ACCEPT, TRACKING)) return 'refuse';
    if (needed && !has(list, OPTIONAL) && (accept || refuse || has(list, ONLY)) &&
        only(NEEDED, ONLY, ACCEPT, REFUSE, NOT, ...(has(list, ONLY) ? [] : [ALL]))) return 'refuse';
    if (!has(list, ALL) && !not && (has(list, SAVE) || (accept && has(list, CHOSEN))) &&
        only(SAVE, CHOSEN, SETTINGS, ACCEPT)) return 'save';
    if (accept && !not) return 'accept';
    if (has(list, SETTINGS) && only(SETTINGS)) return 'settings';
    return null;
  }

  const ABOUT = /cookie|consent|traceur|gdpr|rgpd|dsgvo|datenschutz|privacidad|privacy|vie privee|donnees personnelles|personal data|クッキー|隐私|隱私/;
  const HINT = /cookie|consent|gdpr|rgpd|dsgvo|(^|[-_ ])cmp|privacy[-_]?(cent|manag|banner|notice|pref|mgmt|pop|modal)|onetrust|didomi|usercentrics|sp_message/;
  const CONSENT_PAGE = /^(consent|cmp|privacy-mgmt)\./.test(location.hostname);

  const parent = (el) => el.parentElement || el.getRootNode().host || null;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.pointerEvents !== 'none' &&
      (!el.checkVisibility || el.checkVisibility({ opacityProperty: true }));
  };

  // The outermost consent banner around an element, or null.
  function bannerOf(el) {
    let found = null;
    for (let n = el; n; n = parent(n)) {
      if (n === document.body || n === document.documentElement) {
        const framed = window !== top && document.body.textContent.length < 20000;
        if (!found && (CONSENT_PAGE || framed) && ABOUT.test(norm(document.body.textContent))) found = document.body;
        break;
      }
      const text = n.textContent;
      const hinted = HINT.test(norm(`${n.localName} ${n.id} ${n.getAttribute('class') || ''} ${n.getAttribute('aria-label') || ''}`));
      const dialog = n.localName === 'dialog' || /^(alert)?dialog$/.test(n.getAttribute('role')) ||
        n.getAttribute('aria-modal') === 'true';
      if (text.length > (hinted || dialog ? 20000 : 3000)) continue;
      if (!hinted && !dialog && !/fixed|sticky/.test(getComputedStyle(n).position)) continue;
      if (ABOUT.test(norm(text)) || (hinted && n !== el)) found = n;
    }
    return found;
  }

  // Document plus every reachable shadow root.
  function roots() {
    const list = [document];
    for (let i = 0; i < list.length; i++) {
      for (const el of list[i].querySelectorAll('*')) {
        let r = el.shadowRoot;
        if (!r && el.localName.includes('-')) {
          try { r = el.openOrClosedShadowRoot || globalThis.chrome?.dom?.openOrClosedShadowRoot(el); } catch { /* not supported */ }
        }
        if (r) list.push(r);
      }
    }
    return list;
  }

  const BUTTONS = 'button,a,input[type=button],input[type=submit],[role=button],[onclick],[class*=btn],[class*=button]';
  const label = (el) => (el.value && el.localName === 'input' ? el.value : el.textContent).trim() ||
    el.getAttribute('aria-label') || el.title || '';

  // A link that would leave the page is not a choice button.
  function leaves(el) {
    const a = el.closest('a[href]');
    if (!a || /^(#|javascript:|$)/i.test(a.getAttribute('href').trim())) return false;
    return a.origin !== location.origin || a.pathname !== location.pathname;
  }

  const TOGGLES = 'input[type=checkbox],[role=switch],[role=checkbox]';
  const isOn = (t) => (t.localName === 'input' ? t.checked : t.getAttribute('aria-checked') === 'true');
  function isLocked(t) {
    if (t.disabled || t.getAttribute('aria-disabled') === 'true') return true;
    const own = t.labels?.[0]?.textContent || t.getAttribute('aria-label') || '';
    const list = words(own.trim() ? own : (t.parentElement?.textContent || '').slice(0, 80));
    return has(list, NEEDED) && list.every((w) => NEEDED.has(w) || FILLER.has(w));
  }

  function allIn(list, selector) {
    return list.flatMap((r) => [...r.querySelectorAll(selector)]);
  }

  const clicks = new WeakMap();
  const count = (el) => clicks.get(el) || 0;
  let settingsSeen = 0;
  let lastClick = 0;
  let settingsOpened = false;

  function budget() {
    try {
      const now = Date.now();
      const past = JSON.parse(sessionStorage.getItem('cookiesoff') || '[]').filter((t) => now - t < 60000);
      if (past.length >= MAX_CLICKS) return false;
      sessionStorage.setItem('cookiesoff', JSON.stringify([...past, now]));
    } catch { /* storage blocked: the per-button limit still applies */ }
    return true;
  }

  function press(el) {
    if (!budget()) return stop();
    clicks.set(el, count(el) + 1);
    lastClick = Date.now();
    el.click();
  }

  function scan() {
    // Let the page react to the previous click before judging it again.
    if (Date.now() - lastClick < 700) return;
    const all = roots();

    const known = allIn(all, KNOWN).find((el) => count(el) < 2 && visible(el));
    if (known) return press(known);

    const found = { 'refuse-all': [], refuse: [], save: [], settings: [], accept: [] };
    for (const el of allIn(all, BUTTONS)) {
      const m = meaning(label(el));
      if (!m || count(el) > 1 || el.querySelector('button,a,input,[role=button]') || leaves(el) || !visible(el)) continue;
      const banner = bannerOf(el);
      if (banner) found[m].push({ el, banner });
    }

    const refuse = found['refuse-all'][0] || found.refuse[0];
    if (refuse) return press(refuse.el);

    for (const { el, banner } of found.save) {
      const inside = (t) => { while (t && t !== banner) t = parent(t); return !!t; };
      const toggles = allIn(all, TOGGLES).filter(inside);
      // Radio groups are not understood, so their state cannot be trusted.
      if (!toggles.length || allIn(all, 'input[type=radio],[role=radio]').some(inside)) continue;
      const on = toggles.filter((t) => isOn(t) && !isLocked(t));
      for (const t of on) if (count(t) < 2) { clicks.set(t, count(t) + 1); t.click(); }
      // Saving with a toggle still on would be accepting: never do it.
      if (toggles.every((t) => !isOn(t) || isLocked(t))) return press(el);
    }

    // A lone "cookie settings" button is a site footer, not a banner: a real
    // banner also has an accept button.
    const settings = !settingsOpened && found.settings.find((s) => found.accept.some((a) => a.banner === s.banner));
    if (settings) {
      settingsSeen ||= Date.now();
      if (Date.now() - settingsSeen > SETTINGS_DELAY_MS) {
        settingsOpened = true;
        press(settings.el);
      }
      return;
    }
    if (lastClick && Date.now() - lastClick > 4000) stop(); // done
  }

  let observer, poll, timer, deadline;
  function stop() {
    observer?.disconnect();
    clearInterval(poll);
    clearTimeout(timer);
    observer = null;
  }
  function tick() {
    timer = 0;
    if (!observer) return;
    // A tab opened in the background gets its full watch once it is shown.
    if (document.hidden) deadline = Date.now() + WATCH_MS;
    else if (Date.now() > deadline) stop();
    else scan();
  }
  function start() {
    deadline = Date.now() + WATCH_MS;
    observer = new MutationObserver(() => { timer ||= setTimeout(tick, 200); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    poll = setInterval(tick, 800); // attribute changes and shadow roots
    tick();
    // The visitor is using the banner themselves: hands off.
    document.addEventListener('click', (e) => {
      const el = e.composedPath()[0];
      if (e.isTrusted && el instanceof Element && bannerOf(el)) stop();
    }, true);
  }

  function siteHost() {
    if (window === top) return location.hostname;
    try {
      return new URL(location.ancestorOrigins ? [...location.ancestorOrigins].at(-1) : document.referrer).hostname;
    } catch { return location.hostname; }
  }

  const store = (globalThis.browser ?? globalThis.chrome)?.storage?.local;
  if (!store) start();
  else store.get('off').then(({ off = [] }) => { if (!off.includes(siteHost())) start(); }, start);
})();
