# CookiesOff

Une extension de navigateur gratuite et open source qui refuse les cookies à votre place, sur tous les sites. Un seul script d'environ 16 Ko, aucune dépendance, aucune donnée collectée.

## Ce qu'elle fait

Sur chaque bannière, dans cet ordre :

1. elle clique sur « Tout refuser » ;
2. sinon, sur « Continuer sans accepter » ou « Cookies nécessaires uniquement » ;
3. sinon, elle ouvre les réglages, décoche tout ce qui est facultatif et enregistre.

Elle ne clique jamais sur « Accepter ». Si un site n'offre aucun moyen de refuser (« accepter ou s'abonner », simple bouton « OK »), la bannière reste affichée et vous décidez.

Le bouton de l'extension permet de la couper sur un site précis.

## Installer

Téléchargez le code (bouton **Code**, puis **Download ZIP**) et décompressez-le. Le dossier à charger est `extension`.

### Brave sur ordinateur

1. Ouvrez `brave://extensions` et activez le **Mode développeur**.
2. Cliquez sur **Charger l'extension non empaquetée** et choisissez le dossier `extension`.

La même méthode marche dans Chrome, Edge, Opera et Vivaldi.

### Safari sur Mac

1. Safari > Réglages > Avancés : cochez **Afficher les fonctionnalités pour les développeurs web**.
2. Onglet **Développeur** : cliquez sur **Ajouter une extension temporaire…** et choisissez le dossier `extension`.
3. Onglet **Extensions** : activez CookiesOff et autorisez-la sur tous les sites.

Safari retire une extension temporaire quand on le quitte, ou après 24 heures. Une installation durable passe par l'App Store, donc par un compte Apple Developer payant ([documentation d'Apple](https://developer.apple.com/documentation/safariservices/packaging-and-distributing-safari-web-extensions-with-app-store-connect)).

### Safari sur iPhone et iPad

Le même script s'installe avec l'app open source [Userscripts](https://apps.apple.com/app/id1463298887) :

1. Installez Userscripts, puis activez-la dans Réglages > Safari > Extensions, avec l'accès à tous les sites.
2. Ouvrez [cookiesoff.user.js](https://raw.githubusercontent.com/Yloan/CookiesOff/main/userscript/cookiesoff.user.js) dans Safari.
3. Ouvrez Userscripts depuis le menu de la barre d'adresse et touchez l'invite d'installation.

Le bouton pour couper un site n'existe pas dans cette version.

### Brave sur téléphone

- **iPhone** : Brave n'y accepte pas les extensions.
- **Android** : la prise en charge débute (Brave 1.102, option `brave://flags/#brave-android-extensions`) et passe par le Chrome Web Store, où CookiesOff n'est pas encore publiée.

## Limites connues

- Les bannières sont reconnues par les boutons des principales plateformes et par les mots des boutons dans une quinzaine de langues. Certaines passeront au travers : ouvrez une issue avec l'adresse du site.
- Safari ne laisse pas une extension lire les composants web fermés (« closed shadow root ») : une bannière construite ainsi y reste affichée.

## Développer

```sh
npm install
npm test        # charge l'extension dans Chromium
npm run build   # dist/cookiesoff.zip et userscript/cookiesoff.user.js
```

Si Chromium manque : `npx playwright install chromium`.

Licence [MIT](LICENSE).
