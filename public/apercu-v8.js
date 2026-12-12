/* FEIRRY — aperçu V8 : animations de défilement. Chargé seulement si le
   navigateur l'exécute ; sans lui la page reste complète et lisible. */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-anim');

  /* accordéon métiers */
  var btns = document.querySelectorAll('.acc-btn');
  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener('click', function () {
      var item = b.closest('.acc-item');
      var open = b.getAttribute('aria-expanded') === 'true';
      Array.prototype.forEach.call(document.querySelectorAll('.acc-item'), function (x) {
        x.classList.remove('open');
        x.querySelector('.acc-btn').setAttribute('aria-expanded', 'false');
      });
      if (!open) { item.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* apparition progressive */
  var fades = document.querySelectorAll('.fade');
  if ('IntersectionObserver' in window && !RM) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    Array.prototype.forEach.call(fades, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(fades, function (el) { el.classList.add('in'); });
  }

  /* barre de progression + révélation du bâtiment */
  var prog = document.getElementById('prog');
  var sec = document.getElementById('revele');
  var frame = document.getElementById('frame');
  var steps = document.querySelectorAll('#rsteps li');
  var ticking = false;

  function onScroll() {
    var h = document.documentElement;
    if (prog) {
      var max = h.scrollHeight - h.clientHeight;
      prog.style.transform = 'scaleX(' + (max > 0 ? h.scrollTop / max : 0) + ')';
    }
    if (!RM && sec && frame) {
      var r = sec.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height * 0.75)));
      frame.style.setProperty('--cut', (100 - p * 100).toFixed(1) + '%');
      var k = Math.min(steps.length - 1, Math.floor(p * steps.length));
      Array.prototype.forEach.call(steps, function (li, i) {
        li.classList.toggle('on', p > 0.02 && i <= k);
      });
    }
    ticking = false;
  }

  addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
})();
