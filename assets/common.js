/* Clinic name, address, contact buttons and the "my appointment" link: shared by every page. */
(function () {
  "use strict";

  var clinic = window.DENTASYS.clinic;

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setLink(id, href) {
    var el = document.getElementById(id);
    if (el) el.href = href;
  }

  setText("clinic-name", clinic.name);
  setText("clinic-address", clinic.address);
  setText("clinic-phone", clinic.phone);
  setLink("call", "tel:" + clinic.phone);
  setLink("whatsapp", "https://wa.me/" + clinic.whatsapp);

  // Back to the patient's own appointment card, if this phone opened one that has not ended yet (see card.js)
  var mine = document.getElementById("my-appointment");
  if (mine) {
    try {
      var saved = JSON.parse(localStorage.getItem("dentasys.myAppointment") || "null");
      if (saved && /^[0-9a-f]{32}$/.test(saved.t) && Date.parse(saved.until) > Date.now()) {
        mine.href = mine.getAttribute("data-base") + "?t=" + saved.t;
        mine.hidden = false;
      }
    } catch (e) { /* storage not available */ }
  }
})();
