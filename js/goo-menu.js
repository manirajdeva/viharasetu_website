/* Gooey pop-out menu (after css/hanging.css) for the floating chat and channel buttons.
   js/enquiry-chat.js creates those buttons and then loads this file. */
(function () {
  var chatBtn = document.getElementById('ec-launcher'), chat = document.getElementById('ec-chat');
  var joins = [].slice.call(document.querySelectorAll('.ec-join'));
  if (!chatBtn || !chat || !joins.length) return;

  var SPRING = 'cubic-bezier(.935,0,.34,1.33)', BOUNCE = 'cubic-bezier(.175,.885,.32,1.275)';
  var phone = matchMedia('(max-width:900px)'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var all = [chatBtn].concat(joins), open = false;

  var st = document.createElement('style');
  st.textContent =
    '#goo-toggle{position:fixed;z-index:81;border:0;border-radius:50%;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#goo-toggle:focus-visible{outline:2px solid #fff;outline-offset:3px}' +
    '#goo-toggle i{position:absolute;left:50%;top:50%;width:25px;height:3px;margin:-1.5px 0 0 -12.5px;border-radius:2px;background:#fff;transition:transform .2s}' +
    '#goo-toggle i:nth-child(1){transform:translateY(-8px)}#goo-toggle i:nth-child(3){transform:translateY(8px)}' +
    '#goo-toggle[aria-expanded="true"] i:nth-child(1){transform:rotate(45deg)}' +
    '#goo-toggle[aria-expanded="true"] i:nth-child(2){transform:scaleX(.1)}' +
    '#goo-toggle[aria-expanded="true"] i:nth-child(3){transform:rotate(-45deg)}' +
    '#goo-layer{position:fixed;right:0;bottom:0;width:340px;height:440px;z-index:79;pointer-events:none;filter:url(#goo-filter) drop-shadow(0 6px 10px rgba(0,0,0,.35))}' +
    '#goo-layer b{position:absolute;border-radius:50%;background:#1DB954}' +
    /* the frost sits under the liquid shape so that its rim stays sharp */
    '.goo-frost{position:fixed;z-index:78;border-radius:50%;pointer-events:none;-webkit-backdrop-filter:blur(7px) saturate(1.7);backdrop-filter:blur(7px) saturate(1.7)}' +
    'body.ec-open .goo-frost{display:none}' +
    /* liquid glass: the goo layer draws the tinted shape and its rim; the buttons add the frost and sheen */
    'html body #goo-toggle,html body #ec-launcher,html body a.ec-join{background:linear-gradient(160deg,rgba(255,255,255,.38),rgba(255,255,255,0) 52%,rgba(255,255,255,.14))!important;' +
    'border:0!important;box-shadow:inset 0 -6px 10px rgba(255,255,255,.18)!important}' +
    'html body.ec-open #ec-launcher{background-color:rgba(18,140,66,.78)!important}' +
    '#goo-toggle i,#ec-launcher svg,a.ec-join svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}' +
    'html body #ec-launcher svg,html body a.ec-join svg{fill:#fff!important}' +
    'html body #ec-launcher .ec-ico-x{fill:none!important;stroke:#fff!important}' +
    '#ec-launcher::after{display:none}' +
    'body.ec-open #goo-toggle,body.ec-open #goo-layer{display:none}';
  document.head.appendChild(st);

  document.body.insertAdjacentHTML('beforeend',
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="goo-filter" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation="10"/><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 19 -9" result="goo"/>' +
    '<feColorMatrix in="goo" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .55 0" result="tint"/>' +
    '<feMorphology in="goo" operator="erode" radius="1.5" result="core"/><feComposite in="goo" in2="core" operator="out" result="edge"/>' +
    '<feFlood flood-color="#fff" flood-opacity=".85"/><feComposite in2="edge" operator="in" result="rim"/>' +
    '<feGaussianBlur in="goo" stdDeviation="4" result="dome"/>' +
    '<feSpecularLighting in="dome" surfaceScale="6" specularConstant=".9" specularExponent="22" lighting-color="#fff"><feDistantLight azimuth="235" elevation="45"/></feSpecularLighting>' +
    '<feComposite in2="goo" operator="in" result="shine"/>' +
    '<feMerge><feMergeNode in="tint"/><feMergeNode in="shine"/><feMergeNode in="rim"/></feMerge></filter></svg>' +
    '<div id="goo-layer"></div>' +
    '<button id="goo-toggle" type="button" aria-expanded="false" aria-label="Chat and follow us"><i></i><i></i><i></i></button>');
  var toggle = document.getElementById('goo-toggle'), layer = document.getElementById('goo-layer');
  var blobs = all.concat(toggle).map(function () { return layer.appendChild(document.createElement('b')); });

  var frost = blobs.map(function () { var f = document.body.appendChild(document.createElement('b')); f.className = 'goo-frost'; return f; });

  function css(el, props) { for (var k in props) el.style.setProperty(k, props[k], 'important'); }
  function at(el, right, bottom, size) {
    css(el, { right: right + 'px', bottom: 'calc(' + bottom + 'px + env(safe-area-inset-bottom, 0px))', width: size + 'px', height: size + 'px' });
  }

  function place() {
    var small = phone.matches, size = small ? 54 : 60, right = small ? 16 : 28, bottom = small ? 122 : 28;
    var chatting = chat.classList.contains('open');
    /* on phones the chat button can be hidden in favour of the bottom bar */
    var items = all.filter(function (el) { return el.style.display !== 'none'; });
    /* close enough for neighbouring circles to stay joined, as in the reference */
    var radius = small ? 80 : 88;

    at(toggle, right, bottom, size);
    at(blobs[blobs.length - 1], right, bottom, size);
    at(frost[frost.length - 1], right, bottom, size);
    toggle.style.display = layer.style.display = chatting ? 'none' : '';
    toggle.setAttribute('aria-expanded', open);
    css(toggle, { transform: 'scale(' + (open ? .8 : 1.05) + ')', transition: still ? 'none' : 'transform ' + (open ? '.2s linear' : '.4s ' + BOUNCE) });

    all.forEach(function (el, k) {
      var i = items.indexOf(el), blob = blobs[k];
      blob.style.display = frost[k].style.display = i < 0 ? 'none' : '';
      if (i < 0) return;
      var own = size;
      var r = right, b = bottom;
      /* 45 degrees apart, centred on the up-left diagonal */
      var angle = (135 + (i - (items.length - 1) / 2) * 45) * Math.PI / 180;
      var move = open && !chatting ? 'translate3d(' + (Math.cos(angle) * radius).toFixed(1) + 'px,' + (-Math.sin(angle) * radius).toFixed(1) + 'px,0)' : 'translate3d(0,0,0)';
      var ms = open ? 80 + 100 * (i + 1) : 180;
      var motion = still || chatting ? 'none' : 'transform ' + ms + 'ms ' + (open ? SPRING : 'ease-out');
      var shown = open || (chatting && el === chatBtn);

      at(el, r, b, own);
      at(blob, r, b, own);
      at(frost[k], r, b, own);
      css(el, {
        transform: move, opacity: shown ? 1 : 0, visibility: shown ? 'visible' : 'hidden',
        transition: motion === 'none' ? 'none' : motion + ', opacity .1s linear ' + (open ? '0ms' : '.18s') + ', visibility 0s linear ' + (open ? '0ms' : '.28s')
      });
      css(blob, { transform: move, transition: motion });
      css(frost[k], { transform: move, transition: motion });
    });
  }

  function set(state) { if (open !== state) { open = state; place(); } }
  toggle.addEventListener('click', function () { set(!open); });
  document.addEventListener('click', function (e) { if (!toggle.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { set(false); toggle.focus(); } });
  new MutationObserver(function () { open = false; place(); }).observe(chat, { attributes: true, attributeFilter: ['class'] });
  if (phone.addEventListener) phone.addEventListener('change', function () { setTimeout(place, 0); });
  place();
})();
