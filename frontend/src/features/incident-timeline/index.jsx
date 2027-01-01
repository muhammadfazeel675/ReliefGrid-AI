import TimelinePanel from './TimelinePanel';

export default {
  id: 'incident-timeline',
  incidentPanels: [{ id: 'timeline', title: 'Timeline', slot: 'tab', order: 20, Component: TimelinePanel }],
};
