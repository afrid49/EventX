
import type { EventStatus } from './event';

/* -------------------------------------------------------------------------- */
/* Nested shapes                                                              */
/* -------------------------------------------------------------------------- */

export interface CertificateEvent {
  id: number;
  title: string;
  description?: string | null;
  location?: string | null;
  startDate: string;
  endDate: string;
  organizationId: number;
  organizerId?: number;
  status?: EventStatus;
}

export interface CertificateUser {
  id: number;
  name: string;
  email: string;
}

/* -------------------------------------------------------------------------- */
/* Certificate                                                                */
/* -------------------------------------------------------------------------- */

export interface Certificate {
  id: number;
  certificateNo: string;
  userId: number;
  eventId: number;
  issuedAt: string;
  user?: CertificateUser;
  event?: CertificateEvent;
}

/* -------------------------------------------------------------------------- */
/* Responses                                                                  */
/* -------------------------------------------------------------------------- */

export interface GenerateCertificateResponse {
  message: string;
  certificate: Certificate;
  participant: CertificateUser;
  event: CertificateEvent;
}

export type MyCertificatesResponse = Certificate[];

/* -------------------------------------------------------------------------- */
/* Event-side                                                                 */
/* -------------------------------------------------------------------------- */

export interface EventCertificate {
  id: number;
  certificateNo: string;
  issuedAt: string;
  userId: number;
  eventId: number;
  user: CertificateUser;
}

export type EventCertificatesResponse = EventCertificate[];

/* -------------------------------------------------------------------------- */
/* Certificate details                                                        */
/* -------------------------------------------------------------------------- */

export type CertificateDetailsResponse = Certificate;

/* -------------------------------------------------------------------------- */
/* PDF                                                                        */
/* -------------------------------------------------------------------------- */

export type CertificatePdfResponse = Blob;
