/* Ashen Vale inside a MapleStory Worlds web view.
   The web view passes mouse clicks to the page but not the keyboard, so the world sends each key
   as a click in a thin strip along the top edge: the strip is cut into SLOTS equal cells, cell 2n
   means "key n went down" and cell 2n+1 "key n came up". Those clicks never reach the game; they
   become the keydown / keyup events the game already listens for.
   The key order below must match AshenValeKeys.mlua in the world. */
(function () {
  var L = 'abcdefghijklmnopqrstuvwxyz', K = [], i;
  for (i = 0; i < 26; i++) K.push([L[i], 'Key' + L[i].toUpperCase()]);
  for (i = 0; i < 10; i++) K.push([String(i), 'Digit' + i]);
  K.push([' ', 'Space'], ['Escape', 'Escape'], ['Tab', 'Tab'], ['Enter', 'Enter'],
    ['ArrowUp', 'ArrowUp'], ['ArrowDown', 'ArrowDown'], ['ArrowLeft', 'ArrowLeft'], ['ArrowRight', 'ArrowRight'],
    ['Shift', 'ShiftLeft']);
  var SLOTS = 96;                       // 48 keys x (down, up); the last three keys are spare
  var DBG = /[?&]dbg=1/.test(location.search), box = null, sent = 0, lastPtr = 0;

  function say(line) {
    if (!DBG) return;
    if (!box) {
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;font:14px monospace;color:#7f7;background:rgba(0,0,0,.75);padding:6px 8px;white-space:pre;pointer-events:none';
      (document.body || document.documentElement).appendChild(box);
    }
    var rows = (box.textContent + '\n' + line).split('\n'); box.textContent = rows.slice(-6).join('\n');
  }
  function inStrip(e) { return e.clientY < Math.max(3, innerHeight * 0.004); }
  function fire(type, k) {
    var target = document.activeElement || document.body || document;
    target.dispatchEvent(new KeyboardEvent(type, { key: k[0], code: k[1], bubbles: true, cancelable: true }));
  }
  function signal(e) {
    var slot = Math.floor(e.clientX / innerWidth * SLOTS), k = K[slot >> 1];
    if (!k) return;
    fire(slot & 1 ? 'keyup' : 'keydown', k); sent++;
    say('world ' + (slot & 1 ? 'up   ' : 'down ') + JSON.stringify(k[0]) + '  #' + sent);
  }
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'contextmenu',
    'pointermove', 'mousemove', 'pointerover', 'mouseover'].forEach(function (type) {
    addEventListener(type, function (e) {
      if (!inStrip(e)) return;
      e.stopImmediatePropagation();
      if (type === 'pointerdown') { lastPtr = performance.now(); signal(e); }
      else if (type === 'mousedown' && performance.now() - lastPtr > 60) signal(e);   // a browser that sends no pointer events
      if (type !== 'pointermove' && type !== 'mousemove' && type !== 'pointerover' && type !== 'mouseover') e.preventDefault();
    }, true);
  });
  // what the page hears straight from a real keyboard, shown only with ?dbg=1
  ['keydown', 'keyup'].forEach(function (type) {
    addEventListener(type, function (e) { if (e.isTrusted) say('real  ' + type + ' key=' + JSON.stringify(e.key) + ' code=' + e.code); }, true);
  });
  if (DBG) addEventListener('DOMContentLoaded', function () { say('bridge ready ' + innerWidth + 'x' + innerHeight); });
})();
