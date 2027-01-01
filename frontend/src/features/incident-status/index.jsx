import StatusPanel from './StatusPanel';

export default {
  id: 'incident-status',
  incidentPanels: [{ id: 'status', slot: 'side', order: 10, Component: StatusPanel }],
};
