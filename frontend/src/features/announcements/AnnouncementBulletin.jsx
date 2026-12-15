import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import AnnouncementList from './AnnouncementList';

// Dashboard bulletin (RA-05, S1-47): current announcements on every user's dashboard.
export default function AnnouncementBulletin() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    api
      .get('/announcements')
      .then((d) => setItems(d.announcements))
      .catch(() => setItems([]));
  }, []);
  if (!items) return <p className="text-sm text-slate-600">Loading…</p>;
  return (
    <>
      <AnnouncementList items={items.slice(0, 3)} />
      <Link to="/announcements" className="mt-3 inline-block text-sm font-medium text-brand-700 underline">
        All announcements{items.length > 3 ? ` (${items.length})` : ''}
      </Link>
    </>
  );
}
