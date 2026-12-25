/* ==========================================================================
   Vault — passcode-gated back office.

   The private pages are not hidden, they are encrypted. Every file under
   ops/vault/ is AES-256-GCM ciphertext committed to the repository. Without
   the passcode there is nothing to read in the page source, in the network
   tab, or in the Git history. The key is derived in the browser with PBKDF2
   and never leaves it; it is held in memory only, so closing the tab locks
   the vault again.

   This is real encryption, not a JavaScript "if password ===" check. The
   limits worth knowing: a weak passcode can be attacked offline by anyone
   who has the repo, and anyone you give the passcode to can save a decrypted
   copy. Use a long passphrase and treat it like a key, because it is one.
   ========================================================================== */
window.Vault = (function(){

  var ITER_DEFAULT = 310000;
  var key = null;          // CryptoKey, memory only
  var meta = null;         // {salt, iterations, version}

  function b64ToBytes(b64){
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for(var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToB64(bytes){
    var s = '', b = new Uint8Array(bytes);
    for(var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }

  function supported(){
    return !!(window.crypto && window.crypto.subtle && window.isSecureContext !== false);
  }

  async function loadMeta(base){
    if(meta) return meta;
    var r = await fetch(base + 'salt.json', { cache: 'no-store' });
    if(!r.ok) throw new Error('The vault is missing its salt file. Run the encryption tool.');
    meta = await r.json();
    return meta;
  }

  async function deriveKey(passcode, base){
    var m = await loadMeta(base);
    var material = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name:'PBKDF2', salt: b64ToBytes(m.salt), iterations: m.iterations || ITER_DEFAULT, hash:'SHA-256' },
      material,
      { name:'AES-GCM', length:256 },
      false,
      ['decrypt']
    );
  }

  async function decryptFile(path){
    if(!key) throw new Error('locked');
    var r = await fetch(path, { cache: 'no-store' });
    if(!r.ok) throw new Error('Could not load ' + path);
    var raw = b64ToBytes((await r.text()).trim());
    var iv = raw.slice(0, 12), ct = raw.slice(12);
    var plain = await crypto.subtle.decrypt({ name:'AES-GCM', iv: iv }, key, ct);
    return new TextDecoder().decode(plain);
  }

  return {
    supported: supported,
    isUnlocked: function(){ return !!key; },

    /* Tries the passcode by decrypting the manifest. A wrong passcode fails
       the GCM authentication tag, so there is no separate check to spoof. */
    unlock: async function(passcode, base){
      base = base || 'vault/';
      if(!supported()) throw new Error('insecure-context');
      var k = await deriveKey(passcode, base);
      key = k;
      try{
        var txt = await decryptFile(base + 'manifest.enc');
        return JSON.parse(txt);
      }catch(e){
        key = null;
        throw new Error('bad-passcode');
      }
    },

    open: function(base, id){ return decryptFile((base || 'vault/') + id + '.enc'); },

    lock: function(){ key = null; }
  };
})();
