'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { FormEvent, ReactNode, ChangeEvent } from 'react';

import { useRouter } from 'next/navigation';

import api from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { getApiErrorMessage } from '@/lib/auth';
import { canCreateEvents } from '@/lib/permissions';

import type { CreateEventPayload } from '@/types/event';

interface CreateEventForm {
  title: string;
  description: string;
  location: string;
  image: string;
  startDate: string;
  endDate: string;
  organizationId: string;
}

interface CreateEventResponse {
  id: number;
  title: string;
  status?: string;
}

const MAX_TITLE_LENGTH = 200;
const MIN_TITLE_LENGTH = 3;

const MAX_DESCRIPTION_LENGTH = 5000;
const MIN_DESCRIPTION_LENGTH = 10;

const MAX_LOCATION_LENGTH = 500;
const MAX_IMAGE_URL_LENGTH = 1000;

const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const initialForm: CreateEventForm = {
  title: '',
  description: '',
  location: '',
  image: '',
  startDate: '',
  endDate: '',
  organizationId: '',
};

const display = {
  fontFamily:
    'var(--font-display), Inter, ui-sans-serif, system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.03em',
};

const inputClass =
  'h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400';

const labelClass = 'mb-2 block text-sm font-medium text-slate-700';

function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="transition-transform duration-200 group-hover:translate-x-0.5"
    >
      →
    </span>
  );
}

function validateImageUrl(value: string): boolean {
  if (!value) return true;

  try {
    const url = new URL(value);

    return (
      ['http:', 'https:'].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function parseLocalDate(value: string): Date | null {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

export default function CreateEventPage() {
  const router = useRouter();

  const {
    user,
    organizations,
    activeOrganization,
    loading: authLoading,
  } = useAuth();

  const submittingRef = useRef(false);
  const mountedRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<CreateEventForm>(initialForm);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageError, setImageError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const eventOrganizations = useMemo(
    () =>
      (organizations ?? []).filter((organization) =>
        canCreateEvents(organization),
      ),
    [organizations],
  );

  const selectedOrganization = useMemo(
    () =>
      eventOrganizations.find(
        (organization) =>
          String(organization.id) === form.organizationId,
      ) ?? null,
    [eventOrganizations, form.organizationId],
  );

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (authLoading || submitting) return;

    const currentSelectionIsValid = eventOrganizations.some(
      (organization) =>
        String(organization.id) === form.organizationId,
    );

    if (currentSelectionIsValid) return;

    const selected =
      eventOrganizations.find(
        (organization) =>
          organization.id === activeOrganization?.id,
      ) ?? eventOrganizations[0];

    setForm((current) => ({
      ...current,
      organizationId: selected ? String(selected.id) : '',
    }));
  }, [
    authLoading,
    submitting,
    eventOrganizations,
    activeOrganization?.id,
    form.organizationId,
  ]);

  useEffect(() => {
    if (imageFile) {
      const objectUrl = URL.createObjectURL(imageFile);

      setImagePreview(objectUrl);

      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }

    const imageUrl = form.image.trim();

    setImagePreview(
      imageUrl && validateImageUrl(imageUrl) ? imageUrl : '',
    );
  }, [imageFile, form.image]);

  const handleChange = useCallback(
    (field: keyof CreateEventForm, value: string) => {
      setForm((current) => ({
        ...current,
        [field]: value,
      }));

      setError('');
      setSuccess('');
    },
    [],
  );

  const handleImageFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];

      if (!file) return;

      setImageError('');
      setError('');

      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setImageError(
          'Only JPEG, PNG, and WebP images are allowed.',
        );

        event.target.value = '';
        return;
      }

      if (file.size <= 0) {
        setImageError('The selected image is empty.');
        event.target.value = '';
        return;
      }

      if (file.size > MAX_IMAGE_FILE_SIZE) {
        setImageError('Image size cannot exceed 5 MB.');
        event.target.value = '';
        return;
      }

      setImageFile(file);

      setForm((current) => ({
        ...current,
        image: '',
      }));

      setImageError('');
    },
    [],
  );

  const handleImageUrlChange = useCallback(
    (value: string) => {
      setImageFile(null);
      setImageError('');

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      handleChange('image', value);
    },
    [handleChange],
  );

  const removeEventImage = useCallback(() => {
    setImageFile(null);
    setImageError('');

    setForm((current) => ({
      ...current,
      image: '',
    }));

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const validateForm = useCallback((): CreateEventPayload | null => {
    const title = form.title.trim();
    const description = form.description.trim();
    const location = form.location.trim();
    const image = form.image.trim();
    const organizationId = Number(form.organizationId);

    if (title.length < MIN_TITLE_LENGTH) {
      setError('Event title must contain at least 3 characters.');
      return null;
    }

    if (title.length > MAX_TITLE_LENGTH) {
      setError('Event title cannot exceed 200 characters.');
      return null;
    }

    if (description.length < MIN_DESCRIPTION_LENGTH) {
      setError('Description must contain at least 10 characters.');
      return null;
    }

    if (description.length > MAX_DESCRIPTION_LENGTH) {
      setError('Description cannot exceed 5,000 characters.');
      return null;
    }

    if (location.length > MAX_LOCATION_LENGTH) {
      setError('Location cannot exceed 500 characters.');
      return null;
    }

    if (image.length > MAX_IMAGE_URL_LENGTH) {
      setError('Image URL cannot exceed 1,000 characters.');
      return null;
    }

    if (!imageFile && !validateImageUrl(image)) {
      setError('Please enter a valid HTTP or HTTPS image URL.');
      return null;
    }

    if (imageError) {
      setError(imageError);
      return null;
    }

    if (!form.startDate) {
      setError('Please select an event start date and time.');
      return null;
    }

    if (!form.endDate) {
      setError('Please select an event end date and time.');
      return null;
    }

    const startDate = parseLocalDate(form.startDate);
    const endDate = parseLocalDate(form.endDate);

    if (!startDate || !endDate) {
      setError('Please provide valid event dates.');
      return null;
    }

    if (startDate.getTime() <= Date.now()) {
      setError('The event start date must be in the future.');
      return null;
    }

    if (endDate.getTime() <= startDate.getTime()) {
      setError('The event end date must be after its start date.');
      return null;
    }

    if (
      !Number.isSafeInteger(organizationId) ||
      organizationId <= 0
    ) {
      setError('Please select a valid organization.');
      return null;
    }

    const organizationIsEligible = eventOrganizations.some(
      (organization) => organization.id === organizationId,
    );

    if (!organizationIsEligible) {
      setError(
        'You no longer have permission to create events for this organization. Please select another organization.',
      );
      return null;
    }

    const payload: CreateEventPayload = {
      title,
      description,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      organizationId,
    };

    if (location) {
      payload.location = location;
    }

    if (image && !imageFile) {
      payload.image = image;
    }

    return payload;
  }, [form, eventOrganizations, imageFile, imageError]);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (submittingRef.current) return;

    setError('');
    setSuccess('');

    if (authLoading) {
      setError('Please wait while your account is being loaded.');
      return;
    }

    if (!user) {
      setError('Please sign in before creating an event.');
      return;
    }

    if (eventOrganizations.length === 0) {
      setError(
        'You do not have permission to create events for any organization.',
      );
      return;
    }

    const payload = validateForm();

    if (!payload) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      let response;

      if (imageFile) {
        const formData = new FormData();

        Object.entries(payload).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            formData.append(key, String(value));
          }
        });

        formData.append('imageFile', imageFile);

        response = await api.post<CreateEventResponse>(
          '/events',
          formData,
        );
      } else {
        response = await api.post<CreateEventResponse>(
          '/events',
          payload,
        );
      }

      const createdEvent = response.data;

      if (
        !createdEvent ||
        !Number.isSafeInteger(createdEvent.id) ||
        createdEvent.id <= 0
      ) {
        throw new Error(
          'The server returned an invalid event response.',
        );
      }

      if (!mountedRef.current) return;

      setSuccess(
        'Event created successfully. Opening your event...',
      );

      router.replace(`/organizer/events/${createdEvent.id}`);
    } catch (err) {
      if (!mountedRef.current) return;

      setError(
        getApiErrorMessage(
          err,
          'Unable to create the event. Please try again.',
        ),
      );
    } finally {
      submittingRef.current = false;

      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

  if (authLoading) {
    return (
      <div className="eventx flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-5">
          <div className="relative h-11 w-11">
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
            <span className="absolute inset-3 rounded-full bg-indigo-600" />
          </div>

          <p className="text-sm font-medium text-slate-600">
            Loading account...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="eventx">
      {/* Ambient glow matching other pages */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[36rem] bg-[radial-gradient(ellipse_at_20%_0%,rgba(99,102,241,.08),transparent_55%),radial-gradient(ellipse_at_85%_10%,rgba(6,182,212,.08),transparent_50%)]"
      />

      <div className="relative z-10">
        {/* Page header */}
        <div className="mb-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            New event
          </p>

          <h1
            className="mt-5 text-3xl leading-tight tracking-[-.04em] text-slate-900 sm:text-4xl"
            style={display}
          >
            Create an event
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Set up the event details. It will be saved as a draft so you
            can review it before publishing.
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-6 text-rose-700"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
              !
            </span>
            <span className="flex-1">{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm leading-6 text-emerald-700"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
              ✓
            </span>
            <span className="flex-1">{success}</span>
          </div>
        )}

        {eventOrganizations.length === 0 ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center sm:p-12">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-2xl text-amber-600">
              !
            </div>

            <h2
              className="mt-5 text-xl tracking-[-.02em] text-slate-900"
              style={display}
            >
              No eligible organization
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
              You need an organization role with event creation
              permissions before you can create an event.
            </p>

            <button
              type="button"
              onClick={() => router.push('/organizer')}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px"
            >
              Back to workspace
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            aria-busy={submitting}
            className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
          >
            {/* ======================== LEFT: FORM ======================== */}
            <div className="space-y-6">
              {/* Details */}
              <FormSection
                number="1"
                title="Event details"
                description="The name and description people will see."
              >
                <div className="space-y-5">
                  <div>
                    <label htmlFor="title" className={labelClass}>
                      Event title
                    </label>

                    <input
                      id="title"
                      name="title"
                      value={form.title}
                      onChange={(e) =>
                        handleChange('title', e.target.value)
                      }
                      placeholder="AI & Future Science Expo 2026"
                      maxLength={MAX_TITLE_LENGTH}
                      autoComplete="off"
                      required
                      disabled={submitting}
                      className={inputClass}
                    />

                    <p className="mt-1.5 text-right text-xs text-slate-500">
                      {form.title.length}/{MAX_TITLE_LENGTH}
                    </p>
                  </div>

                  <div>
                    <label htmlFor="description" className={labelClass}>
                      Description
                    </label>

                    <textarea
                      id="description"
                      name="description"
                      value={form.description}
                      onChange={(e) =>
                        handleChange('description', e.target.value)
                      }
                      placeholder="Describe what participants can expect from this event..."
                      maxLength={MAX_DESCRIPTION_LENGTH}
                      rows={6}
                      required
                      disabled={submitting}
                      className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
                    />

                    <p className="mt-1.5 text-right text-xs text-slate-500">
                      {form.description.length}/{MAX_DESCRIPTION_LENGTH}{' '}
                      characters
                    </p>
                  </div>
                </div>
              </FormSection>

              {/* Schedule & location */}
              <FormSection
                number="2"
                title="Schedule & location"
                description="When and where the event takes place."
              >
                <div className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="startDate" className={labelClass}>
                        Start date & time
                      </label>

                      <input
                        id="startDate"
                        name="startDate"
                        type="datetime-local"
                        value={form.startDate}
                        onChange={(e) =>
                          handleChange('startDate', e.target.value)
                        }
                        required
                        disabled={submitting}
                        aria-describedby="date-help"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="endDate" className={labelClass}>
                        End date & time
                      </label>

                      <input
                        id="endDate"
                        name="endDate"
                        type="datetime-local"
                        value={form.endDate}
                        onChange={(e) =>
                          handleChange('endDate', e.target.value)
                        }
                        required
                        disabled={submitting}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <p
                    id="date-help"
                    className="text-xs leading-5 text-slate-500"
                  >
                    Times are interpreted in your local timezone and
                    converted to UTC before submission.
                  </p>

                  <div>
                    <label htmlFor="location" className={labelClass}>
                      Location{' '}
                      <span className="text-xs font-normal text-slate-500">
                        · optional
                      </span>
                    </label>

                    <input
                      id="location"
                      name="location"
                      value={form.location}
                      onChange={(e) =>
                        handleChange('location', e.target.value)
                      }
                      placeholder="AIUB Auditorium, Dhaka"
                      maxLength={MAX_LOCATION_LENGTH}
                      disabled={submitting}
                      className={inputClass}
                    />

                    <p className="mt-1.5 text-right text-xs text-slate-500">
                      {form.location.length}/{MAX_LOCATION_LENGTH}
                    </p>
                  </div>
                </div>
              </FormSection>

              {/* Image */}
              <FormSection
                number="3"
                title="Event image"
                description="Optional. Upload from your device or paste an image URL."
              >
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={submitting}
                      className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span aria-hidden="true">↑</span>
                      Upload from device
                    </button>

                    <button
                      type="button"
                      onClick={removeEventImage}
                      disabled={
                        submitting || (!imageFile && !form.image)
                      }
                      className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Remove image
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageFileChange}
                    disabled={submitting}
                    className="sr-only"
                    aria-label="Upload event image"
                  />

                  <div>
                    <label htmlFor="image" className={labelClass}>
                      Or use an image URL
                    </label>

                    <input
                      id="image"
                      name="image"
                      type="url"
                      inputMode="url"
                      value={form.image}
                      onChange={(e) =>
                        handleImageUrlChange(e.target.value)
                      }
                      placeholder="https://example.com/event-cover.jpg"
                      maxLength={MAX_IMAGE_URL_LENGTH}
                      disabled={submitting || Boolean(imageFile)}
                      className={inputClass}
                    />

                    <p className="mt-1.5 text-right text-xs text-slate-500">
                      {form.image.length}/{MAX_IMAGE_URL_LENGTH}
                    </p>
                  </div>

                  {imageError && (
                    <p role="alert" className="text-sm text-rose-600">
                      {imageError}
                    </p>
                  )}

                  {imageFile && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3">
                      <p className="break-all text-sm text-indigo-900">
                        Selected: {imageFile.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-600">
                        {(imageFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  )}

                  {imagePreview && (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs font-medium text-slate-600">
                          Image preview
                        </p>

                        <span className="text-xs font-medium text-emerald-600">
                          Preview
                        </span>
                      </div>

                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imagePreview}
                        alt="Event cover preview"
                        referrerPolicy="no-referrer"
                        className="max-h-72 w-full object-cover"
                        onError={() => {
                          setImageError(
                            'Unable to load this image. Please choose another image.',
                          );
                          setImagePreview('');
                        }}
                      />
                    </div>
                  )}

                  <p className="text-xs leading-5 text-slate-500">
                    JPEG, PNG, or WebP. Maximum 5 MB. Or provide an HTTP or
                    HTTPS image URL.
                  </p>
                </div>
              </FormSection>

              {/* Organization */}
              <FormSection
                number="4"
                title="Organization"
                description="Which organization will own and manage this event."
              >
                <div
                  className="space-y-2"
                  role="radiogroup"
                  aria-label="Choose an organization"
                >
                  {eventOrganizations.map((organization) => {
                    const isSelected =
                      form.organizationId === String(organization.id);

                    return (
                      <label
                        key={organization.id}
                        className={`group flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                          isSelected
                            ? 'border-indigo-300 bg-indigo-50/70'
                            : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50'
                        } ${submitting ? 'cursor-not-allowed opacity-60' : ''}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition ${
                            isSelected
                              ? 'border-indigo-500 bg-indigo-500'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && (
                            <span className="h-2 w-2 rounded-full bg-white" />
                          )}
                        </span>

                        <input
                          type="radio"
                          name="organization"
                          value={organization.id}
                          checked={isSelected}
                          onChange={(e) =>
                            handleChange(
                              'organizationId',
                              e.target.value,
                            )
                          }
                          disabled={submitting}
                          className="sr-only"
                        />

                        <div className="min-w-0 flex-1">
                          <div
                            className="text-sm font-semibold tracking-[-.01em] text-slate-900"
                            style={display}
                          >
                            {organization.name}
                          </div>

                          <div className="mt-1 flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                            <span className="text-xs font-medium text-indigo-700">
                              {organization.role}
                            </span>
                          </div>
                        </div>

                        {organization.counts && (
                          <div className="hidden shrink-0 text-right sm:block">
                            <p className="text-xs font-medium text-slate-700">
                              {organization.counts.events ?? 0} events
                            </p>

                            <p className="mt-0.5 text-xs text-slate-500">
                              {organization.counts.members ?? 0} members
                            </p>
                          </div>
                        )}
                      </label>
                    );
                  })}
                </div>

                {selectedOrganization && (
                  <p className="mt-4 text-xs text-slate-500">
                    This event will belong to{' '}
                    <span className="font-medium text-slate-700">
                      {selectedOrganization.name}
                    </span>
                    .
                  </p>
                )}
              </FormSection>
            </div>

            {/* ======================== RIGHT: STICKY SUMMARY ======================== */}
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-xs font-medium text-slate-500">
                  Draft summary
                </p>

                <h2
                  className="mt-2 break-words text-lg leading-tight tracking-[-.02em] text-slate-900"
                  style={display}
                >
                  {form.title.trim() || 'Untitled event'}
                </h2>

                <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Starts
                    </dt>
                    <dd className="mt-0.5 text-slate-900">
                      {form.startDate
                        ? new Date(form.startDate).toLocaleString(
                            'en-US',
                            {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            },
                          )
                        : '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Ends
                    </dt>
                    <dd className="mt-0.5 text-slate-900">
                      {form.endDate
                        ? new Date(form.endDate).toLocaleString(
                            'en-US',
                            {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            },
                          )
                        : '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Location
                    </dt>
                    <dd className="mt-0.5 break-words text-slate-900">
                      {form.location.trim() || '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Organization
                    </dt>
                    <dd className="mt-0.5 text-slate-900">
                      {selectedOrganization?.name ?? '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Image
                    </dt>
                    <dd className="mt-0.5 text-slate-900">
                      {imagePreview
                        ? imageFile
                          ? 'Uploaded file'
                          : 'Custom URL'
                        : 'Not set'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 space-y-2 border-t border-slate-100 pt-5">
                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      !selectedOrganization ||
                      authLoading
                    }
                    className="group flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                        />
                        Creating...
                      </>
                    ) : (
                      <>
                        Create draft event <Arrow />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => router.push('/organizer/events')}
                    disabled={submitting}
                    className="flex h-11 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  The event is created as a draft. You can publish it after
                  reviewing the details.
                </p>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   Form section
   ============================================================ */

function FormSection({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <div className="mb-6 flex items-start gap-4 border-b border-slate-100 pb-4">
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-sm font-bold text-indigo-600"
          style={display}
        >
          {number}
        </span>

        <div className="min-w-0 flex-1">
          <h2
            className="text-lg tracking-[-.02em] text-slate-900"
            style={display}
          >
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {description}
            </p>
          )}
        </div>
      </div>

      {children}
    </section>
  );
}