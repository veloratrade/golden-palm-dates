/* ==========================================================================
   Site settings: the ONE place to edit before going live.
   Nothing here is secret; it ships to every visitor.
   ========================================================================== */
window.GPD_CONFIG = {
  form: {
    /* Where the quote form is sent. Leave "" until a service is chosen.
       - Formspree:  "https://formspree.io/f/XXXXXXXX"
       - Web3Forms:  "https://api.web3forms.com/submit"  (also put the access key in extraFields below)
       - Your own endpoint that accepts a JSON POST. */
    endpoint: "",

    /* Extra fields sent with every request, e.g. { access_key: "YOUR-WEB3FORMS-KEY", subject: "Quote request" } */
    extraFields: {},

    /* Fallback when endpoint is empty: opens the visitor's mail app addressed to this inbox. Leave "" for none. */
    mailto: ""
  },

  /* Shown in the footer once filled. PLACEHOLDERS: waiting on Ravi. */
  contact: {
    phone: "",        /* e.g. "+98 ..." */
    whatsapp: "",     /* digits only with country code, e.g. "98912..." */
    email: "",
    address_fa: "",
    address_en: ""
  }
};
