// Wächter: Startet die Seite nicht, zum Beispiel weil mitten in einem Update alte und neue Dateien zusammenkamen,
// werden alle Dateien frisch geholt. Klappt auch das nicht, gibt es statt eines leeren Bildschirms einen Knopf.
(function () {
  var app = document.getElementById('app'), broken = false, t;
  function ask(text) {
    if (window.__up) return; app.textContent = '';
    var box = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button');
    box.className = 'splash stuck'; p.textContent = text; b.className = 'btn main'; b.textContent = 'Nochmal laden'; b.onclick = function () { b.disabled = true; repair(); }; box.append(p, b); app.append(box);
  }
  function repair() {
    var all = performance.getEntriesByType('resource').map(function (e) { return e.name; }).filter(function (n) { return n.indexOf(location.origin) === 0 && /\.(js|css)$/.test(n); });
    var drop = window.caches ? caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('revanche-') === 0; }).map(function (n) { return caches.delete(n); })); }) : Promise.resolve();
    drop.catch(function () {}).then(function () { return Promise.all(all.map(function (n) { return fetch(n, { cache: 'reload' }).catch(function () {}); })); }).then(function () { location.reload(); });
  }
  function fail() {
    if (broken || window.__up) return; broken = true; clearTimeout(t); var old = 0;
    try { old = +sessionStorage.getItem('wirzwei:hilfe'); sessionStorage.setItem('wirzwei:hilfe', Date.now()); } catch (e) { old = Date.now(); }
    if (navigator.onLine !== false && Date.now() - old > 60000) repair(); else ask(navigator.onLine === false ? 'Keine Internetverbindung.' : 'Die Seite konnte nicht geladen werden.');
  }
  addEventListener('error', function (e) { if (!window.__up) { if (e.target && e.target.tagName === 'LINK' && e.target.rel !== 'stylesheet') return; fail(); } }, true);
  t = setTimeout(function () { if (!window.__up) ask('Das dauert ungewöhnlich lange.'); }, 20000);
})();
