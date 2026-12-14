// Shapes returned by the guide APIs (see the web project's src/lib/guides/serialize.js)

export type ProfileStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'suspended';
export type IdentityStatus = 'not_started' | 'pending' | 'verified' | 'failed' | 'expired';
export type Availability = 'available' | 'unavailable';
export type RequestStatus = 'pending_assignment' | 'assigned' | 'completed' | 'rejected' | 'cancelled';
export type DurationUnit = 'hour' | 'half_day' | 'full_day' | 'multi_day';

export interface Option {
  value: string;
  label: string;
}

export interface GuideDestination {
  id: string;
  name: string;
  state?: string;
  description?: string;
  aliases?: string[];
}

export interface GuideOptions {
  languages: Option[];
  specialities: Option[];
  serviceTypes: Option[];
  pricingUnits: Option[];
  durationUnits: Option[];
  timeWindows: Option[];
  destinations: GuideDestination[];
  limits: {
    nameMax: number;
    bioMin: number;
    bioMax: number;
    notesMax: number;
    reasonMax: number;
    experienceMax: number;
    groupSizeMax: number;
    hoursMax: number;
    daysMax: number;
    maxAdvanceDays: number;
    pricingEntries: number;
    photoMaxBytes: number;
  };
  consent: { version: string; text: string };
  onlineVerification: boolean;
}

export interface GuidePrice {
  amount: number;
  unit: string;
  label: string;
}

export interface GuideDestinationResult {
  destination: GuideDestination;
  title: string;
  description: string;
  prices: GuidePrice[];
  priceLabel: string;
  guideCount: number;
  serviceTypes: string[];
  languages: string[];
  specialities: string[];
  matchedSpecialities?: string[];
  maxExperienceYears?: number | null;
}

export interface GuidePricingEntry {
  destination: string | null;
  serviceType: string | null;
  amount: number;
  unit: string;
  minimumDuration: number | null;
  notes: string;
  label?: string;
}

export interface PublicGuide {
  id: string;
  displayName: string;
  photo: string;
  bio: string;
  yearsOfExperience: number | null;
  languages: string[];
  specialities: string[];
  serviceTypes: string[];
  destinations: { id: string; name?: string }[];
}

export interface MyGuide extends PublicGuide {
  pricing: GuidePricingEntry[];
  phone: string;
  phoneFromAccount: boolean;
  email: string;
  city: string;
  state: string;
  preferredLanguage: string | null;
  profileStatus: ProfileStatus;
  identityStatus: IdentityStatus;
  availability: Availability;
  rejectionReason: string;
  suspensionReason: string;
  missingFields: { field: string; label: string }[];
  eligibility: { eligible: boolean; reasons: { code: string; message: string }[]; message?: string };
}

export interface GuideAccount {
  type: 'homeowner' | 'provider';
  name: string;
  phone: string;
  email: string;
  photo: string;
}

interface RequestBase {
  id: string;
  reference: string;
  status: RequestStatus;
  statusLabel: string;
  destination: { id: string; name: string };
  requestedDate: string;
  startTime: string | null;
  timeWindow: string | null;
  durationUnit: DurationUnit;
  durationValue: number | null;
  serviceType: string;
  groupSize: number;
  preferredLanguage: string | null;
  specialInterests: string[];
  accessibilityNeeds: string;
  notes: string;
  createdAt: string;
}

export interface MyGuideRequest extends RequestBase {
  contact: { name: string; phone: string; email?: string };
  quote?: { label: string };
  rejectionReason: string;
  cancellationReason: string;
  canCancel: boolean;
  guide: (PublicGuide & {
    phone: string | null;
    contactRevealsAt: string | null;
    verified?: boolean;
    pricing?: { amount: number; unit: string }[];
  }) | null;
}

export interface GuideBooking extends RequestBase {
  customerName: string;
  customerPhone: string | null;
  contactRevealsAt: string | null;
}

export interface PageInfo {
  page: number;
  totalPages: number;
  hasNextPage: boolean;
}
