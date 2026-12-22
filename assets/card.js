/*
 * Appointment card: /a/?t=<token>
 * Reads one appointment with the public appointment_card(token) function and shows a countdown.
 * The page never sees the patient's full name, phone or medical data.
 */
(function () {
  "use strict";

  var cfg = window.DENTASYS;
  var TOKEN_PATTERN = /^[0-9a-f]{32}$/;
  var SAVED_KEY = "dentasys.myAppointment";   // read by common.js for the "my appointment" link
  var LOCALE = "ar-u-nu-latn";            // Arabic names, Latin digits (like the app)
  var REFRESH_MS = 60 * 1000;             // pick up a cancellation or a new time

  var dateFormat = new Intl.DateTimeFormat(LOCALE, {
    timeZone: cfg.timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  var timeFormat = new Intl.DateTimeFormat(LOCALE, {
    timeZone: cfg.timeZone, hour: "2-digit", minute: "2-digit", hour12: true
  });
  var dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: cfg.timeZone });

  var token = new URLSearchParams(window.location.search).get("t") || "";
  var card = null;          // last good answer
  var loadedOnce = false;
  var clockOffset = 0;      // server time - device time, so a wrong phone clock does not matter
  var ticking = null;

  function el(id) {
    return document.getElementById(id);
  }

  function show(state) {
    var sections = document.querySelectorAll("[data-state]");
    for (var i = 0; i < sections.length; i++) {
      sections[i].hidden = sections[i].getAttribute("data-state") !== state;
    }
  }

  function now() {
    return Date.now() + clockOffset;
  }

  function doctorLabel(name) {
    var n = (name || "").trim();
    if (!n) return "";
    return /^(د\.|د |دكتور|الدكتور|Dr)/i.test(n) ? n : "د. " + n;
  }

  function twoDigits(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function load() {
    fetch(cfg.supabaseUrl + "/rest/v1/rpc/appointment_card", {
      method: "POST",
      headers: { "apikey": cfg.publishableKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_token: token }),
      cache: "no-store"
    })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(render)
      .catch(function () {
        // Keep showing the last answer if only a refresh failed
        if (!loadedOnce) show("error");
      });
  }

  /** Remember this card on this phone until the appointment ends, so the clinic pages can link back to it. */
  function remember(until) {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify({ t: token, until: until }));
    } catch (e) { /* storage not available */ }
  }

  function forget() {
    try {
      var saved = JSON.parse(localStorage.getItem(SAVED_KEY) || "null");
      if (saved && saved.t === token) localStorage.removeItem(SAVED_KEY);
    } catch (e) { /* storage not available */ }
  }

  function render(data) {
    loadedOnce = true;
    if (!data) {
      card = null;
      forget();
      show("invalid");
      return;
    }
    if (data.status === "CANCELLED" || data.status === "EXPIRED") {
      card = null;
      forget();
      show(data.status.toLowerCase());
      return;
    }

    card = data;
    if (data.status === "SCHEDULED") remember(data.ends_at);
    else forget();
    clockOffset = Date.parse(data.server_time) - Date.now();

    var start = Date.parse(data.starts_at);
    el("hello").textContent = data.first_name ? "أهلاً " + data.first_name : "أهلاً بك";
    var doctor = doctorLabel(data.doctor_name);
    el("doctor").textContent = doctor ? "موعدك مع " + doctor : "";
    el("date").textContent = dateFormat.format(start);
    el("time").textContent = timeFormat.format(start);
    el("today-badge").hidden = dayKeyFormat.format(start) !== dayKeyFormat.format(now());

    show("appointment");
    tick();
    if (!ticking) ticking = setInterval(tick, 1000);
  }

  function setNote(text) {
    el("countdown").hidden = true;
    el("status-note").textContent = text;
    el("status-note").hidden = false;
  }

  function tick() {
    if (!card) return;
    var t = now();
    var start = Date.parse(card.starts_at);
    var end = Date.parse(card.ends_at);

    if (card.status === "COMPLETED") {
      setNote("تمت زيارتك. نتمنى لك دوام الصحة.");
      return;
    }
    if (card.status === "NO_SHOW") {
      setNote("لم يُسجَّل حضورك لهذا الموعد. للحجز من جديد تواصل مع العيادة.");
      return;
    }
    if (t >= end) {
      setNote("انتهى وقت هذا الموعد.");
      return;
    }
    if (t >= start) {
      setNote("موعدك الآن، تفضّل إلى العيادة.");
      return;
    }

    var left = Math.floor((start - t) / 1000);
    var days = Math.floor(left / 86400);
    var hours = Math.floor((left % 86400) / 3600);
    var minutes = Math.floor((left % 3600) / 60);
    var seconds = left % 60;

    el("unit-days").hidden = days === 0;
    el("cd-days").textContent = String(days);
    el("cd-hours").textContent = twoDigits(hours);
    el("cd-minutes").textContent = twoDigits(minutes);
    el("cd-seconds").textContent = twoDigits(seconds);
    el("status-note").hidden = true;
    el("countdown").hidden = false;
  }

  document.title = "موعدك في " + cfg.clinic.name;
  el("retry").addEventListener("click", function () {
    show("loading");
    loadedOnce = false;
    load();
  });

  if (!TOKEN_PATTERN.test(token)) {
    show("invalid");
    return;
  }

  load();
  setInterval(function () {
    if (!document.hidden) load();
  }, REFRESH_MS);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) load();
  });
})();
