import { Button, Screen, Text, Toast } from '@mtaani/design-system/native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

/**
 * C05 Location permission (foreground only). The radius figure in the frame (3 km) conflicts with the
 * configured coverage (B-1), so the copy doesn't state a distance; the "shops open near you" count arrives with slice C.
 */
export default function LocationPermission() {
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Screen className="py-6">
      <View className="h-[180px] items-center justify-center rounded-lg bg-green-50">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-green-700">
          <Text color="white" weight={800}>You</Text>
        </View>
      </View>
      <Text variant="title">Find shops near you</Text>
      <Text color="ink2">We use your location to show shops near you and guide your rider to the gate. We never share it with shops.</Text>
      {denied ? <Toast tone="warn" title="Location is off." body="You can type your estate instead, or allow location later in your phone’s settings." /> : null}
      <View className="flex-1" />
      <Button
        label="Use my location"
        busy={busy}
        busyLabel="Asking…"
        onPress={async () => {
          setBusy(true);
          const { status } = await Location.requestForegroundPermissionsAsync();
          setBusy(false);
          if (status === 'granted') router.back();
          else setDenied(true);
        }}
      />
      <Button label="Type my estate instead" kind="ghost" onPress={() => router.replace('/estate')} />
    </Screen>
  );
}
