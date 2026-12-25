/* Pricing estimator. Same arithmetic the proposal builder in the back office
   uses, so a client estimate and a real quote start from the same place. */
(function(){
  var C = window.LEDGERLINE;

  /* ---- plan cards ------------------------------------------------------- */
  var cards = document.getElementById('planCards');
  if(cards){
    cards.innerHTML = C.plans.map(function(p){
      return '<div class="plan' + (p.feature ? ' feature' : '') + '">' +
        '<div class="ph">' +
          '<div class="pname">' + LL.esc(p.name) + (p.feature ? ' &middot; most common' : '') + '</div>' +
          '<div class="pprice">' + LL.money(p.price) + '<small>/mo</small></div>' +
          '<div class="pfor">' + LL.esc(p.for) + '</div>' +
        '</div>' +
        '<div class="pb">' +
          '<div class="small mono faint" style="margin-bottom:12px">up to ' + p.txn +
            ' transactions &middot; ' + p.accts + ' accounts reconciled</div>' +
          '<ul class="ticks small">' + p.includes.map(function(i){
              return '<li>' + LL.esc(i) + '</li>'; }).join('') + '</ul>' +
          (p.excludes && p.excludes.length ?
            '<ul class="ticks no small" style="margin-top:10px">' + p.excludes.map(function(i){
              return '<li>' + LL.esc(i) + '</li>'; }).join('') + '</ul>' : '') +
        '</div>' +
        '<div class="pf"><a class="btn' + (p.feature ? '' : ' ghost') + '" href="contact.html">Get quoted for ' +
          LL.esc(p.name) + '</a></div></div>';
    }).join('');
  }

  /* ---- the estimator ----------------------------------------------------- */
  var txnEl = document.getElementById('eTxn');
  if(!txnEl) return;

  var COMPUTED = ['Catch-up bookkeeping', 'Extra bank or card account'];
  var pickable = C.addons.filter(function(a){ return COMPUTED.indexOf(a.name) < 0; });

  document.getElementById('eAddons').innerHTML = pickable.map(function(a, i){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0">' +
      '<label class="choice" style="margin:0"><input type="checkbox" data-addon="' + i + '"> ' +
        LL.esc(a.name) + ' <span class="faint small">' + LL.money(a.price) + ' ' + LL.esc(a.unit) + '</span></label>' +
      '<input type="number" min="1" value="1" data-qty="' + i + '" style="width:70px" disabled>' +
    '</div>';
  }).join('');

  function pickPlan(txn, accts){
    var fit = C.plans.filter(function(p){ return txn <= p.txn && accts <= p.accts + 2; });
    return fit.length ? fit[0] : C.plans[C.plans.length - 1];
  }

  function calc(){
    var txn    = Math.max(0, +txnEl.value || 0);
    var accts  = Math.max(1, +document.getElementById('eAcct').value || 1);
    var behind = Math.max(0, +document.getElementById('eBehind').value || 0);
    var plan   = pickPlan(txn, accts);

    var lines = [], monthly = 0, once = 0;

    lines.push({ d: plan.name + ' package', n: 'up to ' + plan.txn + ' transactions, ' + plan.accts + ' accounts', a: plan.price });
    monthly += plan.price;

    var extraAccts = Math.max(0, accts - plan.accts);
    if(extraAccts){
      var ea = extraAccts * 60;
      lines.push({ d: extraAccts + ' additional account' + (extraAccts > 1 ? 's' : ''), n: 'each one is another monthly reconciliation', a: ea });
      monthly += ea;
    }

    var over = Math.max(0, txn - plan.txn);
    if(over){
      var blocks = Math.ceil(over / 100);
      var ov = Math.round(blocks * plan.price * 0.15);
      lines.push({ d: 'Volume above the cap', n: over + ' transactions over, ' + blocks + ' block' + (blocks > 1 ? 's' : '') + ' of 100', a: ov });
      monthly += ov;
    }

    pickable.forEach(function(a, i){
      var on = document.querySelector('[data-addon="' + i + '"]');
      var q  = document.querySelector('[data-qty="' + i + '"]');
      q.disabled = !on.checked;
      if(!on.checked) return;
      var qty = Math.max(1, +q.value || 1);
      var amt = a.price * qty;
      lines.push({ d: a.name + (qty > 1 ? ' \u00D7' + qty : ''), n: a.unit, a: amt });
      monthly += amt;
    });

    if(monthly < C.minFee){
      lines.push({ d: 'Minimum engagement adjustment', n: 'practice minimum is ' + LL.money(C.minFee) + ' a month', a: C.minFee - monthly });
      monthly = C.minFee;
    }

    if(behind){
      once = behind * C.cleanupRate;
      lines.push({ d: 'Catch-up: ' + behind + ' month' + (behind > 1 ? 's' : '') + ' of books', n: 'one time, before the first live close', a: once, once: true });
    }

    /* render */
    document.getElementById('ePlanTag').textContent = plan.name;
    var rows = lines.map(function(l){
      return '<tr><td>' + LL.esc(l.d) + '<div class="small faint">' + LL.esc(l.n) + '</div></td>' +
             '<td class="v">' + LL.money2(l.a) + (l.once ? '<div class="small faint" style="font-family:var(--body)">once</div>' : '') + '</td></tr>';
    }).join('');
    rows += '<tr class="total"><td>Monthly</td><td class="v">' + LL.money2(monthly) + '</td></tr>';
    if(once) rows += '<tr class="total"><td>One-time catch-up</td><td class="v">' + LL.money2(once) + '</td></tr>';
    document.getElementById('eLines').innerHTML = rows;

    var note = 'First-year total of about ' + LL.money(monthly * 12 + once) + '. ';
    if(over)       note += 'You are above the ' + plan.name + ' cap, so the next plan up may work out cheaper \u2014 worth asking. ';
    else if(behind) note += 'Catch-up is quoted firm after I look at one month of statements. ';
    else           note += 'A twenty-minute call usually moves this number one way or the other.';
    document.getElementById('eNote').textContent = note;

    window.__estimate = { plan: plan.name, txn: txn, accts: accts, behind: behind, monthly: monthly, once: once, lines: lines };
  }

  document.getElementById('eAddons').addEventListener('change', calc);
  document.getElementById('eAddons').addEventListener('input', calc);
  ['eTxn','eAcct','eBehind'].forEach(function(id){
    document.getElementById(id).addEventListener('input', calc);
  });

  document.getElementById('eCopy').addEventListener('click', function(){
    var e = window.__estimate; if(!e) return;
    var txt = 'Ledgerline estimate\n' +
      e.plan + ' package \u2014 ' + e.txn + ' transactions a month, ' + e.accts + ' accounts\n\n' +
      e.lines.map(function(l){ return '  ' + l.d + ': ' + LL.money2(l.a) + (l.once ? ' (one time)' : ''); }).join('\n') +
      '\n\n  Monthly: ' + LL.money2(e.monthly) +
      (e.once ? '\n  One-time catch-up: ' + LL.money2(e.once) : '');
    if(navigator.clipboard){ navigator.clipboard.writeText(txt); LL.toast('Breakdown copied.'); }
    else { LL.download('ledgerline-estimate.txt', txt, 'text/plain'); }
  });

  document.getElementById('eQuote').addEventListener('click', function(){
    var e = window.__estimate;
    if(e){
      try{ sessionStorage.setItem('ll_estimate', JSON.stringify(e)); }catch(err){}
    }
  });

  calc();
})();
