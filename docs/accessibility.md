# Accessibility (UX-02, NFR-05: S1-22, S1-23, S1-43, S1-44)

## Layout and keyboard

- Base layout is a two-column grid (navigation and content) designed for 1024px and up.
- A **Skip to main content** link is the first thing keyboard users reach.
- Every control is a real `button`, `a`, `input` or `select`, so Tab and Shift+Tab reach them
  in reading order; dialogs move focus to their main button.
- `:focus-visible` draws a 3px amber outline on whatever has keyboard focus.

## Screen readers

- `FormField` ties each label to its input, links hints and errors with
  `aria-describedby`, and sets `aria-invalid` and `aria-required`.
- Errors use `role="alert"`; success messages use `role="status"`.
- Tables have captions, `scope="col"` headers and `aria-sort`; filters have labels such as
  "Filter by Name".
- The inactivity warning is an `alertdialog` and its countdown is announced politely.

## Colour

- Status badges, alerts and the password checklist always include text and a symbol, so
  colour is never the only signal.
- Text and background pairs meet WCAG AA (4.5:1 or more):

| Pair | Ratio |
|---|---|
| slate-900 on white (body text) | 17.7:1 |
| slate-600 on white (secondary text) | 7.6:1 |
| white on brand-600 #1d4ed8 (primary buttons) | 6.7:1 |
| green-900 on green-100 (Active badge) | 9.6:1 |
| amber-900 on amber-100 (Pending badge) | 8.1:1 |
| red-900 on red-100 (Suspended badge) | 8.6:1 |
| slate-200 on slate-900 (navigation) | 13.4:1 |
