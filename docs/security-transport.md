# Encrypted transport (NFR-02, S1-31, S1-32)

## HTTPS and redirect

- Vercel serves only HTTPS with a managed TLS certificate and redirects HTTP to HTTPS.
- The API also enforces it: in production `backend/src/middleware/global/10-https.js`
  redirects any request whose `x-forwarded-proto` is not `https` (308) and sends
  `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
- `vercel.json` adds the same HSTS header to the portal's static files.

## No sensitive data in plain text

| Data | How it is protected |
|---|---|
| Passwords | sent only over HTTPS in a POST body; stored as bcrypt hashes (12 rounds); never returned by the API |
| Session | JWT in an httpOnly, Secure, SameSite=Strict cookie; page scripts cannot read it |
| Login codes | six digits sent by email; stored only as a SHA-256 hash |
| Verification and reset links | random 256-bit tokens; stored only as SHA-256 hashes; single use; 24-hour expiry |
| SMTP | STARTTLS required on port 587 (`requireTLS`), or TLS on port 465 |
| MongoDB Atlas | `mongodb+srv://` connections use TLS by default |
| Secrets | only in environment variables; `.env` is git-ignored and only `.env.example` is committed |

## How it was checked

1. Opened the deployed site with `http://` and confirmed the redirect to `https://`.
2. In the browser developer tools (Network tab), checked the login, OTP and reset requests:
   every request uses HTTPS and no response contains a password or password hash.
3. Checked the `rg_session` cookie under Application → Cookies: HttpOnly and Secure are set.
4. Checked the `users`, `otpcodes`, `verificationtokens` and `passwordresettokens`
   collections in Atlas: only hashes are stored.
