/* Shared behaviour for every public page: config injection, nav, helpers. */
(function(){
  var C = window.LEDGERLINE || {};

  /* ---- helpers exposed to page scripts ---------------------------------- */
  window.LL = {
    cfg: C,
    money: function(n){
      n = Number(n)||0;
      return '$' + n.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:0});
    },
    money2: function(n){
      n = Number(n)||0;
      return '$' + n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    },
    esc: function(s){
      return String(s==null?'':s).replace(/[&<>"']/g,function(c){
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
      });
    },
    toast: function(msg, ms){
      var t = document.getElementById('toast');
      if(!t){ t = document.createElement('div'); t.id='toast'; document.body.appendChild(t); }
      t.textContent = msg; t.classList.add('on');
      clearTimeout(t._t); t._t = setTimeout(function(){ t.classList.remove('on'); }, ms||2600);
    },
    download: function(name, text, mime){
      var b = new Blob([text], {type: mime||'application/json'});
      var u = URL.createObjectURL(b);
      var a = document.createElement('a'); a.href=u; a.download=name; a.click();
      setTimeout(function(){ URL.revokeObjectURL(u); }, 3000);
    }
  };

  /* ---- fill [data-cfg="key"] from config -------------------------------- */
  function fill(){
    document.querySelectorAll('[data-cfg]').forEach(function(el){
      var k = el.getAttribute('data-cfg');
      var v = C[k];
      if(v === undefined || v === null || v === '') {
        if(el.hasAttribute('data-hide-if-empty')) el.classList.add('hidden');
        return;
      }
      if(el.tagName === 'A'){
        if(k === 'email'){ el.href = 'mailto:' + v; el.textContent = el.textContent.trim() || v; }
        else if(k === 'phone'){ el.href = 'tel:' + String(v).replace(/[^\d+]/g,''); el.textContent = el.textContent.trim() || v; }
        else { el.href = v; }
      } else {
        el.textContent = v;
      }
    });
    document.querySelectorAll('[data-year]').forEach(function(el){
      el.textContent = new Date().getFullYear();
    });
    // booking links: Calendly if set, otherwise the contact page
    document.querySelectorAll('[data-book]').forEach(function(el){
      el.href = C.calendly || 'contact.html';
      if(C.calendly){ el.target = '_blank'; el.rel = 'noopener'; }
    });
  }

  /* ---- nav: mark current page, wire the mobile toggle ------------------- */
  function nav(){
    var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('nav.main a').forEach(function(a){
      var href = (a.getAttribute('href')||'').split('/').pop().toLowerCase();
      if(href === here) a.classList.add('on');
    });
    var t = document.querySelector('.navtoggle'), m = document.querySelector('nav.main');
    if(t && m){
      t.addEventListener('click', function(){
        var open = m.classList.toggle('open');
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){ fill(); nav(); });
  } else { fill(); nav(); }
})();
