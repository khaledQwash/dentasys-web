# DentaSys web

Static pages for the clinic, served with GitHub Pages.

| Page | What it shows |
|------|---------------|
| `/` | Welcome page: services, contact buttons and a link to the booking form |
| `/book/` | Booking request form |
| `/a/?t=<token>` | One appointment card with a countdown (opened from the QR code or the WhatsApp link) |

The form sends requests to the Edge Function `booking-request` (it checks the data and the limits).
The appointment page calls one database function, `appointment_card(token)`.
It returns the patient's first name, the doctor, the time and the status of that appointment only.

## Setup

1. Put the clinic details and the Supabase **publishable** key (`sb_publishable_...`) in `assets/config.js`.
   Never put the secret key (`sb_secret_...`) here.
2. Optional: Cloudflare Turnstile. Put the site key in `config.js` as `turnstileSiteKey`
   and the secret key in Supabase (Edge Functions → Secrets → `TURNSTILE_SECRET_KEY`).
3. Settings → Pages → Deploy from a branch → `main` / root.

Icons: Material Symbols (Apache 2.0). Font: Tajawal (SIL Open Font License).
