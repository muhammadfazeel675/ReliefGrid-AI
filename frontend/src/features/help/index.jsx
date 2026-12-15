import HelpPage from './HelpPage';

export default {
  id: 'help',
  routes: [{ path: '/help', element: <HelpPage /> }],
  nav: [{ to: '/help', label: 'Help', section: 'Support', order: 90 }],
};
