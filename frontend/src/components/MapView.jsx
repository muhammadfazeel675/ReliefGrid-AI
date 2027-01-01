import { lazy, Suspense } from 'react';

const LeafletMap = lazy(() => import('./LeafletMap'));

// markers: [{ id, lat, lng, color?, letter?, name?, tooltip?, popup? }]
export default function MapView(props) {
  return (
    <Suspense
      fallback={
        <div role="status" className={`flex items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-sm text-slate-600 ${props.className || 'h-72'}`}>
          Loading map…
        </div>
      }
    >
      <LeafletMap {...props} />
    </Suspense>
  );
}
