/* Tells css/neu.css what each button is sitting on. */
(function () {
  var SEL = ':is(.btn, .btn-primary, .btn-ghost, .nav-cta, a.cta, a.pill, .chip, .tour-btn, .nl-btn, .filter-reset, .clock-btn, .footer-popup-cta, .vs-submit, .vs-retry, .vhpl-btn, .ec-send, .ec-chip, .ec-edit, .ec-open-link, button[type="submit"]), :is(.icon-btn, .tool-btn, .itin-x, .sm-close, .km-x, .ap-x, .ec-close, .footer-popup-close, .social-link, .ec-join, #ec-launcher, button.x, button.pv, button.nx)';

  function surface(el) {
    for (var n = el.parentElement; n; n = n.parentElement) {
      var s = getComputedStyle(n);
      var img = s.backgroundImage;
      if (img.indexOf('url(') > -1) return { dark: true };           // photo: no flat colour
      var solid = function (v) { var m = v.match(/[\d.]+/g); return m && (m[3] === undefined || +m[3] > 0.6) ? m : null; };
      var stops = img !== 'none' ? img.match(/rgba?\([^)]*\)/g) || [] : [];
      var c = stops.map(solid).filter(Boolean)[0] || solid(s.backgroundColor);
      if (c) {
        var light = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
        return { dark: light < 0.4, color: 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')' };
      }
    }
    return { dark: false };
  }

  function paint() {
    document.querySelectorAll(SEL).forEach(function (el) {
      var s = surface(el);
      el.classList.toggle('neu-dark', s.dark);
      if (s.color) el.style.setProperty('--neu-bg', s.color);
    });
  }

  var queued;
  function queue() {
    clearTimeout(queued);
    queued = setTimeout(paint, 150);
  }

  paint();
  window.addEventListener('load', paint);
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
})();
