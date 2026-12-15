import AnnouncementBulletin from './AnnouncementBulletin';
import AnnouncementsPage from './AnnouncementsPage';

export default {
  id: 'announcements',
  routes: [{ path: '/announcements', element: <AnnouncementsPage /> }],
  nav: [{ to: '/announcements', label: 'Announcements', section: 'Overview', order: 5 }],
  widgets: [{ id: 'announcements', title: 'Announcements', order: 5, Component: AnnouncementBulletin }],
};
