// Feature registry (NFR-07). Every folder in src/features with an index.jsx is picked up here:
//   export default { id, routes: [...], nav: [...], widgets: [...], incidentPanels: [...] }
// routes:  { path, element, roles?, public? }   roles: array of role ids, or omitted for any logged-in user
// nav:     { to, label, section, roles?, order? }
// widgets: { id, title, roles?, order?, Component } shown on the dashboard
// incidentPanels: { id, title?, slot: 'tab' | 'side', roles?, order?, Component } shown on the incident
//          record; Component receives { incident, reload }
const modules = import.meta.glob('./*/index.jsx', { eager: true });

export const features = Object.values(modules)
  .map((m) => m.default)
  .filter(Boolean);

export const routes = features.flatMap((f) => f.routes || []);
export const navItems = features.flatMap((f) => f.nav || []).sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
export const incidentPanels = features.flatMap((f) => f.incidentPanels || []).sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
export const widgets = features.flatMap((f) => f.widgets || []).sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
