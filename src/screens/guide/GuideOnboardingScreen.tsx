import React, { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';
import { convertToWebP } from '../../utils/imageCompression';
import type { GuideAccount, GuideOptions, MyGuide } from '../../types/guide';
import {
  Body,
  Card,
  ChipGroup,
  DetailRow,
  ErrorView,
  Field,
  FieldError,
  FieldLabel,
  GuideScreen,
  IdentityBadge,
  Loading,
  Muted,
  Notice,
  SignInRequired,
  Title,
  labelsFor,
  styles,
} from './ui';
import { GuideError, toGuideError, useGuideResource } from './useGuideResource';

const STEPS = ['Basic details', 'Experience', 'Areas & pricing', 'Verify identity', 'Review & submit'];
const RETURN_URL = 'yann://guide-verification';

type PriceRow = { destination: string; serviceType: string; amount: string; unit: string; minimumDuration: string; notes: string };
const NEW_PRICE: PriceRow = { destination: '', serviceType: '', amount: '', unit: 'half_day', minimumDuration: '', notes: '' };

const toForm = (guide: MyGuide | null, account?: GuideAccount) => ({
  displayName: guide?.displayName ?? account?.name ?? '',
  photo: guide?.photo ?? (account?.photo?.startsWith('data:image/') ? account.photo : ''),
  phone: guide?.phone || account?.phone || '',
  email: guide?.email ?? account?.email ?? '',
  city: guide?.city ?? '',
  state: guide?.state ?? '',
  preferredLanguage: guide?.preferredLanguage ?? '',
  bio: guide?.bio ?? '',
  yearsOfExperience: guide?.yearsOfExperience != null ? String(guide.yearsOfExperience) : '',
  languages: guide?.languages ?? [],
  specialities: guide?.specialities ?? [],
  serviceTypes: guide?.serviceTypes ?? [],
  destinations: (guide?.destinations ?? []).map((d) => d.id),
  pricing: guide?.pricing.length
    ? guide.pricing.map((p) => ({
        destination: p.destination ?? '',
        serviceType: p.serviceType ?? '',
        amount: String(p.amount),
        unit: p.unit,
        minimumDuration: p.minimumDuration != null ? String(p.minimumDuration) : '',
        notes: p.notes ?? '',
      }))
    : [{ ...NEW_PRICE }],
});

type Form = ReturnType<typeof toForm>;

/** Only send what has a value; the server keeps everything else. */
function stepPayload(form: Form, step: number): Record<string, unknown> {
  if (step === 0) {
    const { displayName, photo, phone, email, city, state, preferredLanguage } = form;
    return {
      displayName,
      email,
      city,
      state,
      ...(photo ? { photo } : {}),
      ...(phone ? { phone } : {}),
      ...(preferredLanguage ? { preferredLanguage } : {}),
    };
  }
  if (step === 1) {
    const { bio, yearsOfExperience, languages, specialities, serviceTypes } = form;
    return { bio, languages, specialities, serviceTypes, ...(yearsOfExperience !== '' ? { yearsOfExperience } : {}) };
  }
  return { destinations: form.destinations, pricing: form.pricing.filter((p) => p.amount !== '') };
}

export const GuideOnboardingScreen: React.FC<NativeStackScreenProps<any>> = ({ navigation, route }) => {
  const { isAuthenticated } = useAuth();
  const me = useGuideResource(isAuthenticated ? 'guide-me' : null, () => apiService.getMyGuideProfile());
  const options = useGuideResource('guide-options', () => apiService.getGuideOptions());

  const [step, setStep] = useState<number>(() => Math.min(Math.max((route.params as any)?.step ?? 0, 0), STEPS.length - 1));
  const [form, setForm] = useState<Form | null>(null);
  const [failure, setFailure] = useState<GuideError | null>(null);
  const [busy, setBusy] = useState('');
  const [consent, setConsent] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const guide = me.payload?.data ?? null;
  const account = me.payload?.account;
  const errors = failure?.fields ?? {};

  // Fill the form once; later refreshes must not overwrite what is being typed
  useEffect(() => {
    if (me.payload && !form) setForm(toForm(me.payload.data, me.payload.account));
  }, [me.payload, form]);

  const set = <K extends keyof Form>(field: K) => (value: Form[K]) => {
    setForm((current) => (current ? { ...current, [field]: value } : current));
  };

  const goTo = (next: number) => {
    setFailure(null);
    setStep(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const run = async (name: string, work: () => Promise<void>) => {
    setBusy(name);
    setFailure(null);
    try {
      await work();
    } catch (error) {
      setFailure(toGuideError(error));
      scrollRef.current?.scrollToEnd({ animated: true });
    } finally {
      setBusy('');
    }
  };

  const next = () =>
    run('next', async () => {
      if (step <= 2 && form) {
        const response = await apiService.saveGuideProfile(stepPayload(form, step), Boolean(guide));
        me.setPayload({ data: response.data, account });
      }
      goTo(step + 1);
    });

  const submit = () =>
    run('submit', async () => {
      const response = await apiService.submitGuideProfile();
      me.setPayload({ data: response.data, account });
      navigation.navigate('GuideDashboard');
    });

  const pickPhoto = () =>
    run('photo', async () => {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        throw { response: { data: { message: 'Allow photo access to choose your profile photo.' } } };
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (result.canceled || !result.assets[0]) return;
      set('photo')(await convertToWebP(result.assets[0].uri, { maxWidth: 900 }));
    });

  const verify = () =>
    run('verify', async () => {
      const { data } = await apiService.startGuideVerification(RETURN_URL);
      await WebBrowser.openAuthSessionAsync(data.redirectUrl, RETURN_URL);
      // The browser result is not proof either way; ask the server
      await apiService.refreshGuideVerification();
      await me.reload();
    });

  const check = () =>
    run('check', async () => {
      await apiService.refreshGuideVerification();
      await me.reload();
    });

  const frame = (content: React.ReactNode) => (
    <GuideScreen navigation={navigation} title={guide ? 'My guide profile' : 'Create guide profile'} scrollRef={scrollRef}>
      {content}
    </GuideScreen>
  );

  if (!isAuthenticated) return frame(<SignInRequired navigation={navigation} message="Sign in to create your guide profile." />);
  const lists: GuideOptions | undefined = options.payload?.data;
  if (!form || !lists) {
    if (me.error && !me.payload) return frame(<ErrorView message={me.error.message} onRetry={me.reload} />);
    if (options.error && !lists) return frame(<ErrorView message={options.error.message} onRetry={options.reload} />);
    return frame(<Loading />);
  }

  const suspended = guide?.profileStatus === 'suspended';
  const covered = lists.destinations.filter((d) => form.destinations.includes(d.id));
  const setPrice = (index: number, field: keyof PriceRow, value: string) =>
    set('pricing')(form.pricing.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  return frame(
    <>
      <Muted>{`Step ${step + 1} of ${STEPS.length}`}</Muted>
      <Title>{STEPS[step]}</Title>
      {suspended ? <Notice tone="error">Your profile is suspended and cannot be edited. Contact support.</Notice> : null}

      {step === 0 ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {form.photo ? <Image source={{ uri: form.photo }} style={{ width: 88, height: 88, borderRadius: 20 }} /> : null}
            <View style={styles.flex}>
              <FieldLabel label="Profile photo" required />
              <Button title={form.photo ? 'Change photo' : 'Choose photo'} variant="outline" size="medium" onPress={pickPhoto} loading={busy === 'photo'} />
              <FieldError message={errors.photo} />
            </View>
          </View>
          <Field label="Full name" required value={form.displayName} onChangeText={set('displayName')} maxLength={lists.limits.nameMax} error={errors.displayName} />
          <Field
            label="Mobile number"
            required
            value={form.phone}
            onChangeText={set('phone')}
            keyboardType="phone-pad"
            editable={!account?.phone}
            hint={account?.phone ? 'From your account' : 'Used to contact you about bookings'}
            error={errors.phone}
          />
          <Field label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" error={errors.email} />
          <Field label="City of residence" required value={form.city} onChangeText={set('city')} maxLength={60} error={errors.city} />
          <Field label="State" required value={form.state} onChangeText={set('state')} maxLength={60} error={errors.state} />
          <ChipGroup label="Preferred language" required options={lists.languages} value={form.preferredLanguage as string} onChange={set('preferredLanguage')} error={errors.preferredLanguage} />
        </>
      ) : null}

      {step === 1 ? (
        <>
          <Field
            label="Introduction"
            required
            value={form.bio}
            onChangeText={set('bio')}
            maxLength={lists.limits.bioMax}
            multiline
            hint={`${form.bio.length}/${lists.limits.bioMax} · at least ${lists.limits.bioMin} characters`}
            error={errors.bio}
          />
          <Field label="Years of guiding experience (0 if new)" required value={form.yearsOfExperience} onChangeText={set('yearsOfExperience')} keyboardType="number-pad" maxLength={2} error={errors.yearsOfExperience} />
          <ChipGroup label="Languages you speak" required options={lists.languages} value={form.languages} onChange={set('languages')} error={errors.languages} />
          <ChipGroup label="Specialities" required options={lists.specialities} value={form.specialities} onChange={set('specialities')} error={errors.specialities} />
          <ChipGroup label="Tours you offer" required options={lists.serviceTypes} value={form.serviceTypes} onChange={set('serviceTypes')} error={errors.serviceTypes} />
        </>
      ) : null}

      {step === 2 ? (
        <>
          {lists.destinations.length ? (
            <ChipGroup label="Where do you guide?" required options={lists.destinations.map((d) => ({ value: d.id, label: d.name }))} value={form.destinations} onChange={set('destinations')} error={errors.destinations} />
          ) : (
            <Notice tone="warning">No destinations are open yet. Please check back soon or contact support.</Notice>
          )}
          {form.pricing.map((row, index) => (
            <Card key={index}>
              <Field label="Price in ₹" required value={row.amount} onChangeText={(v) => setPrice(index, 'amount', v)} keyboardType="number-pad" error={errors[`pricing.${index}.amount`]} />
              <ChipGroup label="Price covers" required options={lists.pricingUnits} value={row.unit} onChange={(v) => setPrice(index, 'unit', v)} error={errors[`pricing.${index}.unit`]} />
              {covered.length > 1 ? (
                <ChipGroup label="Destination" options={[{ value: '', label: 'All' }, ...covered.map((d) => ({ value: d.id, label: d.name }))]} value={row.destination} onChange={(v) => setPrice(index, 'destination', v)} />
              ) : null}
              <ChipGroup label="Tour type" options={[{ value: '', label: 'All' }, ...lists.serviceTypes]} value={row.serviceType} onChange={(v) => setPrice(index, 'serviceType', v)} />
              <Field label="Minimum booking (optional, in the unit above)" value={row.minimumDuration} onChangeText={(v) => setPrice(index, 'minimumDuration', v)} keyboardType="number-pad" maxLength={2} error={errors[`pricing.${index}.minimumDuration`]} />
              <Field label="Notes (optional)" value={row.notes} onChangeText={(v) => setPrice(index, 'notes', v)} maxLength={200} />
              {form.pricing.length > 1 ? (
                <Button title="Remove price" variant="ghost" size="small" onPress={() => set('pricing')(form.pricing.filter((_, i) => i !== index))} />
              ) : null}
            </Card>
          ))}
          <FieldError message={errors.pricing} />
          {form.pricing.length < lists.limits.pricingEntries ? (
            <Button title="Add another price" variant="outline" size="medium" onPress={() => set('pricing')([...form.pricing, { ...NEW_PRICE }])} />
          ) : null}
        </>
      ) : null}

      {step >= 3 && !guide ? <Notice tone="warning">Save your basic details first.</Notice> : null}

      {step === 3 && guide ? (
        <Card>
          <IdentityBadge status={guide.identityStatus} />
          <Body>Travellers meet guides in person, so every guide is verified before receiving bookings.</Body>
          {guide.identityStatus === 'verified' ? (
            <Notice tone="success">Your identity is verified.</Notice>
          ) : lists.onlineVerification ? (
            <>
              {guide.identityStatus === 'failed' ? (
                <Notice tone="error">Verification could not be completed. Please retry or contact support.</Notice>
              ) : null}
              <TouchableOpacity
                style={{ flexDirection: 'row', gap: 10 }}
                onPress={() => setConsent((c) => !c)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: consent }}
              >
                <Title>{consent ? '☑' : '☐'}</Title>
                <View style={styles.flex}>
                  <Body>{lists.consent.text}</Body>
                </View>
              </TouchableOpacity>
              <Button
                title={guide.identityStatus === 'not_started' ? 'Verify with DigiLocker' : 'Start again'}
                onPress={verify}
                loading={busy === 'verify'}
                disabled={!consent}
              />
              {guide.identityStatus === 'pending' ? (
                <Button title="Check status" variant="outline" size="medium" onPress={check} loading={busy === 'check'} />
              ) : null}
            </>
          ) : (
            <>
              <Body>Online verification is not available right now. Contact support and our team will verify you.</Body>
              <Button title="Help & Support" variant="outline" size="medium" onPress={() => navigation.navigate('HelpSupport')} />
            </>
          )}
        </Card>
      ) : null}

      {step === 4 && guide ? (
        <Card>
          <DetailRow label="Name" value={guide.displayName} />
          <DetailRow label="Mobile" value={guide.phone} />
          <DetailRow label="Lives in" value={[guide.city, guide.state].filter(Boolean).join(', ')} />
          <DetailRow label="Experience" value={guide.yearsOfExperience != null ? `${guide.yearsOfExperience} years` : ''} />
          <DetailRow label="Languages" value={labelsFor(lists.languages, guide.languages)} />
          <DetailRow label="Specialities" value={labelsFor(lists.specialities, guide.specialities)} />
          <DetailRow label="Tours" value={labelsFor(lists.serviceTypes, guide.serviceTypes)} />
          <DetailRow label="Destinations" value={guide.destinations.map((d) => d.name).join(', ')} />
          <DetailRow label="Introduction" value={guide.bio} />
          {guide.missingFields.length ? (
            <Notice tone="warning">{`Still needed: ${guide.missingFields.map((m) => m.label).join(', ')}.`}</Notice>
          ) : guide.profileStatus === 'draft' || guide.profileStatus === 'rejected' ? (
            <Button title="Submit for review" onPress={submit} loading={busy === 'submit'} />
          ) : (
            <Notice tone="success">{guide.profileStatus === 'approved' ? 'Your profile is approved.' : 'Your profile has been submitted.'}</Notice>
          )}
        </Card>
      ) : null}

      {failure ? <Notice tone="error">{failure.message}</Notice> : null}

      <View style={styles.row}>
        <Button title="Back" variant="outline" size="medium" disabled={step === 0} onPress={() => goTo(step - 1)} style={styles.flex} />
        {step < STEPS.length - 1 ? (
          <Button
            title={step <= 2 ? 'Save & continue' : 'Continue'}
            size="medium"
            onPress={next}
            loading={busy === 'next'}
            disabled={suspended || (step >= 3 && !guide)}
            style={styles.flex}
          />
        ) : (
          <Button title="Done" size="medium" onPress={() => navigation.navigate('GuideDashboard')} style={styles.flex} />
        )}
      </View>
    </>
  );
};
