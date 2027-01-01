import PublicRequestPage from './PublicRequestPage';

export default {
  id: 'public-request',
  routes: [{ path: '/request-help', element: <PublicRequestPage />, public: true }],
};
