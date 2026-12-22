/*
 * Settings of this clinic's site.
 * publishableKey: the sb_publishable_... key (the same SUPABASE_KEY as in the app's local.properties).
 * It is meant to be public: it can only call what the database allows for visitors (appointment_card).
 * NEVER put the secret key (sb_secret_...) or the database password here.
 */
window.DENTASYS = {
  supabaseUrl: "https://oiauhneutiybjpqniiqx.supabase.co",
  publishableKey: "sb_publishable_mI-NtDoctwj9gK0u9xlquw_UiC-BpOg",
  timeZone: "Asia/Gaza",
  turnstileSiteKey: "0x4AAAAAAG80m70w5PyozkPV",
  clinic: {
    name: "Pure Dental",
    phone: "0597837958",
    whatsapp: "970597837958",
    address: "النصيرات - الشارع العام - مقابل مول أبو دلال"
  }
};
