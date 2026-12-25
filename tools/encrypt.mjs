#!/usr/bin/env node
/**
 * Encrypts everything in private-src/ into ops/vault/.
 *
 *   node tools/encrypt.mjs "your pass phrase here"
 *   node tools/encrypt.mjs                      (prompts for it)
 *   node tools/encrypt.mjs "pass" --new-salt    (rotate the salt too)
 *
 * Output format, matching assets/js/vault.js:
 *   ops/vault/salt.json   { version, salt, iterations }        plaintext, leaks nothing
 *   ops/vault/<id>.enc    base64( iv[12] || AES-256-GCM ciphertext )
 *
 * Requires Node 18 or newer. Nothing to install.
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT  = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC   = join(ROOT, 'private-src');
const VAULT = join(ROOT, 'ops', 'vault');
const ITERATIONS = 310000;

const args = process.argv.slice(2);
const newSalt = args.includes('--new-salt');
let passphrase = args.filter(a => !a.startsWith('--'))[0];

if (!passphrase) {
  const rl = createInterface({ input: stdin, output: stdout });
  passphrase = await rl.question('Passphrase: ');
  rl.close();
}
if (!passphrase || passphrase.length < 8) {
  console.error('\nThat passphrase is too short. Use four unrelated words at minimum —\nanyone with the repository can attack it offline.');
  process.exit(1);
}
if (passphrase.length < 16) {
  console.warn('\n  ! Short passphrase. Four words beats one clever password.\n');
}

await mkdir(VAULT, { recursive: true });

/* ---- salt ---------------------------------------------------------- */
const saltPath = join(VAULT, 'salt.json');
let meta;
if (existsSync(saltPath) && !newSalt) {
  meta = JSON.parse(await readFile(saltPath, 'utf8'));
  console.log('Reusing the existing salt. Pass --new-salt to rotate it.');
} else {
  meta = {
    version: 1,
    salt: Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64'),
    iterations: ITERATIONS
  };
  await writeFile(saltPath, JSON.stringify(meta, null, 2));
  console.log('Wrote a new salt.');
}

/* ---- key ------------------------------------------------------------ */
const material = await crypto.subtle.importKey(
  'raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']
);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt: Buffer.from(meta.salt, 'base64'), iterations: meta.iterations, hash: 'SHA-256' },
  material,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt']
);

async function seal(text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(text)
  );
  return Buffer.concat([Buffer.from(iv), Buffer.from(ct)]).toString('base64');
}

/* ---- manifest ------------------------------------------------------- */
const manifestPath = join(SRC, 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('No private-src/manifest.json. Nothing to encrypt.');
  process.exit(1);
}
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

/* warn about anything in private-src that the manifest forgets */
const present = (await readdir(SRC)).filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, ''));
const listed = manifest.items.map(i => i.id);
const orphans = present.filter(p => !listed.includes(p));
if (orphans.length) {
  console.warn('  ! Not in the manifest, so not reachable in the vault: ' + orphans.join(', '));
}

await writeFile(join(VAULT, 'manifest.enc'), await seal(JSON.stringify(manifest)));
console.log('  manifest.enc');

/* ---- documents ------------------------------------------------------ */
let bytes = 0;
for (const item of manifest.items) {
  const src = join(SRC, item.id + '.html');
  if (!existsSync(src)) {
    console.error('  MISSING  private-src/' + item.id + '.html');
    continue;
  }
  const html = await readFile(src, 'utf8');
  const out = await seal(html);
  await writeFile(join(VAULT, item.id + '.enc'), out);
  bytes += out.length;
  console.log('  ' + (item.id + '.enc').padEnd(26) + (out.length / 1024).toFixed(1) + ' KB');
}

console.log(`\nSealed ${manifest.items.length} documents, ${(bytes / 1024).toFixed(0)} KB of ciphertext.`);
console.log('Commit ops/vault/ and push. private-src/ stays out of Git — check .gitignore.');
