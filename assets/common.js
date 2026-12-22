/* Clinic name, address and contact buttons: shared by every page. */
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
  setLink("maps", clinic.mapsUrl);
})();
