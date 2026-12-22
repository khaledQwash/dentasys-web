/*
 * Booking request form (home page).
 * Sends the request to the Edge Function "booking-request"; the clinic then contacts the patient on WhatsApp.
 * Turnstile is used only when config.js has a turnstileSiteKey.
 */
(function () {
  "use strict";

  var cfg = window.DENTASYS;
  var DAYS_AHEAD = 30;                     // same limit as the database
  var MOBILE = /^(970|972)5\d{8}$/;
  var siteKey = cfg.turnstileSiteKey || "";
  var turnstileToken = "";
  var turnstileWidget = null;
  var sending = false;

  function el(id) {
    return document.getElementById(id);
  }

  /** Same rule as the app (PhoneUtils) and the database (phone_to_intl). */
  function toIntl(phone) {
    var trimmed = (phone || "").trim();
    var d = trimmed
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/\D/g, "");
    if (trimmed.charAt(0) === "+" || d.indexOf("00") === 0) {
      if (d.indexOf("00") === 0) d = d.substring(2);
      return /^[1-9]\d{7,14}$/.test(d) ? d : null;
    }
    if (/^(970|972)\d{9}$/.test(d)) return d;
    if (/^05\d{8}$/.test(d)) {
      var op = d.charAt(2);
      return (op === "9" || op === "6" ? "970" : "972") + d.substring(1);
    }
    return null;
  }

  // ---------- Days: today .. today + 30 in the clinic's time zone ----------
  function fillDays() {
    var todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: cfg.timeZone }).format(new Date());
    var parts = todayKey.split("-");
    var base = Date.UTC(+parts[0], +parts[1] - 1, +parts[2], 12);
    var label = new Intl.DateTimeFormat("ar-u-nu-latn", {
      timeZone: "UTC", weekday: "long", day: "numeric", month: "long"
    });
    var select = el("day");
    for (var i = 0; i <= DAYS_AHEAD; i++) {
      var date = new Date(base + i * 86400000);
      var option = document.createElement("option");
      option.value = date.toISOString().substring(0, 10);
      var text = label.format(date);
      if (i === 0) text = "اليوم - " + text;
      if (i === 1) text = "غداً - " + text;
      option.textContent = text;
      select.appendChild(option);
    }
    select.selectedIndex = 1;
  }

  // ---------- Errors ----------
  function fieldError(id, message) {
    var e = el(id + "-error");
    e.textContent = message || "";
    e.hidden = !message;
    el(id).classList.toggle("invalid", !!message);
  }

  function formError(message) {
    el("form-error").textContent = message || "";
    el("form-error").hidden = !message;
  }

  function checkName() {
    var name = el("full-name").value.trim().replace(/\s+/g, " ");
    fieldError("full-name", name.length < 3 ? "اكتب الاسم الكامل (3 أحرف على الأقل)." : "");
    return name.length < 3 ? null : name;
  }

  function checkPhone() {
    var phone = toIntl(el("phone").value);
    var ok = !!phone && MOBILE.test(phone);
    fieldError("phone", ok ? "" : "اكتب رقم جوال عليه واتساب، مثل 0599123456.");
    return ok ? phone : null;
  }

  function validate() {
    var name = checkName();
    var phone = checkPhone();
    return name && phone ? { name: name, phone: phone } : null;
  }

  // ---------- Turnstile (optional) ----------
  function setupTurnstile() {
    if (!siteKey) return;
    var script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = function () {
      el("turnstile").hidden = false;
      turnstileWidget = window.turnstile.render("#turnstile", {
        sitekey: siteKey,
        language: "ar",
        callback: function (token) { turnstileToken = token; },
        "expired-callback": function () { turnstileToken = ""; },
        "error-callback": function () { turnstileToken = ""; }
      });
    };
    document.head.appendChild(script);
  }

  function resetTurnstile() {
    turnstileToken = "";
    if (turnstileWidget !== null && window.turnstile) window.turnstile.reset(turnstileWidget);
  }

  // ---------- Send ----------
  var MESSAGES = {
    invalid_input: "تأكد من البيانات ثم أعد الإرسال.",
    too_many_for_phone: "لديك طلبان قيد المراجعة بهذا الرقم، سنتواصل معك قريباً.",
    busy: "يوجد ضغط على الطلبات الآن. حاول بعد قليل أو اتصل بالعيادة.",
    captcha_failed: "لم نتمكن من التحقق. أعد المحاولة."
  };

  function setSending(on) {
    sending = on;
    el("submit").disabled = on;
    el("submit").textContent = on ? "جارٍ الإرسال…" : "إرسال الطلب";
  }

  function send(event) {
    event.preventDefault();
    if (sending) return;
    formError("");
    var data = validate();
    if (!data) return;
    if (siteKey && !turnstileToken) {
      formError("انتظر حتى يكتمل التحقق ثم أعد الإرسال.");
      return;
    }

    var period = document.querySelector("input[name=period]:checked");
    var body = {
      full_name: data.name,
      phone: data.phone,
      preferred_day: el("day").value,
      period: period ? period.value : "MORNING",
      reason: el("reason").value.trim(),
      website: el("website").value,
      turnstile_token: turnstileToken
    };

    setSending(true);
    fetch(cfg.supabaseUrl + "/functions/v1/booking-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (json) {
          return { ok: response.ok, json: json };
        });
      })
      .then(function (result) {
        setSending(false);
        if (result.ok) {
          el("done-phone").textContent = el("phone").value.trim();
          el("form-card").hidden = true;
          el("done-card").hidden = false;
          window.scrollTo(0, 0);
          return;
        }
        resetTurnstile();
        formError(MESSAGES[result.json.error] || "حدث خطأ، حاول مرة أخرى أو اتصل بالعيادة.");
      })
      .catch(function () {
        setSending(false);
        resetTurnstile();
        formError("تعذّر الإرسال. تحقق من اتصالك بالإنترنت ثم أعد المحاولة.");
      });
  }

  function again() {
    el("booking-form").reset();
    el("day").selectedIndex = 1;
    fieldError("full-name", "");
    fieldError("phone", "");
    resetTurnstile();
    el("done-card").hidden = true;
    el("form-card").hidden = false;
  }

  document.title = "طلب موعد - " + cfg.clinic.name;
  fillDays();
  setupTurnstile();
  el("booking-form").addEventListener("submit", send);
  el("again").addEventListener("click", again);
  // While typing, clear an error as soon as the field becomes valid (no checks on blur,
  // so the form does not jump under the finger)
  el("full-name").addEventListener("input", function () {
    if (el("full-name").classList.contains("invalid")) checkName();
  });
  el("phone").addEventListener("input", function () {
    if (el("phone").classList.contains("invalid")) checkPhone();
  });
})();
