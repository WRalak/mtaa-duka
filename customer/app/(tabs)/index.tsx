import { NotBuilt, Skeleton, StateMessage } from '@mtaani/design-system/native';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { AreaNotServed } from '../../src/features/service-area/AreaNotServed';
import { useCoverage } from '../../src/features/service-area/useCoverage';

/**
 * C07 Home (slice C). After first sign-in, asks for location once (C05) if the phone hasn't been asked yet.
 * With location on, checks the point against the active service areas: outside every one → C06.
 */
export default function HomeScreen() {
  const { state, check } = useCoverage();
  useFocusEffect(
    useCallback(() => {
      void Location.getForegroundPermissionsAsync().then((p) => {
        if (p.status === Location.PermissionStatus.UNDETERMINED) router.push('/location');
        else void check();
      });
    }, [check]),
  );
  if (state.kind === 'checking') {
    return (
      <View className="flex-1 gap-3 bg-bg px-5 py-6">
        <Skeleton height={28} width="70%" />
        <Skeleton height={120} />
      </View>
    );
  }
  if (state.kind === 'failed') {
    return <StateMessage title="Couldn’t check your area" body="Check your connection and try again." actionLabel="Try again" onAction={() => void check()} />;
  }
  if (state.kind === 'done' && !state.coverage.served) {
    return (
      <AreaNotServed
        coverage={state.coverage}
        point={state.point}
        onDeliverElsewhere={() => router.push('/estate')}
        shopAppUrl={process.env.EXPO_PUBLIC_SHOP_APP_URL || undefined}
      />
    );
  }
  return <NotBuilt screen="C07" title="Home" slice="C" />;
}
