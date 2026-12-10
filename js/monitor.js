// ============================================================================
//  CRASH REPORTS (Sentry): errors from players' devices reach the team, with
//  the game version and the device's connection, and nothing about the player.
//
//  Only in the published build, and only when it was built with SENTRY_DSN
//  (tools/build.mjs writes window.MONATE_SENTRY into the page and loads this
//  file just before the game script). Opening index.html from the source
//  folder never loads it, so local play sends nothing.
//
//  This file is tiny. The Sentry SDK (tools/sentry-sdk.mjs, built into
//  js/sentry-sdk.<hash>.js) downloads on its own after the game has loaded, so
//  it never slows the start. Errors before then wait here and are sent once it
//  is ready. Errors the game catches and logs (console.error with an Error,
//  e.g. a frame that fails in the main loop) are reported too.
// ============================================================================

(function () {
  var cfg = window.MONATE_SENTRY;
  if (!cfg || !cfg.dsn || !cfg.sdk || navigator.webdriver) return;
  if (/[?&]nosentry\b/.test(location.search)) return;

  var queue = [];
  var send = null;

  function report(error, handled) {
    if (send) send(error, handled);
    else if (queue.length < 10) queue.push([error, handled]);
  }
  window.MONATE_REPORT = report;

  // until the SDK arrives (it then catches these itself)
  function onError(e) { report(e.error || e.message, false); }
  function onRejection(e) { report(e.reason, false); }
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);

  // errors the game catches and logs, so a frame that fails is not lost
  var consoleError = console.error;
  console.error = function () {
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i] instanceof Error) { report(arguments[i], true); break; }
    }
    return consoleError.apply(console, arguments);
  };

  function load() {
    var s = document.createElement('script');
    s.src = cfg.sdk;
    s.async = true;
    s.onload = function () {
      if (!window.MonateSentrySDK) return;
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      send = window.MonateSentrySDK.start(cfg);
      var waiting = queue;
      queue = [];
      waiting.forEach(function (q) { send(q[0], q[1]); });
    };
    // no signal: try again when it comes back (the waiting errors stay here)
    s.onerror = function () {
      s.remove();
      window.addEventListener('online', load, { once: true });
    };
    document.head.appendChild(s);
  }
  function later() { setTimeout(load, 1500); }
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
})();
