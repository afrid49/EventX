export type EventStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

/* -------------------------------------------------------------------------- */
/* Nested shapes                                                              */
/* -------------------------------------------------------------------------- */

export interface EventOrganization {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  logo?: string | null;
}

export interface EventOrganizer {
  id: number;
  name: string;
  email?: string;
}

export interface EventCounts {
  registrations: number;
}

/* -------------------------------------------------------------------------- */
/* Event                                                                      */
/* -------------------------------------------------------------------------- */

export interface Event {
  id: number;
  title: string;
  description: string;
  location: string | null;
  image: string | null;
  startDate: string;
  endDate: string;
  status: EventStatus;
  organizationId: number;
  organizerId: number;
  createdAt: string;
  updatedAt: string;

  organization?: EventOrganization;
  organizer?: EventOrganizer;

  _count?: EventCounts;
}

/* -------------------------------------------------------------------------- */
/* Payloads                                                                   */
/* -------------------------------------------------------------------------- */

export interface CreateEventPayload {
  title: string;
  description: string;
  location?: string;
  image?: string;
  startDate: string;
  endDate: string;
  organizationId: number;
}

export interface UpdateEventPayload {
  title?: string;
  description?: string;
  location?: string;
  image?: string;
  startDate?: string;
  endDate?: string;
}

/* -------------------------------------------------------------------------- */
/* Responses                                                                  */
/* -------------------------------------------------------------------------- */

export type EventActionResponse = Event;
export type PublicEventsResponse = Event[];
export type PublicEventResponse = Event;
export type MyEventsResponse = Event[];

export interface DeleteEventResponse {
  message: string;
}
