
export type RegistrationStatus =
  | 'REGISTERED'
  | 'ATTENDED'
  | 'CANCELLED';

export type EventStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

/* -------------------------------------------------------------------------- */
/* Nested shapes                                                              */
/* -------------------------------------------------------------------------- */

export interface RegistrationEvent {
  id: number;
  title: string;
  description?: string | null;
  location: string | null;
  image?: string | null;
  startDate: string;
  endDate: string;
  status?: EventStatus;
  organizationId?: number;
}

export interface RegistrationParticipant {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
}

/* -------------------------------------------------------------------------- */
/* Registration                                                              */
/* -------------------------------------------------------------------------- */

export interface Registration {
  id: number;
  userId: number;
  eventId: number;
  status: RegistrationStatus;
  registeredAt: string;
  event?: RegistrationEvent;
}

/* -------------------------------------------------------------------------- */
/* Action responses                                                           */
/* -------------------------------------------------------------------------- */

export type RegisterEventResponse = Registration;
export type CancelRegistrationResponse = Registration;
export type MyRegistrationsResponse = Registration[];

/* -------------------------------------------------------------------------- */
/* Event-side                                                                 */
/* -------------------------------------------------------------------------- */

export interface EventRegistration {
  id: number;
  status: RegistrationStatus;
  registeredAt: string;
  userId: number;
  user: RegistrationParticipant;
}

export type EventRegistrationsResponse = EventRegistration[];

/* -------------------------------------------------------------------------- */
/* Registration statistics                                                    */
/* -------------------------------------------------------------------------- */

export interface RegistrationStats {
  eventId: number;
  totalRegistrations: number;
  registered: number;
  attended: number;
  cancelled: number;
}

/* -------------------------------------------------------------------------- */
/* Attendance                                                                 */
/* -------------------------------------------------------------------------- */

export interface AttendanceResponse {
  id: number;
  status: RegistrationStatus;
  registeredAt: string;
  user: RegistrationParticipant;
  event: {
    id: number;
    title: string;
  };
}

export type MarkAttendanceResponse = AttendanceResponse;

/* -------------------------------------------------------------------------- */
/* Check-in                                                                   */
/* -------------------------------------------------------------------------- */

export interface CheckInPayload {
  token: string;
}

export interface CheckInEvent {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
}

export interface CheckInRegistration {
  id: number;
  status: RegistrationStatus;
  registeredAt: string;
  participant: RegistrationParticipant;
  event: CheckInEvent;
}

export interface CheckInResponse {
  message: string;
  alreadyAttended: boolean;
  registration: CheckInRegistration;
}
