/**
 * Relief — la couche de mouvement du site.
 *
 * Elle ne charge aucune image et n'ajoute aucune librairie : elle ne fait que
 * transformer, au défilement, des éléments déjà présents dans la page. Tout
 * passe par `transform` et `opacity`, les deux seules propriétés que le
 * navigateur anime sur le processeur graphique — d'où un coût proche de zéro
 * sur un téléphone d'entrée de gamme, qui est la cible réelle ici.
 *
 * Le module est volontairement indépendant de React : il lit le DOM et écrit
 * des styles en ligne. Inertia remplace le contenu à chaque navigation sans
 * remonter le Layout, d'où `scanRelief()`, que le Layout rappelle à chaque
 * changement d'URL. Les inclinaisons de cartes passent par un écouteur unique
 * posé sur le document, donc elles survivent aux re-rendus de React sans qu'on
 * ait à réattacher quoi que ce soit.
 *
 * Si le visiteur a demandé moins d'animations, rien ne s'applique et les
 * styles déjà posés sont effacés : la page reste exactement celle d'avant.
 */

const HERO = '.f-relief-hero';
const CARD = '.f-relief-card';
const PARALLAX = '.f-relief-par';
const TILE = '.f-relief-tile';

let hero = null;
let heroSection = null;
let cards = [];
let parallax = [];
let started = false;
let queued = false;
let lastTile = null;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const reduced = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const hoverable = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover)').matches;

function clear(el) {
    if (!el) return;
    el.style.transform = '';
    el.style.opacity = '';
}

/** Remet la page à plat : utilisé si le visiteur refuse les animations. */
function clearAll() {
    clear(hero);
    cards.forEach(clear);
    parallax.forEach(clear);
}

function paint() {
    queued = false;
    const vh = window.innerHeight || 1;

    /* Le hero : le plan est légèrement incliné au repos, puis se redresse et
       recule à mesure qu'on quitte la section. L'échelle ne descend jamais
       sous 1,04 — en deçà, la rotation laisserait voir le bord de l'image. */
    if (hero && heroSection) {
        const r = heroSection.getBoundingClientRect();
        const p = clamp(-r.top / (r.height || 1), 0, 1);
        const rot = (6 * (1 - p)).toFixed(2);
        const sc = (1.12 - 0.08 * p).toFixed(4);
        const ty = (p * 5).toFixed(2);
        hero.style.transform = `translateY(${ty}%) rotateX(${rot}deg) scale(${sc})`;
    }

    /* Les visuels de section pivotent vers le lecteur en entrant dans l'écran
       et se posent à plat une fois centrés. */
    cards.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const p = clamp((vh - r.top) / (vh + r.height || 1), 0, 1);
        const ry = (9 * (1 - p) - 1.5).toFixed(2);
        const rx = (-4 * (1 - p)).toFixed(2);
        el.style.transform = `rotateY(${ry}deg) rotateX(${rx}deg)`;
    });

    /* Parallaxe lent sur les images de bandeau. */
    parallax.forEach((el) => {
        const box = el.parentElement;
        if (!box) return;
        const r = box.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const p = clamp((vh - r.top) / (vh + r.height || 1), 0, 1);
        el.style.transform = `translateY(${((p - 0.5) * 7).toFixed(2)}%) scale(1.08)`;
    });
}

function onScroll() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(paint);
}

/* ---- inclinaison des cartes, par délégation ---- */

function resetTile(el) {
    el.style.transform = '';
    const im = el.querySelector('img');
    if (im) im.style.transform = '';
}

function tiltTile(el, x, y) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = (x - r.left) / r.width;
    const py = (y - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateY(${((px - 0.5) * 7).toFixed(2)}deg) rotateX(${((0.5 - py) * 6).toFixed(2)}deg) translateZ(6px)`;
    const im = el.querySelector('img');
    if (im) im.style.transform = `scale(1.06) translate(${((px - 0.5) * -8).toFixed(1)}px, ${((py - 0.5) * -6).toFixed(1)}px)`;
    el.style.setProperty('--rx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--ry', `${(py * 100).toFixed(1)}%`);
}

function onPointerMove(e) {
    const t = e.target instanceof Element ? e.target.closest(TILE) : null;
    if (t !== lastTile) {
        if (lastTile) resetTile(lastTile);
        lastTile = t;
    }
    if (t) tiltTile(t, e.clientX, e.clientY);
}

function onPointerLeaveWindow() {
    if (lastTile) resetTile(lastTile);
    lastTile = null;
}

/** (Re)collecte les éléments de la page courante. À rappeler après navigation. */
export function scanRelief() {
    if (typeof document === 'undefined') return;

    hero = document.querySelector(HERO);
    heroSection = hero ? hero.closest('.f-hero') : null;
    cards = Array.prototype.slice.call(document.querySelectorAll(CARD));
    parallax = Array.prototype.slice.call(document.querySelectorAll(PARALLAX));

    if (reduced()) {
        clearAll();
        return;
    }
    paint();
}

/** À appeler une seule fois, au montage du Layout. */
export function startRelief() {
    if (started || typeof window === 'undefined') return;
    started = true;

    scanRelief();
    if (reduced()) return;

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    /* L'inclinaison ne concerne que les appareils à curseur : sur écran
       tactile, un pointermove est presque toujours un début de défilement, et
       la carte se mettrait à pencher pendant qu'on fait défiler la page. */
    if (hoverable()) {
        document.addEventListener('pointermove', onPointerMove, { passive: true });
        document.addEventListener('pointerleave', onPointerLeaveWindow);
        window.addEventListener('blur', onPointerLeaveWindow);
    }
}
