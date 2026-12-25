/* Intake form. Posts to the endpoint in config.js if one is set; otherwise
   opens a pre-filled email, which works on a static site with no backend. */
(function(){
  var C = window.LEDGERLINE;
  var form = document.getElementById('intake');
  if(!form) return;
  var note = document.getElementById('formNote');

  /* carry an estimate over from the pricing page, if they ran one */
  var carried = null;
  try{
    var raw = sessionStorage.getItem('ll_estimate');
    if(raw) carried = JSON.parse(raw);
  }catch(e){}
  if(carried){
    form.querySelector('[name=txn]').value   = carried.txn || '';
    form.querySelector('[name=accts]').value = carried.accts || '';
    note.innerHTML = 'Carried over from your estimate: <b>' + LL.esc(carried.plan) +
      '</b>, about ' + LL.money(carried.monthly) + ' a month' +
      (carried.once ? ' plus ' + LL.money(carried.once) + ' catch-up' : '') + '.';
  } else {
    note.textContent = C.formEndpoint
      ? 'Sent securely. Nothing is stored on this website.'
      : 'This opens your email app with everything filled in, so nothing is stored on this website.';
  }

  function collect(){
    var d = {};
    new FormData(form).forEach(function(v, k){
      if(d[k]) d[k] = d[k] + ', ' + v; else d[k] = v;
    });
    if(carried){
      d.estimate = carried.plan + ' \u2014 ' + LL.money(carried.monthly) + '/mo' +
                   (carried.once ? ' + ' + LL.money(carried.once) + ' catch-up' : '');
    }
    return d;
  }

  function missing(){
    var out = [];
    form.querySelectorAll('[required]').forEach(function(el){
      if(!String(el.value).trim()) out.push(el);
    });
    return out;
  }

  function asText(d){
    var order = ['name','business','email','phone','industry','entity','software','txn','accts','behind','payroll','salestax','need','why','notes','estimate'];
    var label = {
      name:'Name', business:'Business', email:'Email', phone:'Phone', industry:'What they do',
      entity:'Entity', software:'Software', txn:'Transactions/mo', accts:'Accounts',
      behind:'Months behind', payroll:'Payroll', salestax:'Sales tax', need:'Needs',
      why:'Why now', notes:'Notes', estimate:'Estimator result'
    };
    return order.filter(function(k){ return d[k]; })
      .map(function(k){ return label[k] + ': ' + d[k]; }).join('\n');
  }

  function openEmail(){
    var d = collect();
    var subject = 'Bookkeeping quote request \u2014 ' + (d.business || d.name || 'new enquiry');
    var body = asText(d) + '\n\n\u2014 sent from ' + location.origin + location.pathname;
    location.href = 'mailto:' + encodeURIComponent(C.email) +
      '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  document.getElementById('emailBtn').addEventListener('click', function(){
    var miss = missing();
    if(miss.length){ miss[0].focus(); LL.toast('Fill in the starred fields first.'); return; }
    openEmail();
  });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var miss = missing();
    if(miss.length){
      miss[0].focus();
      LL.toast('A few starred fields are still empty.');
      return;
    }
    if(!C.formEndpoint){ openEmail(); return; }

    var btn = document.getElementById('sendBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span> Sending';

    fetch(C.formEndpoint, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(collect())
    }).then(function(r){
      if(!r.ok) throw new Error(r.status);
      form.innerHTML = '<div class="card"><h3 style="margin-top:0">Got it.</h3>' +
        '<p>I\'ll read this properly and reply within one business day \u2014 a real reply, from me.</p>' +
        '<p class="small muted" style="margin-bottom:0">If it\'s urgent, email me directly at <a href="mailto:' +
        LL.esc(C.email) + '">' + LL.esc(C.email) + '</a>.</p></div>';
      window.scrollTo({ top: form.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' });
    }).catch(function(){
      btn.disabled = false;
      btn.textContent = 'Send this';
      note.innerHTML = '<b style="color:var(--audit)">That didn\'t send.</b> Use the email button instead and nothing is lost.';
      openEmail();
    });
  });
})();
