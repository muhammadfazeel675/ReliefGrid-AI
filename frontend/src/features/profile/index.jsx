import ProfilePage from './ProfilePage';

export default {
  id: 'profile',
  routes: [{ path: '/profile', element: <ProfilePage /> }],
  nav: [{ to: '/profile', label: 'My profile', section: 'Account', order: 80 }],
};
