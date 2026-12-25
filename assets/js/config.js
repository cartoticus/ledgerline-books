/* ==========================================================================
   EDIT THIS FILE FIRST. Everything on the site reads from here.
   Change a value, commit, and it updates on every page at once.
   ========================================================================== */
window.LEDGERLINE = {

  /* --- identity ---------------------------------------------------------- */
  name:        "Ledgerline Bookkeeping",
  tagline:     "Clean books, closed on time, by a person who answers the phone.",
  owner:       "Wayne",                       // your name as it appears in copy
  credential:  "",                            // e.g. "QuickBooks Online ProAdvisor" — blank hides it
  founded:     "2027",

  /* --- how people reach you ---------------------------------------------- */
  email:       "hello@ledgerlinebooks.com",
  phone:       "",                            // blank hides every phone link
  calendly:    "",                            // full booking URL, or blank to use the contact form
  region:      "Berkshire County, Massachusetts",
  serves:      "Remote across the United States",

  /* --- the offer --------------------------------------------------------- */
  minFee:      350,
  deliverDay:  12,                            // books closed by this business day
  docsDueDay:  5,                             // client statements due by this day
  hourlyRate:  85,                            // out-of-scope work
  cleanupRate: 275,                           // per month of catch-up books

  plans: [
    { id:"essentials", name:"Essentials", price:450,  txn:150, accts:2,
      for:"Solo operators and side businesses with one checking account and a card.",
      includes:[
        "Every transaction categorized, every month",
        "2 accounts reconciled to the statement",
        "Profit & loss and balance sheet by the 12th",
        "Year-end package your CPA can work from",
        "Email answered within one business day"
      ],
      excludes:["Payroll filing","Sales tax filing","A/R and A/P tracking"] },

    { id:"growth", name:"Growth", price:850, txn:400, accts:4, feature:true,
      for:"Established businesses with crews, inventory, or customers who pay on terms.",
      includes:[
        "Everything in Essentials",
        "4 accounts reconciled",
        "Accounts receivable and payable kept current",
        "1099 vendor tracking all year, not in January",
        "Sales tax worksheet each filing period",
        "A 20-minute call every month to read the numbers together"
      ],
      excludes:["Filing the sales tax return","Running payroll"] },

    { id:"controller", name:"Controller Lite", price:1650, txn:900, accts:8,
      for:"Businesses past $1M where the owner needs numbers before the month ends.",
      includes:[
        "Everything in Growth",
        "8 accounts reconciled",
        "Weekly cash position, every Monday",
        "Budget versus actual with written variance notes",
        "Job, class, or product-line costing",
        "Quarterly planning session with you and your CPA"
      ],
      excludes:["Audit or review engagements","Tax return preparation"] }
  ],

  addons: [
    { name:"Catch-up bookkeeping", price:275, unit:"per month of books behind" },
    { name:"Payroll liaison",      price:125, unit:"per month" },
    { name:"Sales tax filing",     price:150, unit:"per state, per period" },
    { name:"1099 filing season",   price:200, unit:"per 10 vendors" },
    { name:"Extra bank or card account", price:60, unit:"per account, per month" }
  ],

  /* --- where the contact form posts --------------------------------------
     GitHub Pages is static, so a form needs an outside endpoint.
     Free options that take a plain POST: Formspree, Basin, Web3Forms.
     Paste the endpoint URL below. Leave it blank and the form falls back to
     opening a pre-filled email instead — which still works fine.          */
  formEndpoint: "",

  /* --- where clients send documents --------------------------------------
     The portal packages uploads into one encrypted file the client downloads
     and sends you. If you'd rather they drop files straight into a folder,
     paste a Dropbox File Request / Google Drive upload link here and the
     portal will offer that too.                                          */
  uploadLink: "",

  /* --- legal -------------------------------------------------------------- */
  entity:      "Ledgerline Bookkeeping LLC",
  disclaimer:  "Ledgerline Bookkeeping provides bookkeeping services. It does not perform audits, reviews, or compilations, does not prepare or sign tax returns, and does not provide tax, legal, or investment advice."
};
