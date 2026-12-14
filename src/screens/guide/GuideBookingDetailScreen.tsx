import React from 'react';
import { Linking } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import {
  Body,
  Card,
  DetailRow,
  ErrorView,
  GuideScreen,
  Loading,
  Muted,
  Notice,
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

export const GuideBookingDetailScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation, route }) => {
  const bookingId = (route.params as any).bookingId as string;
  const { isAuthenticated } = useAuth();
  const { payload, error, loading, reload } = useGuideResource(
    isAuthenticated ? `booking:${bookingId}` : null,
    () => apiService.getGuideBooking(bookingId)
  );
  const options = useGuideResource('guide-options', () => apiService.getGuideOptions());

  const booking = payload?.data;
  const lists = options.payload?.data;

  return (
    <GuideScreen navigation={navigation} title="Guide booking" refreshing={loading && !!booking} onRefresh={reload}>
      {!isAuthenticated ? (
        <SignInRequired navigation={navigation} message="Sign in with your guide account." />
      ) : loading && !booking ? (
        <Loading />
      ) : !booking ? (
        <ErrorView message={error?.message} onRetry={reload} />
      ) : (
        <>
          {error ? <Notice tone="warning">Could not refresh: {error.message}</Notice> : null}
          <Card>
            <Title>{`${booking.destination.name} · ${formatTripDate(booking.requestedDate)}`}</Title>
            <RequestBadge status={booking.status} label={booking.statusLabel} />
          </Card>
          <Card>
            <Muted>Traveller</Muted>
            <Body>{booking.customerName}</Body>
            {booking.customerPhone ? (
              <Button title={`Call ${booking.customerPhone}`} size="medium" onPress={() => Linking.openURL(`tel:${booking.customerPhone}`)} />
            ) : booking.contactRevealsAt ? (
              <Muted>{`Phone number unlocks on ${formatDateTime(booking.contactRevealsAt)}.`}</Muted>
            ) : null}
          </Card>
          <Card>
            <Title>Trip details</Title>
            <DetailRow label="Reference" value={booking.reference} />
            <DetailRow label="Time" value={booking.startTime || labelFor(lists?.timeWindows, booking.timeWindow)} />
            <DetailRow label="Tour type" value={labelFor(lists?.serviceTypes, booking.serviceType)} />
            <DetailRow label="Duration" value={durationText(booking)} />
            <DetailRow label="People" value={String(booking.groupSize)} />
            <DetailRow label="Preferred language" value={labelFor(lists?.languages, booking.preferredLanguage)} />
            <DetailRow label="Interests" value={labelsFor(lists?.specialities, booking.specialInterests)} />
            <DetailRow label="Accessibility needs" value={booking.accessibilityNeeds} />
            <DetailRow label="Traveller's notes" value={booking.notes} />
          </Card>
        </>
      )}
    </GuideScreen>
  );
};
