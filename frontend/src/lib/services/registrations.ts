
import api from '@/lib/api';

import type { MyRegistrationsResponse } from '@/types/registration';

export async function getMyRegistrations(): Promise<MyRegistrationsResponse> {
  const { data } = await api.get<MyRegistrationsResponse>(
    '/registrations/my',
  );

  return data;
}
