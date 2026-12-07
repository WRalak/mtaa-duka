import { useAuth } from '@mtaani/auth';
import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import type { Coverage } from './AreaNotServed';

export type CoverageState =
  | { kind: 'unknown' }
  | { kind: 'checking' }
  | { kind: 'no-location' }
  | { kind: 'failed' }
  | { kind: 'done'; coverage: Coverage; point: { lat: number; lng: number } };

/** Where the customer is, and whether an active service area covers that point (server-side polygon check). */
export function useCoverage() {
  const { api } = useAuth();
  const [state, setState] = useState<CoverageState>({ kind: 'unknown' });
  const check = useCallback(async () => {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== Location.PermissionStatus.GRANTED) {
      setState({ kind: 'no-location' });
      return;
    }
    setState({ kind: 'checking' });
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const { data, error } = await api.GET('/v1/coverage', { params: { query: point } });
      if (error || !data) setState({ kind: 'failed' });
      else setState({ kind: 'done', coverage: data as Coverage, point });
    } catch {
      setState({ kind: 'failed' });
    }
  }, [api]);
  return { state, check };
}
