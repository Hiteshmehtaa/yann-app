import React, { useState } from 'react';
import { Image, Linking, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import type { MyGuideRequest } from '../../types/guide';
import {
  Body,
  Card,
  DetailRow,
  ErrorView,
  GuideScreen,
  Loading,
  Muted,
  Notice,
  ReasonModal,
  RequestBadge,
  SignInRequired,
  Title,
  durationText,
  formatDateTime,
  formatTripDate,
  labelFor,
  labelsFor,
} from './ui';
import { useGuideResource } from './useGuideResource';

const statusNotice = (request: MyGuideRequest) => {
  switch (request.status) {
    case 'pending_assignment':
      return <Notice tone="warning">We have your request. Our team is finding a guide — nothing is confirmed yet.</Notice>;
    case 'assigned':
      return <Notice tone="success">Your guide is confirmed for this trip.</Notice>;
    case 'completed':
      return <Notice>This trip is completed. Thank you for travelling with us.</Notice>;
    case 'rejected':
      return <Notice tone="error">{`We could not fulfil this request.${request.rejectionReason ? ` Reason: ${request.rejectionReason}` : ''}`}</Notice>;
    default:
      return <Notice tone="error">{`This request was cancelled.${request.cancellationReason ? ` Reason: ${request.cancellationReason}` : ''}`}</Notice>;
  }
};

export const GuideRequestDetailScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation, route }) => {
  const requestId = (route.params as any).requestId as string;
  const { isAuthenticated } = useAuth();
  const { payload, error, loading, reload, setPayload } = useGuideResource(
    isAuthenticated ? `request:${requestId}` : null,
    () => apiService.getGuideRequest(requestId)
  );
  const options = useGuideResource('guide-options', () => apiService.getGuideOptions());
  const [cancelling, setCancelling] = useState(false);

  const request = payload?.data;
  const lists = options.payload?.data;
  const guide = request?.guide;

  return (
    <GuideScreen navigation={navigation} title="Guide request" refreshing={loading && !!request} onRefresh={reload}>
      {!isAuthenticated ? (
        <SignInRequired navigation={navigation} message="Sign in to see this request." />
      ) : loading && !request ? (
        <Loading />
      ) : !request ? (
        <ErrorView message={error?.message} onRetry={reload} />
      ) : (
        <>
          {error ? <Notice tone="warning">Could not refresh: {error.message}</Notice> : null}
          <Card>
            <Title>{`${request.destination.name} · ${formatTripDate(request.requestedDate)}`}</Title>
            <RequestBadge status={request.status} label={request.statusLabel} />
          </Card>
          {statusNotice(request)}

          {guide ? (
            <Card>
              <Muted>Your guide</Muted>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                {guide.photo ? <Image source={{ uri: guide.photo }} style={{ width: 64, height: 64, borderRadius: 16 }} /> : null}
                <View style={{ flex: 1 }}>
                  <Title>{guide.displayName}</Title>
                  <Muted>{`${guide.yearsOfExperience ?? 0} years of guiding${guide.verified ? ' · Identity verified' : ''}`}</Muted>
                </View>
              </View>
              <Body>{guide.bio}</Body>
              <DetailRow label="Languages" value={labelsFor(lists?.languages, guide.languages)} />
              <DetailRow label="Specialities" value={labelsFor(lists?.specialities, guide.specialities)} />
              <DetailRow
                label="Indicative price"
                value={guide.pricing?.map((p) => `₹${p.amount.toLocaleString('en-IN')} ${labelFor(lists?.pricingUnits, p.unit)}`).join(' · ')}
              />
              {guide.phone ? (
                <Button title={`Call ${guide.phone}`} size="medium" onPress={() => Linking.openURL(`tel:${guide.phone}`)} />
              ) : guide.contactRevealsAt ? (
                <Muted>{`Phone number unlocks on ${formatDateTime(guide.contactRevealsAt)}.`}</Muted>
              ) : null}
            </Card>
          ) : null}

          <Card>
            <Title>Request details</Title>
            <DetailRow label="Reference" value={request.reference} />
            <DetailRow label="Sent on" value={formatDateTime(request.createdAt)} />
            <DetailRow label="Tour type" value={labelFor(lists?.serviceTypes, request.serviceType)} />
            <DetailRow label="Time" value={request.startTime || labelFor(lists?.timeWindows, request.timeWindow)} />
            <DetailRow label="Duration" value={durationText(request)} />
            <DetailRow label="People" value={String(request.groupSize)} />
            <DetailRow label="Preferred language" value={labelFor(lists?.languages, request.preferredLanguage)} />
            <DetailRow label="Interests" value={labelsFor(lists?.specialities, request.specialInterests)} />
            <DetailRow label="Accessibility needs" value={request.accessibilityNeeds} />
            <DetailRow label="Notes" value={request.notes} />
            <DetailRow label="Contact" value={`${request.contact.name} · ${request.contact.phone}`} />
            <DetailRow label="Price shown when you asked" value={request.quote?.label} />
          </Card>

          {request.canCancel ? <Button title="Cancel request" variant="outline" onPress={() => setCancelling(true)} /> : null}
          <ReasonModal
            visible={cancelling}
            title="Cancel this request?"
            message="Your guide, if assigned, will be told."
            confirmLabel="Cancel request"
            onClose={() => setCancelling(false)}
            onConfirm={async (reason) => setPayload(await apiService.cancelGuideRequest(requestId, reason))}
          />
        </>
      )}
    </GuideScreen>
  );
};
