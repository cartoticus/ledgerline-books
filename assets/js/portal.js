/* ==========================================================================
   Client portal — document intake and the questions that go with it.

   Everything runs in the browser. No file is uploaded to this website and
   nothing is written to this browser's storage. When the client is finished,
   the documents and their answers are packaged into one file they send.
   ========================================================================== */
(function(){
  var C = window.LEDGERLINE;

  var CATEGORIES = [
    'Meals & entertainment','Travel','Vehicle & mileage','Office supplies',
    'Software & subscriptions','Equipment / fixed asset','Contractor / 1099',
    'Advertising & marketing','Professional fees','Rent & utilities',
    'Inventory / cost of goods','Insurance','Bank & merchant fees',
    'Customer invoice (money owed to you)','Vendor bill (money you owe)',
    'Owner draw / personal','Not sure'
  ];

  /* ------------------------------------------------------------------
     The question bank. Every entry is something the document itself
     cannot answer and that changes how the transaction is recorded.
     `then` adds follow-up questions based on what the client answered.
     ------------------------------------------------------------------ */
  var Q = {
  'Meals & entertainment': [
    { q:'Who was at this meal, and what was discussed?', impact:'high', type:'text',
      why:'A meal is only deductible with the attendees and the business purpose written down. Without them the whole amount comes off on examination.' },
    { q:'What kind of meal was this?', impact:'high', type:'choice',
      options:['Client or prospect','Employee or team','While travelling for work','Personal'],
      why:'Client and travel meals are generally 50% deductible; some employee meals are treated differently; personal is not deductible at all.',
      then:{ 'Personal':[{ q:'Should this be recorded as an owner draw, or will you reimburse the business?', impact:'high', type:'choice', options:['Owner draw','I will reimburse'], why:'Personal spending on a business account is equity or a receivable, never an expense.' }] } },
    { q:'Did you add a tip that is not printed on the receipt?', impact:'medium', type:'yesno',
      why:'The tip is part of the deductible amount, and the bank charge will not match the receipt without it.',
      then:{ 'Yes':[{ q:'How much was the tip?', impact:'medium', type:'text', why:'So the recorded amount matches what actually left the account.' }] } },
    { q:'Which card or account paid for this?', impact:'medium', type:'text',
      why:'It sets the other side of the entry, and flags anything paid on a personal card that needs reimbursing.' }
  ],
  'Travel': [
    { q:'What were the dates of the trip, and what was the business reason?', impact:'high', type:'text',
      why:'Only the business days are deductible, and the purpose and dates are what set the split.' },
    { q:'Did anyone travel with you who does not work for the business?', impact:'high', type:'yesno',
      why:'A spouse or family member\u2019s share is not deductible and has to be backed out.',
      then:{ 'Yes':[{ q:'Roughly what share of this cost was theirs?', impact:'high', type:'text', why:'That portion is excluded or treated as personal.' }] } },
    { q:'Were any personal days added to either end?', impact:'medium', type:'yesno',
      why:'Lodging and meals on personal days come out even when the airfare stays deductible.' },
    { q:'Has any of this already been reimbursed to you?', impact:'medium', type:'yesno',
      why:'Stops the same cost being recorded twice, once as an expense and again as a reimbursement.' }
  ],
  'Vehicle & mileage': [
    { q:'Are you claiming actual vehicle costs, or the standard mileage rate?', impact:'high', type:'choice',
      options:['Actual expenses','Standard mileage','Not sure'],
      why:'You cannot mix the two. On the mileage rate, a fuel or repair receipt is not separately deductible.',
      then:{ 'Not sure':[{ q:'Did your tax preparer claim mileage on last year\u2019s return?', impact:'high', type:'choice', options:['Yes','No','I\u2019ll ask them'], why:'The method generally has to stay consistent, so last year\u2019s return decides this year\u2019s treatment.' }] } },
    { q:'Is this vehicle also driven personally, and roughly what percent is business?', impact:'high', type:'text',
      why:'Only the business-use share is deductible, and it has to be supported by a log.' },
    { q:'Is the vehicle titled to the business or to you personally?', impact:'medium', type:'choice',
      options:['Business','Personal','Leased'],
      why:'Ownership decides whether this is an expense, a reimbursement, or something else entirely.' }
  ],
  'Equipment / fixed asset': [
    { q:'What is the item, and when did you actually start using it?', impact:'high', type:'text',
      why:'The in-service date starts depreciation, and it is often in a different month than the purchase.' },
    { q:'Is this a brand new item, a repair, or an upgrade to something you own?', impact:'high', type:'choice',
      options:['New item','Repair','Upgrade or improvement'],
      why:'Repairs are deducted now. Improvements have to be capitalized and written off over years.' },
    { q:'Was any of this financed?', impact:'high', type:'yesno',
      why:'Financed purchases create a loan on your balance sheet, not a single payment out of cash.',
      then:{ 'Yes':[{ q:'Who is the lender, and what is the monthly payment?', impact:'high', type:'text', why:'The loan has to be set up so payments split correctly between principal and interest.' }] } },
    { q:'Do you expect to use it for more than a year?', impact:'medium', type:'yesno',
      why:'Anything over the capitalization threshold with a life beyond a year belongs on the balance sheet.' }
  ],
  'Contractor / 1099': [
    { q:'Do you have a signed W-9 on file for this person or company?', impact:'high', type:'yesno',
      why:'Without a W-9 you cannot file a correct 1099, and backup withholding can become your problem.',
      then:{ 'No':[{ q:'Can you get one before the next close?', impact:'high', type:'choice', options:['Yes','They have stopped responding','They are a corporation'], why:'Chasing a W-9 after year end almost never works. Now is the time.' }] } },
    { q:'Are they an independent contractor, or do they work set hours for you?', impact:'high', type:'choice',
      options:['Independent contractor','Works set hours for me','A vendor company'],
      why:'Worker misclassification is the most expensive payroll mistake a small business makes.' },
    { q:'Did any of this payment cover materials rather than labour?', impact:'medium', type:'yesno',
      why:'The materials share is categorized differently and can change the reportable 1099 amount.' },
    { q:'How was it paid?', impact:'medium', type:'choice',
      options:['Check or bank transfer','Cash','Credit card','Payment app (Venmo, PayPal, Cash App)'],
      why:'Card and payment-app payments are reported by the processor, so they stay off your 1099.' }
  ],
  'Software & subscriptions': [
    { q:'What period does this charge cover?', impact:'medium', type:'text',
      why:'An annual subscription paid up front is a prepaid asset spread across the months it covers, not one month\u2019s expense.' },
    { q:'Is this used only for the business?', impact:'medium', type:'yesno',
      why:'Tools shared with personal use have to be split or left out.',
      then:{ 'No':[{ q:'Roughly what percent is business use?', impact:'medium', type:'text', why:'Only the business share goes on the books.' }] } },
    { q:'Is this a renewal of something already on the books?', impact:'low', type:'yesno',
      why:'Catches duplicate vendors and auto-renewals that got posted twice.' }
  ],
  'Inventory / cost of goods': [
    { q:'Was this bought to resell, or used up running the business?', impact:'high', type:'choice',
      options:['For resale','Used in operations','Some of both'],
      why:'Goods for resale sit in inventory until they sell. Supplies are expensed when used.' },
    { q:'Did you give the supplier a resale certificate so no sales tax was charged?', impact:'high', type:'yesno',
      why:'Tax charged on resale goods may be recoverable. Tax not charged on taxable goods means you owe use tax.' },
    { q:'Which job, product line, or class should this be costed to?', impact:'medium', type:'text',
      why:'Job costing is the only thing that makes a margin report worth reading.' }
  ],
  'Customer invoice (money owed to you)': [
    { q:'Has this been paid, and if so on what date?', impact:'high', type:'yesno',
      why:'It decides whether this is a receivable or a deposit, and which month the revenue lands in.',
      then:{ 'Yes':[{ q:'What date did the money arrive, and into which account?', impact:'high', type:'text', why:'So the deposit matches the invoice instead of sitting as an unapplied payment.' }] } },
    { q:'Does any of it cover work you have not delivered yet?', impact:'high', type:'yesno',
      why:'Money taken for future work is unearned revenue, not income, until the work is done.' },
    { q:'Should sales tax have been charged on this?', impact:'high', type:'yesno',
      why:'Sales tax you failed to collect comes out of your own pocket when the state finds it.' },
    { q:'Did the customer pay a different amount than the invoice?', impact:'medium', type:'yesno',
      why:'Short payments and processor fees need recording rather than leaving a balance that never clears.' }
  ],
  'Vendor bill (money you owe)': [
    { q:'Has this bill already been paid?', impact:'high', type:'yesno',
      why:'Entering a bill that was already paid creates a duplicate expense and a payable that never goes away.',
      then:{ 'Yes':[{ q:'What date was it paid, and from which account?', impact:'high', type:'text', why:'So the payment matches the bill instead of double-counting.' }] } },
    { q:'When is it due, and are there early payment terms?', impact:'medium', type:'text',
      why:'Terms drive the cash forecast, and missed discounts are real money.' },
    { q:'Does this bill cover more than one month of service?', impact:'medium', type:'yesno',
      why:'Multi-month bills get spread across the periods they actually cover.' }
  ],
  'Owner draw / personal': [
    { q:'Is this a draw, or will you put the money back?', impact:'high', type:'choice',
      options:['Draw \u2014 keep it personal','I will reimburse the business','Actually business after all'],
      why:'Personal spending on a business account is equity or a receivable. It is never an expense.',
      then:{ 'Actually business after all':[{ q:'What was the business purpose?', impact:'high', type:'text', why:'The purpose is what makes it deductible, and it has to be recorded with the entry.' }] } },
    { q:'Is any part of this genuinely business related?', impact:'medium', type:'yesno',
      why:'Mixed charges get split so the business share stays deductible.' }
  ],
  'Professional fees': [
    { q:'What was this work for?', impact:'high', type:'text',
      why:'Some legal and professional costs are deducted now; fees tied to buying an asset or forming the company are capitalized instead.' },
    { q:'Does this relate to starting the business, buying something, or a lawsuit?', impact:'high', type:'choice',
      options:['Day-to-day advice','Starting the business','Buying an asset or a business','A dispute or lawsuit','Personal matter'],
      why:'Each of those four gets a different treatment, and only the first is a simple deduction.' },
    { q:'Will this provider be paid more than $600 this year?', impact:'medium', type:'yesno',
      why:'Unincorporated providers over that amount need a W-9 now and a 1099 in January.' }
  ],
  'Rent & utilities': [
    { q:'What period does this cover?', impact:'medium', type:'text',
      why:'Rent paid ahead is prepaid, not this month\u2019s expense.' },
    { q:'Is this for a business location, or part of your home?', impact:'high', type:'choice',
      options:['Business location','Home office','Mixed'],
      why:'Home office is calculated on a square-footage basis and handled separately, not posted as rent.' },
    { q:'Did this include a deposit?', impact:'medium', type:'yesno',
      why:'A deposit is an asset you get back, not an expense.' }
  ],
  'Advertising & marketing': [
    { q:'What was this for, and over what period does it run?', impact:'medium', type:'text',
      why:'A campaign paid up front that runs for months is prepaid and spread across them.' },
    { q:'Is this a sponsorship, a donation, or straight advertising?', impact:'medium', type:'choice',
      options:['Advertising','Sponsorship with signage or mention','Donation with nothing in return'],
      why:'A sponsorship that buys visibility is advertising. A pure donation is a charitable contribution, which is treated very differently.' }
  ],
  'Insurance': [
    { q:'What period does this premium cover?', impact:'medium', type:'text',
      why:'Premiums paid ahead are prepaid and released month by month.' },
    { q:'What kind of policy is it?', impact:'high', type:'choice',
      options:['General liability / property','Vehicle','Workers compensation','Health','Life','Other'],
      why:'Health and life premiums for an owner follow their own rules and cannot just go in with general insurance.' }
  ],
  'Bank & merchant fees': [
    { q:'Is this fee on a business account or a personal one?', impact:'medium', type:'yesno',
      why:'Fees on a personal account are not a business expense, even when the account is used for business.' },
    { q:'Does this charge net out against a deposit?', impact:'medium', type:'yesno',
      why:'Processor fees withheld from a deposit have to be grossed up so revenue is not understated.' }
  ],
  'Office supplies': [
    { q:'What was bought?', impact:'medium', type:'text',
      why:'Supplies are expensed, but anything durable over the threshold is equipment and gets capitalized.' },
    { q:'Was any of it for personal or household use?', impact:'medium', type:'yesno',
      why:'Mixed orders get split before they hit the books.' }
  ],
  '_default': [
    { q:'What was this for, in your own words?', impact:'high', type:'text',
      why:'The business purpose decides the category and is the first thing anyone reviewing the books asks for.' },
    { q:'Which account or card paid for it?', impact:'high', type:'text',
      why:'It sets the other side of the entry and flags anything paid personally.' },
    { q:'Was it paid in full, or is some still owed?', impact:'medium', type:'yesno',
      why:'An unpaid amount belongs in accounts payable rather than being recorded as a completed expense.' },
    { q:'Does it cover a period longer than this month?', impact:'medium', type:'yesno',
      why:'Charges spanning months are prepaid and spread rather than expensed all at once.' },
    { q:'Is any part of it personal?', impact:'medium', type:'yesno',
      why:'Mixed charges get split before they reach the profit and loss.' }
  ]
  };

  /* amount-driven and client-driven questions, added on top of the category set */
  function extras(cat, amount){
    var out = [];
    if(amount >= 2500 && cat !== 'Equipment / fixed asset' && cat !== 'Contractor / 1099' && cat !== 'Customer invoice (money owed to you)'){
      out.push({ q:'Is this a single item you will use for more than a year?', impact:'high', type:'yesno',
        why:'Above the capitalization threshold, something with a life beyond a year goes on the balance sheet and is written off over time rather than deducted now.' });
    }
    if(amount >= 600 && (cat === 'Professional fees' || cat === 'Not sure')){
      out.push({ q:'Is this going to an individual or an unincorporated business?', impact:'medium', type:'yesno',
        why:'Payments over $600 to unincorporated providers need a W-9 now and a 1099 in January.' });
    }
    out.push({ q:'Is there anything unusual about this one I should know?', impact:'low', type:'text', optional:true,
      why:'The thing you almost mentioned is usually the thing that matters.' });
    return out;
  }

  function buildQuestions(cat, amount){
    var base = (Q[cat] || Q._default).map(function(x){ return Object.assign({}, x); });
    var ex   = extras(cat, amount).map(function(x){ x._extra = true; return x; });
    return base.concat(ex).map(function(x, i){
      x.id = 'q' + i + '_' + Math.random().toString(36).slice(2, 7);
      return x;
    });
  }

  /* ------------------------------------------------------------------
     State. Memory only — deliberately. Nothing is written to storage.
     ------------------------------------------------------------------ */
  var DOCS = [], SEL = null;

  var el = {
    drop:    document.getElementById('drop'),
    file:    document.getElementById('fileIn'),
    list:    document.getElementById('docList'),
    pane:    document.getElementById('docPane'),
    count:   document.getElementById('docCount'),
    progress:document.getElementById('progress'),
    send:    document.getElementById('sendBtn'),
    print:   document.getElementById('printBtn'),
    who:     document.getElementById('who'),
    code:    document.getElementById('code'),
    period:  document.getElementById('period'),
    upload:  document.getElementById('uploadLinkRow')
  };

  if(C.uploadLink && el.upload){
    el.upload.classList.remove('hidden');
    el.upload.querySelector('a').href = C.uploadLink;
  }

  function uid(){ return 'd' + Math.random().toString(36).slice(2, 9); }

  function shrink(file){
    return new Promise(function(resolve){
      /* A broken or unsupported image can leave both onload and onerror
         unfired, which would hang the upload forever. Never wait past 8s. */
      var done = false;
      var res = function(v){ if(!done){ done = true; resolve(v); } };
      setTimeout(function(){ res(null); }, 8000);

      if(!/^image\//.test(file.type)) return res(null);
      var r = new FileReader();
      r.onload = function(){
        var img = new Image();
        img.onload = function(){
          var s = Math.min(1, 1500 / Math.max(img.width, img.height));
          var cv = document.createElement('canvas');
          cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          res(cv.toDataURL('image/jpeg', 0.72));
        };
        img.onerror = function(){ res(null); };
        img.src = r.result;
      };
      r.onerror = function(){ res(null); };
      r.readAsDataURL(file);
    });
  }
  function readAsDataURL(file){
    return new Promise(function(res, rej){
      var r = new FileReader();
      r.onload = function(){ res(r.result); };
      r.onerror = function(){ rej(new Error('unreadable')); };
      r.readAsDataURL(file);
    });
  }

  async function addFiles(files){
    for(var i = 0; i < files.length; i++){
      var f = files[i];
      if(f.size > 10 * 1024 * 1024){ LL.toast(f.name + ' is over 10 MB \u2014 take a smaller photo.'); continue; }
      var d = {
        id: uid(), name: f.name, mime: f.type || 'application/octet-stream', size: f.size,
        vendor: '', date: '', amount: '', category: 'Not sure', questions: [], data: null, preview: null
      };
      d.preview = await shrink(f);
      d.data = d.preview || await readAsDataURL(f).catch(function(){ return null; });
      d.questions = buildQuestions(d.category, 0);
      DOCS.push(d);
      SEL = d.id;
    }
    render();
    LL.toast(files.length > 1 ? files.length + ' documents added.' : 'Document added. Four quick questions.');
  }

  function answered(d){
    return d.questions.filter(function(q){ return q.answer && String(q.answer).trim(); }).length;
  }
  function required(d){
    return d.questions.filter(function(q){ return !q.optional; });
  }
  function outstanding(d){
    return required(d).filter(function(q){ return !q.answer || !String(q.answer).trim(); }).length;
  }
  function totalOutstanding(){
    return DOCS.reduce(function(s, d){ return s + outstanding(d); }, 0);
  }

  /* ------------------------------------------------------------------ */
  function render(){
    el.count.textContent = DOCS.length;
    el.list.innerHTML = DOCS.length ? DOCS.map(function(d){
      var o = outstanding(d);
      return '<button type="button" class="docitem' + (d.id === SEL ? ' on' : '') + '" data-pick="' + d.id + '">' +
        (d.preview ? '<img class="thumb" src="' + d.preview + '" alt="">' :
                     '<span class="thumb mono">' + (d.mime === 'application/pdf' ? 'PDF' : 'FILE') + '</span>') +
        '<span class="dmeta"><b>' + LL.esc(d.vendor || d.name) + '</b>' +
          '<span class="small faint">' + LL.esc(d.category) + (d.amount ? ' &middot; ' + LL.money2(d.amount) : '') + '</span>' +
          '<span class="tag ' + (o ? 'warn' : 'ok') + '">' + (o ? o + ' to answer' : 'complete') + '</span>' +
        '</span></button>';
    }).join('') : '<p class="small muted" style="padding:4px">Nothing added yet.</p>';

    var out = totalOutstanding();
    el.progress.innerHTML = DOCS.length
      ? (out ? '<span class="tag warn">' + out + ' question' + (out > 1 ? 's' : '') + ' still open</span>'
             : '<span class="tag ok">all answered &mdash; ready to send</span>')
      : '';
    el.send.disabled = !DOCS.length;
    el.print.disabled = !DOCS.length;

    var d = DOCS.filter(function(x){ return x.id === SEL; })[0];
    el.pane.innerHTML = d ? docPane(d) : emptyPane();
  }

  function emptyPane(){
    return '<div class="card"><h3 style="margin-top:0">Nothing selected</h3>' +
      '<p class="muted">Add a receipt or an invoice and the questions appear here. They take about thirty seconds each, ' +
      'and they are the difference between a deduction that holds up and one that quietly disappears.</p>' +
      '<p class="small faint" style="margin-bottom:0">Photos of paper receipts are fine. A readable phone photo is as good as a scan.</p></div>';
  }

  function docPane(d){
    var o = outstanding(d);
    var html = '<div class="card">' +
      '<div class="row" style="justify-content:space-between;margin-bottom:14px">' +
        '<h3 style="margin:0">' + LL.esc(d.vendor || d.name) + '</h3>' +
        '<button type="button" class="btn ghost sm" data-del="' + d.id + '">Remove</button>' +
      '</div>' +
      '<div class="grid g2" style="gap:0 18px">' +
        '<label class="f"><span>Who it is from</span><input type="text" data-f="vendor" value="' + LL.esc(d.vendor) + '" placeholder="Shop, supplier, or customer"></label>' +
        '<label class="f"><span>Date on the document</span><input type="date" data-f="date" value="' + LL.esc(d.date) + '"></label>' +
        '<label class="f"><span>Total amount</span><input type="number" step="0.01" data-f="amount" value="' + LL.esc(d.amount) + '" placeholder="0.00"></label>' +
        '<label class="f"><span>What kind of thing is it?</span><select data-f="category">' +
          CATEGORIES.map(function(c){ return '<option' + (c === d.category ? ' selected' : '') + '>' + LL.esc(c) + '</option>'; }).join('') +
        '</select></label>' +
      '</div>';

    if(d.preview) html += '<img class="preview" src="' + d.preview + '" alt="The document you uploaded">';
    else html += '<p class="small faint">' + LL.esc(d.name) + ' &mdash; no preview for this file type, but it will be included.</p>';
    html += '</div>';

    html += '<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:12px">' +
      '<h3 style="margin:0">Questions about this one</h3>' +
      '<span class="tag ' + (o ? 'warn' : 'ok') + '">' + answered(d) + ' of ' + d.questions.length + ' answered</span></div>';

    html += d.questions.map(function(q, i){
      var done = q.answer && String(q.answer).trim();
      var input;
      if(q.type === 'yesno' || q.type === 'choice'){
        var opts = q.type === 'yesno' ? ['Yes','No','Not sure'] : q.options;
        input = '<div class="row" style="gap:7px">' + opts.map(function(opt){
          return '<button type="button" class="btn sm ' + (q.answer === opt ? '' : 'ghost') + '" data-ans="' + d.id + '|' + i + '|' + LL.esc(opt) + '">' + LL.esc(opt) + '</button>';
        }).join('') + '</div>';
      } else {
        input = '<input type="text" data-text="' + d.id + '|' + i + '" value="' + LL.esc(q.answer || '') + '" placeholder="' + (q.optional ? 'Optional' : 'Type your answer') + '">';
      }
      return '<div class="q' + (done ? ' done' : '') + (q.child ? ' child' : '') + '">' +
        '<div class="qt"><span class="tick">' + (done ? '\u2713' : '\u25CB') + '</span>' +
          '<span class="qtext">' + LL.esc(q.q) + (q.optional ? ' <span class="faint small">(optional)</span>' : '') + '</span>' +
          '<span class="imp ' + q.impact + '">' + q.impact + '</span></div>' +
        '<div class="why">' + LL.esc(q.why) + '</div>' +
        '<div class="ans">' + input + '</div></div>';
    }).join('');

    html += '</div>';
    return html;
  }

  /* ---- events ----------------------------------------------------------- */
  el.drop.addEventListener('click', function(){ el.file.click(); });
  el.drop.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); el.file.click(); } });
  el.drop.addEventListener('dragover', function(e){ e.preventDefault(); el.drop.classList.add('over'); });
  el.drop.addEventListener('dragleave', function(){ el.drop.classList.remove('over'); });
  el.drop.addEventListener('drop', function(e){ e.preventDefault(); el.drop.classList.remove('over'); addFiles(e.dataTransfer.files); });
  el.file.addEventListener('change', function(){ addFiles(el.file.files); el.file.value = ''; });

  function doc(id){ return DOCS.filter(function(d){ return d.id === id; })[0]; }

  document.addEventListener('click', function(e){
    var b = e.target.closest('[data-pick],[data-del],[data-ans]');
    if(!b) return;

    if(b.dataset.pick){ SEL = b.dataset.pick; render(); return; }

    if(b.dataset.del){
      DOCS = DOCS.filter(function(d){ return d.id !== b.dataset.del; });
      SEL = DOCS.length ? DOCS[0].id : null;
      render(); return;
    }

    if(b.dataset.ans){
      var p = b.dataset.ans.split('|');
      var d = doc(p[0]); if(!d) return;
      var i = +p[1], val = p.slice(2).join('|');
      var q = d.questions[i];
      q.answer = (q.answer === val) ? '' : val;
      applyFollowups(d, i);
      render();
    }
  });

  document.addEventListener('input', function(e){
    var t = e.target;
    if(t.dataset && t.dataset.text){
      var p = t.dataset.text.split('|');
      var d = doc(p[0]); if(!d) return;
      d.questions[+p[1]].answer = t.value;
      var box = t.closest('.q');
      if(box){
        box.classList.toggle('done', !!t.value.trim());
        box.querySelector('.tick').textContent = t.value.trim() ? '\u2713' : '\u25CB';
      }
      updateCounts();
      return;
    }
    if(t.dataset && t.dataset.f){
      var cur = doc(SEL); if(!cur) return;
      var field = t.dataset.f;
      cur[field] = t.value;
      if(field === 'category'){
        var kept = {};
        cur.questions.forEach(function(q){ if(q.answer) kept[q.q] = q.answer; });
        cur.questions = buildQuestions(cur.category, +cur.amount || 0);
        cur.questions.forEach(function(q){ if(kept[q.q]) q.answer = kept[q.q]; });
        render();
      } else {
        updateCounts();
      }
    }
  });

  /* The amount can push a document over a threshold that adds a question
     ($2,500 capitalization, $600 for a 1099). Rebuild those on blur rather
     than on every keystroke, so the field keeps focus while they type. */
  document.addEventListener('change', function(e){
    if(!e.target.dataset || e.target.dataset.f !== 'amount') return;
    var cur = doc(SEL); if(!cur) return;
    cur.amount = e.target.value;
    var before = cur.questions.length;
    refreshExtras(cur);
    if(cur.questions.length !== before) render(); else updateCounts();
  });

  function refreshExtras(d){
    var old = {};
    d.questions.forEach(function(q){ if(q.answer) old[q.q] = q.answer; });
    var keep = d.questions.filter(function(q){ return !q._extra; });   // base + follow-ups
    var ex = extras(d.category, +d.amount || 0).map(function(q){
      q._extra = true;
      q.id = 'x' + Math.random().toString(36).slice(2, 7);
      return q;
    });
    d.questions = keep.concat(ex);
    d.questions.forEach(function(q){ if(old[q.q]) q.answer = old[q.q]; });
  }

  /* a choice answer can open a follow-up question right beneath it */
  function applyFollowups(d, i){
    var q = d.questions[i];
    d.questions = d.questions.filter(function(x){ return x.parent !== q.id; });
    if(!q.then || !q.answer) return;
    var kids = q.then[q.answer];
    if(!kids) return;
    var made = kids.map(function(k){
      var c = Object.assign({}, k);
      c.id = 'c' + Math.random().toString(36).slice(2, 7);
      c.parent = q.id; c.child = true;
      return c;
    });
    var at = d.questions.indexOf(q) + 1;
    d.questions.splice.apply(d.questions, [at, 0].concat(made));
  }

  function updateCounts(){
    var d = doc(SEL);
    var out = totalOutstanding();
    el.progress.innerHTML = out
      ? '<span class="tag warn">' + out + ' question' + (out > 1 ? 's' : '') + ' still open</span>'
      : '<span class="tag ok">all answered &mdash; ready to send</span>';
    if(d){
      var tag = el.pane.querySelector('.card:last-child .tag');
      if(tag){
        tag.textContent = answered(d) + ' of ' + d.questions.length + ' answered';
        tag.className = 'tag ' + (outstanding(d) ? 'warn' : 'ok');
      }
    }
    // keep the sidebar labels honest without redrawing the pane the user is typing in
    DOCS.forEach(function(x){
      var btn = el.list.querySelector('[data-pick="' + x.id + '"]');
      if(!btn) return;
      var o = outstanding(x);
      var t = btn.querySelector('.tag');
      t.textContent = o ? o + ' to answer' : 'complete';
      t.className = 'tag ' + (o ? 'warn' : 'ok');
      btn.querySelector('b').textContent = x.vendor || x.name;
      btn.querySelector('.small').textContent = x.category + (x.amount ? ' \u00B7 ' + LL.money2(x.amount) : '');
    });
  }

  /* ---- packaging it up --------------------------------------------------- */
  function pack(){
    return {
      format: 'ledgerline-pack/1',
      sentAt: new Date().toISOString(),
      client: { name: el.who.value || '', code: el.code.value || '', period: el.period.value || '' },
      documents: DOCS.map(function(d){
        return {
          file: d.name, type: d.mime, vendor: d.vendor, date: d.date,
          amount: d.amount === '' ? null : Number(d.amount), category: d.category,
          answers: d.questions.filter(function(q){ return q.answer; })
                   .map(function(q){ return { question: q.q, answer: q.answer, impact: q.impact }; }),
          unanswered: d.questions.filter(function(q){ return !q.answer && !q.optional; })
                      .map(function(q){ return q.q; }),
          image: d.data
        };
      })
    };
  }

  function summaryText(){
    var p = pack();
    var out = 'Documents for ' + (p.client.name || 'bookkeeping') +
      (p.client.period ? ' \u2014 ' + p.client.period : '') + '\n' +
      (p.client.code ? 'Reference: ' + p.client.code + '\n' : '') +
      p.documents.length + ' document' + (p.documents.length > 1 ? 's' : '') + '\n\n';
    p.documents.forEach(function(d, i){
      out += (i + 1) + '. ' + (d.vendor || d.file) + ' \u2014 ' + (d.date || 'no date') +
             (d.amount != null ? ' \u2014 ' + LL.money2(d.amount) : '') + '\n' +
             '   Category: ' + d.category + '\n';
      d.answers.forEach(function(a){ out += '   Q: ' + a.question + '\n   A: ' + a.answer + '\n'; });
      if(d.unanswered.length) out += '   Still unanswered: ' + d.unanswered.join(' | ') + '\n';
      out += '\n';
    });
    return out;
  }

  el.send.addEventListener('click', function(){
    if(!DOCS.length) return;
    var out = totalOutstanding();
    if(out && !confirm(out + ' question' + (out > 1 ? 's are' : ' is') + ' still unanswered. Send anyway?')) return;

    var stamp = new Date().toISOString().slice(0, 10);
    var base = 'ledgerline-' + (el.code.value || el.who.value || 'documents').replace(/[^A-Za-z0-9-]+/g, '-').toLowerCase() + '-' + stamp;

    LL.download(base + '.ledgerpack.json', JSON.stringify(pack()), 'application/json');
    setTimeout(function(){
      LL.download(base + '-summary.txt', summaryText(), 'text/plain');
    }, 500);

    var subject = 'Documents \u2014 ' + (el.who.value || el.code.value || 'client') + (el.period.value ? ' \u2014 ' + el.period.value : '');
    var body = summaryText() + '\nThe two downloaded files are attached.\n';
    setTimeout(function(){
      location.href = 'mailto:' + encodeURIComponent(C.email) +
        '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.slice(0, 1800));
    }, 1100);

    LL.toast('Two files downloaded. Attach them to the email that just opened.', 6000);
  });

  el.print.addEventListener('click', function(){
    var w = window.open('', '_blank');
    if(!w){ LL.toast('Allow pop-ups to print the summary.'); return; }
    w.document.write('<pre style="font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;padding:28px;white-space:pre-wrap">' +
      LL.esc(summaryText()) + '</pre>');
    w.document.close(); w.focus(); w.print();
  });

  window.addEventListener('beforeunload', function(e){
    if(DOCS.length){ e.preventDefault(); e.returnValue = ''; }
  });

  el.period.value = new Date().toISOString().slice(0, 7);
  render();
})();
