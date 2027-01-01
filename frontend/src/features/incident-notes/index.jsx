import NotesPanel from './NotesPanel';

export default {
  id: 'incident-notes',
  incidentPanels: [{ id: 'notes', title: 'Notes', slot: 'tab', order: 10, Component: NotesPanel }],
};
