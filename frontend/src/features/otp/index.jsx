import OtpPage from './OtpPage';

export default {
  id: 'otp',
  routes: [{ path: '/login/verify', element: <OtpPage />, public: true }],
};
