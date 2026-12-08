
/* -------------------------------------------------------------------------- */
/* Nested shapes                                                              */
/* -------------------------------------------------------------------------- */

export interface FeedbackUser {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
}

export interface FeedbackEvent {
  id: number;
  title: string;
  organizationId?: number;
}

/* -------------------------------------------------------------------------- */
/* Feedback                                                                   */
/* -------------------------------------------------------------------------- */

export interface Feedback {
  id: number;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string | null;
  userId: number;
  eventId: number;
  createdAt: string;

  user?: FeedbackUser;
  event?: FeedbackEvent;
}

/* -------------------------------------------------------------------------- */
/* Payloads                                                                   */
/* -------------------------------------------------------------------------- */

export interface CreateFeedbackPayload {
  rating: 1 | 2 | 3 | 4 | 5;
  comment?: string;
}

/* -------------------------------------------------------------------------- */
/* Responses                                                                  */
/* -------------------------------------------------------------------------- */

export interface CreateFeedbackResponse {
  message: string;
  feedback: Feedback;
}

export interface MyFeedbackResponse {
  submitted: boolean;
  feedback: Feedback | null;
}

/* -------------------------------------------------------------------------- */
/* Statistics                                                                 */
/* -------------------------------------------------------------------------- */

export interface FeedbackRatingDistribution {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export interface FeedbackStats {
  eventId: number;
  eventTitle: string;
  totalResponses: number;
  averageRating: number;
  ratingDistribution: FeedbackRatingDistribution;
}

/* -------------------------------------------------------------------------- */
/* Event feedback                                                             */
/* -------------------------------------------------------------------------- */

export type EventFeedbackResponse = Feedback[];
