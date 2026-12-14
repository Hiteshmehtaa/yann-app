import React, { useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/ui/Button';
import { CustomDateTimePicker } from '../../components/ui/CustomDateTimePicker';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import type { DurationUnit, MyGuideRequest } from '../../types/guide';
import {
  Body,
  Card,
  ChipGroup,
  EmptyView,
  ErrorView,
  Field,
  FieldError,
  GuideScreen,
  Loading,
  Muted,
  Notice,
  SignInRequired,
  Stepper,
  Title,
  formatTripDate,
  toDateString,
  toTimeString,
} from './ui';
import { GuideError, toGuideError, useGuideResource } from './useGuideResource';

const newKey = () => `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
const noon = (offsetDays = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  date.setHours(12, 0, 0, 0);
  return date;
};

export const GuideRequestFormScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation, route }) => {
  const { isAuthenticated, user } = useAuth();
  const options = useGuideResource('guide-options', () => apiService.getGuideOptions());

  const [destinationId, setDestinationId] = useState<string>((route.params as any)?.destinationId ?? '');
  const [serviceType, setServiceType] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [timeWindow, setTimeWindow] = useState('flexible');
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('half_day');
  const [durationValue, setDurationValue] = useState(1);
  const [groupSize, setGroupSize] = useState(2);
  const [contactName, setContactName] = useState(user?.name ?? '');
  const [contactPhone, setContactPhone] = useState(user?.phone ?? '');
  const [contactEmail, setContactEmail] = useState(user?.email ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [accessibility, setAccessibility] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<GuideError | null>(null);
  const [sent, setSent] = useState<{ request: MyGuideRequest; message: string; duplicate: boolean } | null>(null);
  // One key per filled form, so a double tap or retry cannot create two requests
  const idempotencyKey = useRef(newKey());
  const scrollRef = useRef<ScrollView>(null);

  const service = useGuideResource(destinationId ? `destination:${destinationId}` : null, () =>
    apiService.getGuideDestination(destinationId)
  );
  const errors = failure?.fields ?? {};

  if (!isAuthenticated) {
    return (
      <GuideScreen navigation={navigation} title="Request a guide">
        <SignInRequired navigation={navigation} message="Sign in so we can keep you posted about your guide request." />
      </GuideScreen>
    );
  }

  if (sent) {
    return (
      <GuideScreen navigation={navigation} title="Request sent">
        <EmptyView
          icon="checkmark-circle"
          title={sent.duplicate ? 'You already sent this request' : 'Request received'}
          message={sent.message}
        />
        <Card>
          <Title>{sent.request.reference}</Title>
          <Body>{`${sent.request.destination.name} · ${formatTripDate(sent.request.requestedDate)}`}</Body>
          <Muted>Awaiting guide assignment</Muted>
        </Card>
        <Button title="View request" onPress={() => navigation.replace('GuideRequestDetail', { requestId: sent.request.id })} />
        <Button title="Done" variant="ghost" onPress={() => navigation.goBack()} />
      </GuideScreen>
    );
  }

  const lists = options.payload?.data;

  const submit = async () => {
    setSubmitting(true);
    setFailure(null);
    try {
      const response = await apiService.createGuideRequest({
        destinationId,
        serviceType,
        requestedDate: date ? toDateString(date) : '',
        timeWindow: startTime ? null : timeWindow,
        startTime: startTime ? toTimeString(startTime) : '',
        durationUnit,
        durationValue: durationUnit === 'hour' || durationUnit === 'multi_day' ? durationValue : 1,
        groupSize,
        contactName,
        contactPhone,
        contactEmail,
        preferredLanguage,
        specialInterests: interests,
        accessibilityNeeds: accessibility,
        notes,
        idempotencyKey: idempotencyKey.current,
      });
      setSent({ request: response.data, message: response.message, duplicate: response.duplicate });
    } catch (error) {
      setFailure(toGuideError(error));
    } finally {
      setSubmitting(false);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  };

  return (
    <GuideScreen navigation={navigation} title="Request a guide" scrollRef={scrollRef}>
      {!lists ? (
        options.loading ? <Loading /> : <ErrorView message={options.error?.message} onRetry={options.reload} />
      ) : (
        <>
          {failure ? (
            <Notice tone="error">{failure.message}</Notice>
          ) : (
            <Muted>This is a request. Your guide is confirmed only after our team assigns one.</Muted>
          )}
          {failure?.code === 'duplicate_request' && errors.existingRequestId ? (
            <Button
              title="Open your existing request"
              variant="outline"
              size="medium"
              onPress={() => navigation.navigate('GuideRequestDetail', { requestId: errors.existingRequestId })}
            />
          ) : null}

          <ChipGroup
            label="Destination"
            required
            options={lists.destinations.map((d) => ({ value: d.id, label: d.name }))}
            value={destinationId}
            onChange={setDestinationId}
            error={errors.destinationId}
          />
          {service.payload ? (
            <Notice>{`${service.payload.data.priceLabel}. Indicative; our team confirms the final amount.`}</Notice>
          ) : null}
          <ChipGroup label="Tour type" required options={lists.serviceTypes} value={serviceType} onChange={setServiceType} error={errors.serviceType} />
          <CustomDateTimePicker
            label="Preferred date"
            mode="date"
            value={date}
            onChange={setDate}
            minimumDate={noon()}
            error={errors.requestedDate}
          />
          <ChipGroup
            label="Time of day"
            options={lists.timeWindows}
            value={startTime ? '' : timeWindow}
            onChange={(next) => { setStartTime(null); setTimeWindow(next); }}
            error={errors.timeWindow}
          />
          <CustomDateTimePicker
            label="Exact start time (optional)"
            mode="time"
            value={startTime}
            onChange={setStartTime}
            error={errors.startTime}
            placeholder="No exact time"
          />
          <ChipGroup
            label="Duration"
            required
            options={lists.durationUnits}
            value={durationUnit as string}
            onChange={(next) => {
              setDurationUnit(next as DurationUnit);
              setDurationValue(next === 'multi_day' ? 2 : next === 'hour' ? 3 : 1);
            }}
            error={errors.durationUnit}
          />
          {durationUnit === 'hour' || durationUnit === 'multi_day' ? (
            <Stepper
              label={durationUnit === 'hour' ? 'How many hours' : 'How many days'}
              value={durationValue}
              min={durationUnit === 'hour' ? 1 : 2}
              max={durationUnit === 'hour' ? lists.limits.hoursMax : lists.limits.daysMax}
              onChange={setDurationValue}
              error={errors.durationValue}
            />
          ) : null}
          <Stepper label="Number of people" value={groupSize} min={1} max={lists.limits.groupSizeMax} onChange={setGroupSize} error={errors.groupSize} />

          <Title>Contact details</Title>
          <Field label="Name" required value={contactName} onChangeText={setContactName} maxLength={lists.limits.nameMax} error={errors.contactName} />
          <Field label="Mobile number" required value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" error={errors.contactPhone} />
          <Field label="Email (optional)" value={contactEmail} onChangeText={setContactEmail} keyboardType="email-address" autoCapitalize="none" error={errors.contactEmail} />

          <Title>Anything else? (optional)</Title>
          <ChipGroup
            label="Preferred language"
            options={lists.languages}
            value={preferredLanguage}
            onChange={(next) => setPreferredLanguage(next === preferredLanguage ? '' : next)}
            error={errors.preferredLanguage}
          />
          <ChipGroup label="Special interests" options={lists.specialities} value={interests} onChange={setInterests} />
          <Field label="Accessibility or other needs" value={accessibility} onChangeText={setAccessibility} maxLength={lists.limits.notesMax} multiline error={errors.accessibilityNeeds} />
          <Field label="Notes for our team" value={notes} onChangeText={setNotes} maxLength={lists.limits.notesMax} multiline error={errors.notes} />

          <FieldError message={failure ? failure.message : undefined} />
          <Button title="Send request" onPress={submit} loading={submitting} />
        </>
      )}
    </GuideScreen>
  );
};
