import React, { useState } from 'react';
import { Image, Switch, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import { COLORS } from '../../utils/theme';
import {
  Body,
  Card,
  ChipGroup,
  EmptyView,
  ErrorView,
  GuideScreen,
  IdentityBadge,
  Loading,
  Muted,
  Notice,
  ProfileBadge,
  RequestBadge,
  SignInRequired,
  Title,
  formatTripDate,
  styles,
} from './ui';
import { toGuideError, useGuideResource } from './useGuideResource';

const Bookings = ({ navigation }: { navigation: any }) => {
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming');
  const [page, setPage] = useState(1);
  const { payload, error, loading, reload } = useGuideResource(`bookings:${scope}:${page}`, () =>
    apiService.getGuideBookings(scope, page)
  );

  return (
    <>
      <Title>Your bookings</Title>
      <ChipGroup
        options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }]}
        value={scope as string}
        onChange={(next) => { setScope(next as 'upcoming' | 'past'); setPage(1); }}
      />
      {loading && !payload ? (
        <Loading />
      ) : !payload ? (
        <ErrorView message={error?.message} onRetry={reload} />
      ) : payload.data.length === 0 ? (
        <EmptyView
          icon="calendar-outline"
          title={scope === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
          message={scope === 'upcoming' ? 'When our team assigns you a trip, it appears here.' : undefined}
        />
      ) : (
        payload.data.map((booking) => (
          <Card key={booking.id} onPress={() => navigation.navigate('GuideBookingDetail', { bookingId: booking.id })}>
            <Title>{`${booking.destination.name} · ${formatTripDate(booking.requestedDate)}`}</Title>
            <RequestBadge status={booking.status} label={booking.statusLabel} />
            <Body>{`${booking.groupSize} ${booking.groupSize === 1 ? 'person' : 'people'}`}</Body>
            <Muted>{booking.reference}</Muted>
          </Card>
        ))
      )}
      {payload && payload.pagination.totalPages > 1 ? (
        <View style={styles.row}>
          <Button title="Previous" variant="outline" size="small" disabled={page <= 1} onPress={() => setPage((p) => p - 1)} />
          <Muted>{`Page ${page} of ${payload.pagination.totalPages}`}</Muted>
          <Button title="Next" variant="outline" size="small" disabled={!payload.pagination.hasNextPage} onPress={() => setPage((p) => p + 1)} />
        </View>
      ) : null}
    </>
  );
};

export const GuideDashboardScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation }) => {
  const { isAuthenticated } = useAuth();
  const { payload, error, loading, reload, setPayload } = useGuideResource(
    isAuthenticated ? 'guide-me' : null,
    () => apiService.getMyGuideProfile()
  );
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');

  const guide = payload?.data;

  const toggle = async (available: boolean) => {
    setSaving(true);
    setFailure('');
    try {
      const response = await apiService.setGuideAvailability(available ? 'available' : 'unavailable');
      setPayload({ ...payload!, data: response.data });
    } catch (e) {
      setFailure(toGuideError(e).message);
    } finally {
      setSaving(false);
    }
  };

  let content: React.ReactNode;
  if (!isAuthenticated) {
    content = <SignInRequired navigation={navigation} message="Sign in to become a Yann guide." />;
  } else if (loading && !payload) {
    content = <Loading />;
  } else if (!payload) {
    content = <ErrorView message={error?.message} onRetry={reload} />;
  } else if (!guide) {
    content = (
      <>
        <Card>
          <Title>Become a Yann guide</Title>
          <Body>Show visitors your city, on your schedule.</Body>
          <Body>1. Share your city, languages and prices.</Body>
          <Body>2. Verify your identity through DigiLocker; our team reviews your profile.</Body>
          <Body>3. Receive bookings when you mark yourself available.</Body>
        </Card>
        <Button title="Create my guide profile" onPress={() => navigation.navigate('GuideOnboarding')} />
      </>
    );
  } else {
    const suspended = guide.profileStatus === 'suspended';
    content = (
      <>
        {error ? <Notice tone="warning">Could not refresh: {error.message}</Notice> : null}
        <Card>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            {guide.photo ? <Image source={{ uri: guide.photo }} style={{ width: 64, height: 64, borderRadius: 16 }} /> : null}
            <View style={styles.flex}>
              <Title>{guide.displayName || 'Guide dashboard'}</Title>
              <Muted>{guide.destinations.map((d) => d.name).join(', ') || 'No destinations yet'}</Muted>
            </View>
          </View>
          <View style={styles.wrap}>
            <ProfileBadge status={guide.profileStatus} />
            <IdentityBadge status={guide.identityStatus} />
          </View>
        </Card>

        {guide.eligibility.eligible ? (
          <Notice tone="success">{guide.eligibility.message}</Notice>
        ) : (
          <Notice tone="warning">{guide.eligibility.reasons.map((r) => `• ${r.message}`).join('\n')}</Notice>
        )}
        {guide.rejectionReason ? <Notice tone="error">{`Reviewer's note: ${guide.rejectionReason}`}</Notice> : null}
        {guide.suspensionReason ? <Notice tone="error">{`Reason for suspension: ${guide.suspensionReason}`}</Notice> : null}

        <Card>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={[styles.title, { fontSize: 15 }]}>Available for new bookings</Text>
              <Muted>
                {guide.availability === 'available' ? 'You can be considered for new requests.' : 'No new assignments. Existing bookings stay.'}
              </Muted>
            </View>
            <Switch
              value={guide.availability === 'available'}
              onValueChange={toggle}
              disabled={saving || suspended}
              trackColor={{ true: COLORS.success, false: COLORS.disabled }}
              accessibilityLabel="Available for new bookings"
            />
          </View>
          {failure ? <Notice tone="error">{failure}</Notice> : null}
        </Card>

        <Button
          title={guide.missingFields.length ? 'Complete my profile' : 'Edit my profile'}
          variant="outline"
          onPress={() => navigation.navigate('GuideOnboarding')}
        />
        {guide.identityStatus !== 'verified' && !suspended ? (
          <Button title="Verify identity" variant="outline" onPress={() => navigation.navigate('GuideOnboarding', { step: 3 })} />
        ) : null}
        {(guide.profileStatus === 'draft' || guide.profileStatus === 'rejected') && !guide.missingFields.length ? (
          <Button title="Submit profile for review" onPress={() => navigation.navigate('GuideOnboarding', { step: 4 })} />
        ) : null}

        <Bookings navigation={navigation} />
        <Button title="Help & Support" variant="ghost" onPress={() => navigation.navigate('HelpSupport')} />
      </>
    );
  }

  return (
    <GuideScreen navigation={navigation} title="Guide with Yann" refreshing={loading && !!payload} onRefresh={reload}>
      {content}
    </GuideScreen>
  );
};
