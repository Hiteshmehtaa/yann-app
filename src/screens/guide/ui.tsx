/** Building blocks shared by the guide screens. */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../../components/ui/Button';
import { GuestLoginModal } from '../../components/GuestLoginModal';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../utils/theme';
import type { IdentityStatus, Option, ProfileStatus, RequestStatus } from '../../types/guide';

// ---------------------------------------------------------------- formatting

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day, matching what the date picker shows. */
export const toDateString = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const toTimeString = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export function formatTripDate(value?: string) {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value?: string | null) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export const labelFor = (options: Option[] | undefined, value?: string | null) =>
  options?.find((o) => o.value === value)?.label || value || '';

export const labelsFor = (options: Option[] | undefined, values: string[] = []) =>
  values.map((value) => labelFor(options, value)).join(', ');

export const durationText = (request: { durationUnit: string; durationValue: number | null }) =>
  request.durationUnit === 'hour'
    ? `${request.durationValue} hours`
    : request.durationUnit === 'multi_day'
      ? `${request.durationValue} days`
      : request.durationUnit === 'half_day'
        ? 'Half day'
        : 'Full day';

// ---------------------------------------------------------------- layout

type ScreenProps = {
  navigation: { goBack: () => void; canGoBack?: () => boolean };
  title: string;
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scrollRef?: React.RefObject<ScrollView | null>;
};

export const GuideScreen = ({ navigation, title, children, refreshing = false, onRefresh, scrollRef }: ScreenProps) => (
  <SafeAreaView style={styles.screen} edges={['top']}>
    <View style={styles.header}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityLabel="Go back">
        <Ionicons name="arrow-back" size={24} color={COLORS.text} />
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={styles.back} />
    </View>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} /> : undefined}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
);

export const Card = ({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) =>
  onPress ? (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {children}
    </TouchableOpacity>
  ) : (
    <View style={styles.card}>{children}</View>
  );

export const Title = ({ children }: { children: React.ReactNode }) => <Text style={styles.title}>{children}</Text>;
export const Body = ({ children }: { children: React.ReactNode }) => <Text style={styles.body}>{children}</Text>;
export const Muted = ({ children }: { children: React.ReactNode }) => <Text style={styles.muted}>{children}</Text>;

export const DetailRow = ({ label, value }: { label: string; value?: string | null }) =>
  value ? (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.body}>{value}</Text>
    </View>
  ) : null;

// ---------------------------------------------------------------- feedback

const NOTICE = {
  info: { bg: '#EFF6FF', text: '#1E3A8A' },
  success: { bg: '#ECFDF5', text: '#065F46' },
  warning: { bg: '#FFFBEB', text: '#92400E' },
  error: { bg: '#FEF2F2', text: '#991B1B' },
};

export const Notice = ({ tone = 'info', children }: { tone?: keyof typeof NOTICE; children: React.ReactNode }) => (
  <View style={[styles.notice, { backgroundColor: NOTICE[tone].bg }]} accessibilityRole={tone === 'error' ? 'alert' : undefined}>
    <Text style={[styles.noticeText, { color: NOTICE[tone].text }]}>{children}</Text>
  </View>
);

export const Loading = () => (
  <View style={styles.state}>
    <ActivityIndicator size="large" color={COLORS.primary} />
  </View>
);

export const ErrorView = ({ message, onRetry }: { message?: string; onRetry?: () => void }) => (
  <View style={styles.state}>
    <Ionicons name="alert-circle-outline" size={44} color={COLORS.error} />
    <Text style={styles.stateText}>{message || 'Something went wrong. Please try again.'}</Text>
    {onRetry && <Button title="Try again" size="medium" onPress={onRetry} />}
  </View>
);

export const EmptyView = ({ icon = 'compass-outline', title, message, children }: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  children?: React.ReactNode;
}) => (
  <View style={styles.state}>
    <Ionicons name={icon} size={44} color={COLORS.textTertiary} />
    <Text style={styles.stateTitle}>{title}</Text>
    {message ? <Text style={styles.stateText}>{message}</Text> : null}
    {children}
  </View>
);

/** Guests can browse; anything tied to an account asks them to sign in. */
export const SignInRequired = ({ navigation, message }: { navigation: any; message: string }) => {
  const [visible, setVisible] = useState(false);
  return (
    <EmptyView icon="person-circle-outline" title="Sign in to continue" message={message}>
      <Button title="Sign in" size="medium" onPress={() => setVisible(true)} />
      <GuestLoginModal visible={visible} onClose={() => setVisible(false)} navigation={navigation} message={message} />
    </EmptyView>
  );
};

// ---------------------------------------------------------------- badges

const TONES = {
  gray: { bg: '#F1F5F9', text: '#475569' },
  blue: { bg: '#DBEAFE', text: '#1E40AF' },
  green: { bg: '#D1FAE5', text: '#065F46' },
  amber: { bg: '#FEF3C7', text: '#92400E' },
  red: { bg: '#FEE2E2', text: '#991B1B' },
};

export const Badge = ({ label, tone = 'gray' }: { label: string; tone?: keyof typeof TONES }) => (
  <View style={[styles.badge, { backgroundColor: TONES[tone].bg }]}>
    <Text style={[styles.badgeText, { color: TONES[tone].text }]}>{label}</Text>
  </View>
);

const REQUEST_TONE: Record<RequestStatus, keyof typeof TONES> = {
  pending_assignment: 'amber', assigned: 'blue', completed: 'green', rejected: 'red', cancelled: 'gray',
};
export const RequestBadge = ({ status, label }: { status: RequestStatus; label: string }) => (
  <Badge label={label} tone={REQUEST_TONE[status]} />
);

const PROFILE_BADGE: Record<ProfileStatus, [string, keyof typeof TONES]> = {
  draft: ['Draft', 'gray'],
  submitted: ['Submitted', 'blue'],
  under_review: ['Under review', 'blue'],
  approved: ['Approved', 'green'],
  rejected: ['Rejected', 'red'],
  suspended: ['Suspended', 'red'],
};
export const ProfileBadge = ({ status }: { status: ProfileStatus }) => (
  <Badge label={PROFILE_BADGE[status][0]} tone={PROFILE_BADGE[status][1]} />
);

const IDENTITY_BADGE: Record<IdentityStatus, [string, keyof typeof TONES]> = {
  not_started: ['Identity: not started', 'gray'],
  pending: ['Identity: in progress', 'blue'],
  verified: ['Identity verified', 'green'],
  failed: ['Identity failed', 'red'],
  expired: ['Identity expired', 'amber'],
};
export const IdentityBadge = ({ status }: { status: IdentityStatus }) => (
  <Badge label={IDENTITY_BADGE[status][0]} tone={IDENTITY_BADGE[status][1]} />
);

// ---------------------------------------------------------------- inputs

export const FieldLabel = ({ label, required }: { label: string; required?: boolean }) => (
  <Text style={styles.label}>
    {label}
    {required ? <Text style={{ color: COLORS.error }}> *</Text> : null}
  </Text>
);

export const FieldError = ({ message }: { message?: string }) =>
  message ? <Text style={styles.fieldError} accessibilityRole="alert">{message}</Text> : null;

type FieldProps = TextInputProps & { label: string; required?: boolean; error?: string; hint?: string };

export const Field = ({ label, required, error, hint, multiline, style, ...props }: FieldProps) => (
  <View style={styles.field}>
    <FieldLabel label={label} required={required} />
    <TextInput
      style={[styles.input, multiline && styles.multiline, error ? styles.inputError : null, props.editable === false && styles.inputDisabled, style]}
      placeholderTextColor={COLORS.textTertiary}
      multiline={multiline}
      accessibilityLabel={label}
      {...props}
    />
    {hint && !error ? <Text style={styles.muted}>{hint}</Text> : null}
    <FieldError message={error} />
  </View>
);

/** Single choice when `value` is a string, multiple when it is a list. */
export const ChipGroup = <T extends string | string[]>({ label, required, options, value, onChange, error }: {
  label?: string;
  required?: boolean;
  options: Option[];
  value: T;
  onChange: (next: T) => void;
  error?: string;
}) => {
  const selected = (v: string) => (Array.isArray(value) ? value.includes(v) : value === v);
  const press = (v: string) => {
    if (!Array.isArray(value)) return onChange(v as T);
    onChange((value.includes(v) ? value.filter((x) => x !== v) : [...value, v]) as T);
  };

  return (
    <View style={styles.field}>
      {label ? <FieldLabel label={label} required={required} /> : null}
      <View style={styles.chips}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            onPress={() => press(option.value)}
            style={[styles.chip, selected(option.value) && styles.chipSelected]}
            accessibilityRole="button"
            accessibilityState={{ selected: selected(option.value) }}
          >
            <Text style={[styles.chipText, selected(option.value) && styles.chipTextSelected]}>{option.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FieldError message={error} />
    </View>
  );
};

export const Stepper = ({ label, value, min, max, onChange, error }: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  error?: string;
}) => (
  <View style={styles.field}>
    <FieldLabel label={label} required />
    <View style={styles.stepper}>
      <TouchableOpacity
        style={styles.stepButton}
        onPress={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        accessibilityLabel={`Decrease ${label}`}
      >
        <Ionicons name="remove" size={20} color={value <= min ? COLORS.textTertiary : COLORS.primary} />
      </TouchableOpacity>
      <Text style={styles.stepValue}>{value}</Text>
      <TouchableOpacity
        style={styles.stepButton}
        onPress={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        accessibilityLabel={`Increase ${label}`}
      >
        <Ionicons name="add" size={20} color={value >= max ? COLORS.textTertiary : COLORS.primary} />
      </TouchableOpacity>
    </View>
    <FieldError message={error} />
  </View>
);

/** Confirmation with an optional free-text reason. */
export const ReasonModal = ({ visible, title, message, confirmLabel, onConfirm, onClose }: {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  onConfirm: (reason: string) => Promise<void>;
  onClose: () => void;
}) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm(reason.trim());
      onClose();
    } catch (failure: any) {
      setError(failure?.response?.data?.message || 'Could not do that. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modal}>
          <Title>{title}</Title>
          {message ? <Body>{message}</Body> : null}
          <Field label="Reason (optional)" value={reason} onChangeText={setReason} maxLength={500} multiline />
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Button title={confirmLabel} size="medium" onPress={confirm} loading={busy} />
          <Button title="Go back" variant="ghost" size="medium" onPress={onClose} disabled={busy} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: TYPOGRAPHY.size.lg,
    fontWeight: TYPOGRAPHY.weight.bold,
    color: COLORS.text,
  },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxxl * 2, gap: SPACING.md },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADIUS.large,
    padding: SPACING.lg,
    gap: SPACING.xs,
    ...SHADOWS.sm,
  },
  title: { fontSize: TYPOGRAPHY.size.lg, fontWeight: TYPOGRAPHY.weight.bold, color: COLORS.text },
  body: { fontSize: TYPOGRAPHY.size.md, lineHeight: 22, color: COLORS.textSecondary },
  muted: { fontSize: TYPOGRAPHY.size.sm, color: COLORS.textTertiary },
  detail: { marginTop: SPACING.xs },
  detailLabel: {
    fontSize: TYPOGRAPHY.size.xs,
    fontWeight: TYPOGRAPHY.weight.semibold,
    color: COLORS.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  notice: { borderRadius: RADIUS.small, padding: SPACING.md },
  noticeText: { fontSize: TYPOGRAPHY.size.sm, lineHeight: 20 },
  state: { alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.xxxl, gap: SPACING.sm },
  stateTitle: { fontSize: TYPOGRAPHY.size.lg, fontWeight: TYPOGRAPHY.weight.bold, color: COLORS.text, textAlign: 'center' },
  stateText: { fontSize: TYPOGRAPHY.size.md, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: SPACING.lg },
  badge: { alignSelf: 'flex-start', borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: TYPOGRAPHY.size.xs, fontWeight: TYPOGRAPHY.weight.semibold },
  label: { fontSize: TYPOGRAPHY.size.sm, fontWeight: TYPOGRAPHY.weight.semibold, color: COLORS.text },
  field: { gap: 6 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.medium,
    backgroundColor: COLORS.cardBg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: TYPOGRAPHY.size.md,
    color: COLORS.text,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  inputError: { borderColor: COLORS.error },
  inputDisabled: { backgroundColor: COLORS.gray100, color: COLORS.textSecondary },
  fieldError: { fontSize: TYPOGRAPHY.size.xs, color: COLORS.error },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COLORS.cardBg,
  },
  chipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: TYPOGRAPHY.size.sm, color: COLORS.textSecondary, fontWeight: TYPOGRAPHY.weight.medium },
  chipTextSelected: { color: COLORS.white },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 32, textAlign: 'center', fontSize: TYPOGRAPHY.size.xl, fontWeight: TYPOGRAPHY.weight.bold, color: COLORS.text },
  overlay: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: SPACING.lg },
  modal: { backgroundColor: COLORS.cardBg, borderRadius: RADIUS.large, padding: SPACING.lg, gap: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
});
