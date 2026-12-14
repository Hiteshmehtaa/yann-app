import { navigationRef } from './navigationRef';

/** Open the screen a guide notification (type `guide_*`) is about. */
export function openGuideNotification(data: { type?: unknown; requestId?: unknown; audience?: unknown }) {
  if (typeof data.type !== 'string' || !data.type.startsWith('guide_') || !navigationRef.isReady()) return false;

  const navigate = (navigationRef as any).navigate;
  const requestId = typeof data.requestId === 'string' ? data.requestId : undefined;

  if (data.audience === 'guide') {
    // A reassigned booking is no longer theirs to open
    if (requestId && data.type !== 'guide_assignment_removed') navigate('GuideBookingDetail', { bookingId: requestId });
    else navigate('GuideDashboard');
  } else if (requestId) {
    navigate('GuideRequestDetail', { requestId });
  } else {
    navigate('GuideRequests');
  }
  return true;
}
