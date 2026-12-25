# Ledgerline Bookkeeping

The whole business in one repository: a client-facing website, a document
intake portal that asks clients the questions a receipt can't answer, and an
encrypted back office holding the operations console, the playbooks, and the
contract templates.

Static site. No build step, no framework, no server. Everything runs in the
browser and deploys straight to GitHub Pages.

---

## Do these three things first

```
1. Edit assets/js/config.js           (name, email, prices — one file)
2. Change the vault passphrase        (see "The back office" below)
3. Delete CNAME.example or set up your domain
```

The vault passphrase set at launch is a four-word phrase handed over privately.
Change it to something of your own with one command — see "Changing the
passphrase" below — and do it before you hand the repository to anyone.

---

## Publishing it

```bash
cd ledgerline-books
git init
git add .
git commit -m "Ledgerline site and back office"
git branch -M main
git remote add origin https://github.com/cartoticus/ledgerline-books.git
git push -u origin main
```

Then: **Settings → Pages → Source: GitHub Actions**. The included workflow
(`.github/workflows/pages.yml`) publishes the repository root on every push to
`main`, and refuses to publish if it finds unencrypted back-office files.

If you'd rather not use Actions, choose **Deploy from a branch → main → / (root)**
instead. Both work. The `.nojekyll` file stops Jekyll from mangling anything.

Your site lands at `https://cartoticus.github.io/ledgerline-books/`.

### Private repository, public site

A GitHub Pages site built from a private repo is **public**. The repo being
private protects the source, not the pages. That's fine here: the only sensitive
material is in `ops/vault/`, and it is encrypted. Still, treat the published
site as world-readable, because it is.

---

## Everything you'll actually edit

### `assets/js/config.js`

Name, email, phone, region, the three packages, add-on prices, the fee floor,
the delivery day, the legal disclaimer. Every page reads from it, so a change
here updates the whole site at once. This is the only file you need for
day-to-day changes.

### Page copy

Plain HTML in the repository root. No templating, no partials — the header and
footer are repeated in each file, so if you change the navigation, change it in
all of them. There are eight:

| File | What it is |
|---|---|
| `index.html` | Home |
| `services.html` | Scope, exclusions, add-ons, fit |
| `pricing.html` | Three packages and the estimator |
| `process.html` | Onboarding and the monthly rhythm |
| `about.html` | Who you are, what you don't do |
| `faq.html` | Fifteen answers |
| `contact.html` | Intake questionnaire |
| `portal.html` | Client document intake |

---

## The client portal

`portal.html` is where clients send receipts and invoices. What it does:

1. They drop in photos or PDFs.
2. They tag what kind of thing it is and enter the amount.
3. It asks **the questions that document can't answer** — who was at the meal,
   when the equipment went into service, whether a W-9 exists for that
   contractor, what period the subscription covers. Each question says why it
   matters. Answers can open follow-up questions.
4. Amount thresholds add their own questions: over $2,500 triggers the
   capitalization question, over $600 on professional fees triggers the
   1099 question.
5. When they're done, it packages the documents and every answer into one
   `.ledgerpack.json` file plus a plain-text summary, downloads both, and opens
   an email to you with the summary already in the body.

**Nothing is uploaded to the site.** Files are read and resized in the client's
browser and never leave it until they send them. There is no database here, no
storage written, nothing to breach. That's a selling point — say so out loud.

### Editing the questions

`assets/js/portal.js`, the `Q` object near the top. One array per category:

```js
{ q:     'Do you have a signed W-9 on file for this person?',
  why:   'Without it you cannot file a correct 1099.',
  impact:'high',            // high | medium | low — drives the badge colour
  type:  'yesno',           // yesno | choice | text
  then:  { 'No': [ /* follow-up questions, shown only on that answer */ ] } }
```

The questions are the most valuable thing on the site. Add one every time a
client answer surprises you.

### Routing uploads somewhere else

If you'd rather clients drop files straight into a folder, put a Dropbox File
Request or Google Drive upload link in `config.js` → `uploadLink`, and the
portal offers it alongside the questions.

---

## The back office

`ops/` is passcode-locked, and locked properly: the private pages are
**AES-256-GCM ciphertext** committed to the repository, not hidden pages behind
a JavaScript `if`. Without the passphrase there is nothing readable in the page
source, the network tab, or the Git history.

| | |
|---|---|
| Key derivation | PBKDF2-SHA256, 310,000 iterations, 16-byte salt |
| Cipher | AES-256-GCM, fresh 12-byte IV per file |
| Where the key lives | Browser memory only, for the life of the tab |
| What's published | `base64(iv ‖ ciphertext)` and a plaintext salt file |

A wrong passphrase doesn't fail a comparison — it fails GCM authentication, so
there's no check to bypass.

### What's in there

- **Operations console** — the full app: pipeline, proposals, contracts,
  client records, document intake, close board, time and margin, invoicing,
  growth gates
- **Acquisition playbook** — channels, discovery script, objection handling,
  the weekly rhythm
- **Pricing model** — the formula, the floor, effective-hourly thresholds,
  the repricing script
- **Practice plan** — capacity maths, twelve-month phases, the five growth gates
- **Message library** — outreach, nudges, price rises, collections, exits
- **Engagement letter** — the master template
- **Onboarding**, **Monthly close**, **Data handling policy**, **Access register**

### Changing the passphrase

```bash
node tools/encrypt.mjs "four unrelated words you will remember"
git add ops/vault && git commit -m "Rotate vault" && git push
```

Needs Node 18+. Nothing to install. No Node? Open `tools/lock.html` through a
local server — it does the same job in the browser.

Use a **passphrase**, not a password. Four unrelated words. Anyone who clones
the repository can attack it offline at their leisure, and that is the one real
weakness of this design.

### Editing a back-office document

The plaintext source lives in `private-src/`, which is **gitignored** — it stays
on your machine and never reaches GitHub.

```bash
# edit private-src/pricing-model.html in any editor
node tools/encrypt.mjs "your passphrase"
git add ops/vault && git commit -m "Update pricing model" && git push
```

To add a new one: write `private-src/whatever.html`, add an entry to
`private-src/manifest.json`, re-run the tool. The manifest is encrypted too, so
even the list of document titles is private.

**Keep `private-src/` backed up somewhere.** It is deliberately not in Git, so
if you lose the folder and the passphrase, the documents are gone.

### What not to put in the vault

No client credentials, no account numbers, no payroll detail. The vault protects
documents at rest against someone who gets hold of the repository. It is not an
access-control system, and anyone you give the passphrase to can save a
decrypted copy. Credentials belong in a password manager — the access register
inside the vault is for recording *where* they live, never what they are.

---

## Working on it locally

The back office needs a secure context, so `file://` won't work — browsers
disable the crypto API there.

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

`localhost` counts as secure, so the vault unlocks normally.

---

## The contact form

GitHub Pages is static, so a form needs somewhere to post. Paste an endpoint
from Formspree, Basin, or Web3Forms into `config.js` → `formEndpoint`.

Leave it blank and the form falls back to opening a pre-filled email instead,
which works fine and keeps everything off third-party servers. The estimator
result carries over into the form automatically.

---

## Layout

```
.
├── index.html  services.html  pricing.html  process.html
├── about.html  faq.html  contact.html  portal.html  404.html
├── assets/
│   ├── css/site.css          public site
│   ├── css/ops.css           back office
│   └── js/
│       ├── config.js         ← the file you edit
│       ├── site.js           config injection, nav
│       ├── estimator.js      pricing maths
│       ├── contact.js        intake form
│       ├── portal.js         document intake + question engine
│       └── vault.js          PBKDF2 + AES-GCM decryption
├── ops/
│   ├── index.html            lock screen and document shell
│   └── vault/                ciphertext only — safe to publish
├── private-src/              plaintext back office — GITIGNORED
├── tools/
│   ├── encrypt.mjs           Node encryption tool
│   └── lock.html             browser fallback
└── .github/workflows/pages.yml
```

---

## Honest limits

- **Client-side crypto has a ceiling.** It protects the vault against someone
  reading the repository. It does not protect against a weak passphrase, a
  compromised machine, or someone you handed the passphrase to.
- **Git history is permanent.** Rotating the passphrase does not retroactively
  protect ciphertext already pushed. Anyone who cloned the repo before the
  rotation keeps the old files, and the old passphrase still opens them.
- **Never commit `private-src/`.** The workflow checks for it and fails the
  deploy, but check `.gitignore` is intact before the first push anyway.
- **Nothing here is legal or tax advice.** The engagement letter is a working
  template. Have an attorney in your state read it once before you send it to a
  client.
