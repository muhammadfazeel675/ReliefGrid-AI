# Cross-browser testing (NFR-04, S1-45)

Target: latest stable Chrome, Firefox, Edge and Safari, at 1024px wide and above.

The build targets Chrome/Edge 109, Firefox 115 and Safari 15.4 (`frontend/vite.config.js`),
and the portal uses only standard APIs: `fetch`, `sessionStorage`/`localStorage`,
`crypto`-free UI code, CSS grid and `:focus-visible`.

## Browser-specific APIs and fallbacks

| Feature | Fallback |
|---|---|
| `<input type="date">` (announcement expiry, audit filters) | Safari and Firefox show their own picker; typing `YYYY-MM-DD` also works and the server validates the date |
| `autocomplete="one-time-code"` on the OTP field | only Safari offers the code from email; other browsers ignore it and the user types the code |
| `:focus-visible` | supported by all four; there is no mouse-only focus style to fall back from |

## Checklist per browser

| Check | Chrome | Firefox | Edge | Safari |
|---|---|---|---|---|
| Login, OTP, dashboard redirect | | | | |
| Verification link and password rules | | | | |
| Forgot / reset password | | | | |
| Accounts table: sort, filter, pages | | | | |
| Audit log filters and CSV download | | | | |
| Announcements: post, archive | | | | |
| Inactivity warning and logout | | | | |
| Layout at 1024px, 1280px, 1920px | | | | |
| Keyboard only: tab order and visible focus | | | | |

Fill in ✔ or the issue found, with the browser version, after each test run.
