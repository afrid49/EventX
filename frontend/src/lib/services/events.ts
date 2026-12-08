
import api from '@/lib/api';

import type { PublicEventsResponse } from '@/types/event';

export async function getPublicEvents(): Promise<PublicEventsResponse> {
  const { data } = await api.get<PublicEventsResponse>('/events');

  return data;
}
