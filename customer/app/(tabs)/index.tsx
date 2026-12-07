import { NotBuilt } from '@mtaani/design-system/native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect } from 'react';

/** C07 Home (slice C). After first sign-in, asks for location once (C05) if the phone hasn't been asked yet. */
export default function HomeScreen() {
  useEffect(() => {
    void Location.getForegroundPermissionsAsync().then((p) => {
      if (p.status === Location.PermissionStatus.UNDETERMINED) router.push('/location');
    });
  }, []);
  return <NotBuilt screen="C07" title="Home" slice="C" />;
}
