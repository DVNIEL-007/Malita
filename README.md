# Our Little Universe

A private, passcode-protected website.

Every photo, the song and all of the messages are stored **encrypted** in `vault/`
(AES-256-GCM, key derived from the passcode with PBKDF2-SHA256, 310,000 iterations).
They are decrypted in the visitor's browser only after the correct passcode is entered.
Without it, the files in this repository are unreadable.

Public files: `index.html`, `css/`, `js/app.js`, `js/vault.js` (the lock), icons and a photo-free link-preview card.

Editing and re-encrypting happens from the private source project (not in this repo):

```
node tools/build-vault.mjs <passcode> <path-to-this-repo>
```
