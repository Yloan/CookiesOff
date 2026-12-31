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

### Brave sur Android

La prise en charge des extensions par Brave Android est récente et expérimentale. Il faut la version 1.102 ou plus récente ; si le Play Store propose encore une version antérieure, elle se trouve dans les [versions officielles de Brave](https://github.com/brave/brave-browser/releases).

1. Ouvrez `brave://flags/#brave-android-extensions`, activez l'option et relancez Brave.
2. Ouvrez [Tampermonkey](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo) dans le Chrome Web Store, avec « Version pour ordinateur » cochée dans le menu, et ajoutez-la.
3. Ouvrez `brave://extensions`, puis les détails de Tampermonkey, et activez **Autoriser les scripts utilisateur**. Si cette option n'apparaît pas, activez le **Mode développeur**.
4. Ouvrez [cookiesoff.user.js](https://raw.githubusercontent.com/Yloan/CookiesOff/main/userscript/cookiesoff.user.js) et touchez **Installer**.

Cette méthode n'a pas encore été essayée sur un téléphone. Elle ne sera plus nécessaire quand CookiesOff sera sur le Chrome Web Store : voir [`store`](store/README.md).

Sur iPhone, Brave n'accepte pas les extensions.

## Option : murs « cookies ou payer »

Certains sites ne laissent le choix qu'entre accepter les cookies et s'abonner. Un second script, à installer en plus et seulement si vous le voulez, masque ce mur et réactive le défilement, sans rien accepter.

- **L'activer** : avec Tampermonkey ou Userscripts déjà en place, ouvrez [cookiesoff-murs.user.js](https://raw.githubusercontent.com/Yloan/CookiesOff/main/userscript/cookiesoff-murs.user.js) et touchez **Installer**.
- **Le couper** : désactivez-le dans la liste des scripts.

Il ne montre que ce qui est déjà dans la page. Si le site n'a pas envoyé l'article, ou déclare qu'il est réservé aux abonnés, il ne touche à rien. Le mur peut revenir à chaque page, puisque aucun choix n'est enregistré.

Le statut légal de ces murs, et du fait de les masquer, n'est pas tranché. Ce script n'est pas dans l'extension : le Chrome Web Store [interdit de contourner les paywalls](https://developer.chrome.com/docs/webstore/program-policies/malicious-and-prohibited).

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

Licence [MIT](LICENSE). [Confidentialité](PRIVACY.md).
