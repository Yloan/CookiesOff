# Publier sur le Chrome Web Store

C'est ce qui permet d'installer CookiesOff dans Brave, y compris sur Android. Il faut un compte Google avec la validation en deux étapes, et payer une fois les frais d'inscription de 5 $.

1. Fusionnez la pull request, pour que le lien de confidentialité fonctionne.
2. Ouvrez le [tableau de bord](https://chrome.google.com/webstore/devconsole) en activant « Version pour ordinateur » dans le menu du navigateur, puis inscrivez-vous. L'adresse e-mail choisie ne pourra plus être changée.
3. Touchez **Nouvel élément** et envoyez `cookiesoff.zip` (créé par `npm run build`).
4. Recopiez les textes ci-dessous et envoyez les images du dossier [`images`](images).
5. Envoyez pour examen. Google annonce quelques jours, parfois quelques semaines. Un nouveau compte et l'accès à tous les sites peuvent allonger ce délai.

## Fiche

**Catégorie** : confidentialité et sécurité, ou la plus proche. **Langues** : anglais (par défaut) et français.

**Description, français**

```text
CookiesOff refuse les cookies à votre place, sur tous les sites.

Quand une bannière apparaît, l'extension :
1. clique sur « Tout refuser » ;
2. sinon, choisit « Cookies nécessaires uniquement » ou « Continuer sans accepter » ;
3. sinon, ouvre les réglages, décoche ce qui est facultatif et enregistre.

Elle ne clique jamais sur « Accepter ». Si un site ne permet pas de refuser, la bannière reste affichée et vous décidez.

Un bouton permet de la couper sur un site précis.

Légère, gratuite et open source. Aucune donnée collectée.
Code : https://github.com/Yloan/CookiesOff

Certaines bannières peuvent passer au travers. Signalez le site sur GitHub pour qu'il soit pris en charge.
```

**Description, anglais**

```text
CookiesOff refuses cookies for you, on every site.

When a banner appears, the extension:
1. clicks "Reject all";
2. otherwise picks "Necessary cookies only" or "Continue without accepting";
3. otherwise opens the settings, switches off everything optional and saves.

It never clicks "Accept". If a site offers no way to refuse, the banner stays and you decide.

A button turns it off on a given site.

Lightweight, free and open source. No data collected.
Code: https://github.com/Yloan/CookiesOff

Some banners may slip through. Report the site on GitHub so it can be supported.
```

**Images** : icône [`icons/128.png`](../extension/icons/128.png), captures [`capture-1.png`](images/capture-1.png) et [`capture-2.png`](images/capture-2.png), petite image promotionnelle [`promo-440x280.png`](images/promo-440x280.png).

## Confidentialité

**Single purpose**

```text
Automatically refuse optional cookies on cookie consent banners.
```

**storage**

```text
Stores, on the device only, the list of sites where the user turned the extension off.
```

**activeTab**

```text
Reads the address of the current tab when the user opens the popup, to show the site name and turn the extension on or off for that site.
```

**Host permission (all sites)**

```text
Cookie consent banners appear on any website, often inside an iframe from another domain. The content script must run on every page to find the banner and click its refuse button. It processes the page locally and sends nothing.
```

**Remote code** : non, tout le code est dans le paquet.

**Data usage** : ne cochez aucun type de donnée, puis cochez les certifications.

**Privacy policy**

```text
https://github.com/Yloan/CookiesOff/blob/main/PRIVACY.md
```
