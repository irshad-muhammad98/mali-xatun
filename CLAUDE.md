# ماڵی خاتوون: rules for Claude

Offline-first PWA in Sorani Kurdish (RTL) for a housewife's kitchen and home.
README.md describes it. The owner is not a programmer and speaks Sorani:
answer in short, simple Sorani.

- Plain HTML/CSS/ES modules, no build step and no runtime dependencies. Keep relative
  paths: it is served from a sub-folder on GitHub Pages.
- After any change run `npm run stamp`, then `npm test`, and `npm run e2e` for UI changes.
  Without the stamp, installed phones keep the old version.
- People's data lives only on their phone (IndexedDB `mali-xatun`). Never send it
  anywhere, and never rename stored keys or fields without converting what is already
  saved. Old backup files must keep working (`readBackup` in `js/logic.js`).
- User text goes through `h()` (text nodes), never `innerHTML`.
- All visible text is Sorani with Kurdish digits (`ku()`); number fields accept
  Kurdish, Persian and Latin digits (`parseNumber`).
