/* Counts enquiries and contact clicks in Google Analytics.
   Only the kind of action is sent: never names, phone numbers, emails or message text. */
(function () {
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  /* WhatsApp, call and email links */
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href');
    if (/^tel:/i.test(href)) track('call_click');
    else if (/^mailto:/i.test(href)) track('email_click');
    else if (/^https:\/\/whatsapp\.com\/channel\//i.test(href)) track('whatsapp_channel_click');
    else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) {
      // the trip forms on the international and Dubai pages hand over to WhatsApp with #send
      if (link.id === 'send') track('generate_lead', { method: 'whatsapp', form: 'trip_form' });
      else track('whatsapp_click');
    }
  }, true);

  /* enquiries the server accepted (contact form, journey popup, chat, enquiry page) */
  if (!window.fetch) return;
  var original = window.fetch;
  window.fetch = function (input, init) {
    var result = original.apply(this, arguments);
    try {
      var url = typeof input === 'string' ? input : input.url;
      if (/viharasetu-api[^/]*\/exec/.test(url) && init && init.method === 'POST') {
        var sent = JSON.parse(init.body);
        if (!sent.action && sent.source) {
          result.then(function (res) { return res.clone().json(); }).then(function (data) {
            if (data && data.ok) track('generate_lead', { method: 'form', form: String(sent.source) });
          }).catch(function () {});
        }
      }
    } catch (err) { /* tracking must never get in the way of an enquiry */ }
    return result;
  };
})();
