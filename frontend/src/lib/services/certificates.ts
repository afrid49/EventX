
import api from '@/lib/api';

import type { MyCertificatesResponse } from '@/types/certificate';

export async function getMyCertificates(): Promise<MyCertificatesResponse> {
  const { data } = await api.get<MyCertificatesResponse>(
    '/certificates/my',
  );

  return data;
}
