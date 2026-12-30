#!/bin/sh
# Builds dist/cookiesoff.zip (Brave, Chrome, Edge, Safari) and
# userscript/cookiesoff.user.js (the same script, for iPhone; committed so it has a URL).
set -e
cd "$(dirname "$0")/.."
version=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' extension/manifest.json)
rm -rf dist && mkdir dist
(cd extension && zip -qr ../dist/cookiesoff.zip .)
{
  cat <<EOF
// ==UserScript==
// @name         CookiesOff
// @namespace    https://github.com/Yloan/CookiesOff
// @version      $version
// @description  Refuse automatiquement les cookies sur tous les sites
// @license      MIT
// @match        *://*/*
// @run-at       document-end
// @inject-into  content
// @grant        none
// ==/UserScript==
EOF
  cat extension/refuse.js
} > userscript/cookiesoff.user.js
ls -l dist userscript
