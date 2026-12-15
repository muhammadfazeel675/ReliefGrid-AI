import LoginPage from './LoginPage';

export default {
  id: 'auth',
  routes: [{ path: '/login', element: <LoginPage />, public: true }],
};
