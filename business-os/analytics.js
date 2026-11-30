/* ============================================================
   Analytics — Google Analytics 4
   ------------------------------------------------------------
   Loaded with `defer` from <head>. Deferred scripts execute in
   document order, so this always runs BEFORE app.js — which
   matters: app.js strips utm_* / gclid / fbclid from the URL
   for SEO, so gtag has to read the campaign parameters first.
   Load it later and every ad click is attributed as "direct".

   This file is a deliberate no-op until a real Measurement ID
   is set below: no network requests, no console noise, nothing
   to clean up. `gtag()` and `trackEvent()` are defined either
   way so app.js can fire events unconditionally.

   Note for the CSP in deploy/nginx/landing.conf.template: this file is served
   from our own origin (script-src 'self'); only the remote
   gtag.js needs googletagmanager.com allowlisted.
   ============================================================ */
(function () {
  'use strict';

  // ─── Replace with the Measurement ID from your GA4 web data stream ───
  var GA_ID = 'G-XXXXXXXXXX';

  var PLACEHOLDER = 'G-XXXXXXXXXX';
  var enabled = !!GA_ID && GA_ID !== PLACEHOLDER && /^G-[A-Z0-9]+$/.test(GA_ID);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };

  /**
   * Fire an analytics event. Safe to call whether or not analytics is
   * configured, loaded, or blocked — a large share of Iranian traffic never
   * reaches googletagmanager.com, and nothing here may break the page.
   */
  window.trackEvent = function (name, params) {
    if (!enabled) return;
    try { window.gtag('event', name, params || {}); } catch (e) { /* never break the page */ }
  };

  if (!enabled) return;

  window.gtag('js', new Date());
  window.gtag('config', GA_ID, {
    anonymize_ip: true,
    // The page title/location are read now, before app.js rewrites the URL.
    page_location: window.location.href,
  });

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);
})();
