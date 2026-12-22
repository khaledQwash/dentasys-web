# DentaSys web

Static pages for the clinic, served with GitHub Pages.

| Page | What it shows |
|------|---------------|
| `/` | Clinic name, address and contact buttons |
| `/a/?t=<token>` | One appointment card with a countdown (opened from the QR code or the WhatsApp link) |

The appointment page calls one database function, `appointment_card(token)`.
It returns the patient's first name, the doctor, the time and the status of that appointment only.

## Setup

1. Put the clinic details and the Supabase **publishable** key (`sb_publishable_...`) in `assets/config.js`.
   Never put the secret key (`sb_secret_...`) here.
2. Settings → Pages → Deploy from a branch → `main` / root.

Icons: Material Symbols (Apache 2.0). Font: Tajawal (SIL Open Font License).
