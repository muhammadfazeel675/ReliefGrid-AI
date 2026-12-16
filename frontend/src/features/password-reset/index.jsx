import ForgotPasswordPage from './ForgotPasswordPage';
import ResetPasswordPage from './ResetPasswordPage';

export default {
  id: 'password-reset',
  routes: [
    { path: '/forgot-password', element: <ForgotPasswordPage />, public: true },
    { path: '/reset-password', element: <ResetPasswordPage />, public: true },
  ],
};
