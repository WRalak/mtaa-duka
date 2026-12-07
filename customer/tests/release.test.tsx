import { ReleaseGate, type ReleaseStatus } from '@mtaani/auth';
import { AppVariantProvider, Text } from '@mtaani/design-system/native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

const base: ReleaseStatus = {
  app: 'customer', platform: 'android', installedVersion: '1.1.9', minimumSupportedVersion: '1.2.0', latestVersion: '1.3.0',
  updateRequired: false, updateAvailable: false, storeUrl: 'https://play.google.com/store/apps/details?id=ke.mtaani.customer', message: null,
};

function gate(check: jest.Mock, extra: Partial<React.ComponentProps<typeof ReleaseGate>> = {}) {
  return render(
    <AppVariantProvider value="customer">
      <ReleaseGate app="customer" appName="Mtaani" apiUrl="https://api.example" forcedByApi={false} check={check} {...extra}>
        <Text>Home</Text>
      </ReleaseGate>
    </AppVariantProvider>,
  );
}

beforeEach(() => jest.restoreAllMocks());

test('CP-17: below the minimum the app is blocked and the update screen shows the versions and message', async () => {
  const check = jest.fn().mockResolvedValue({ ...base, updateRequired: true, message: 'This update fixes checkout.' });
  await gate(check);
  expect(await screen.findByText('Update Mtaani to keep going')).toBeOnTheScreen();
  expect(screen.getByText('This update fixes checkout.')).toBeOnTheScreen();
  expect(screen.getByText('You have 1.1.9. You need 1.2.0 or newer.')).toBeOnTheScreen();
  expect(screen.queryByText('Home')).toBeNull();
});

test('CP-17: "Update now" opens the store; if the store can’t open, says how to find the app', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('no store'));
  await gate(jest.fn().mockResolvedValue({ ...base, updateRequired: true }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Update now' }));
  expect(open).toHaveBeenCalledWith(base.storeUrl);
  expect(await screen.findByText(/Couldn’t open the store/)).toBeOnTheScreen();
});

test('CP-17: "I’ve updated — try again" checks again and lets the person in once the version is supported', async () => {
  const check = jest.fn().mockResolvedValueOnce({ ...base, updateRequired: true }).mockResolvedValue({ ...base, installedVersion: '1.3.0' });
  await gate(check);
  await fireEvent.press(await screen.findByRole('button', { name: 'I’ve updated — try again' }));
  expect(await screen.findByText('Home')).toBeOnTheScreen();
});

test('a 426 from any API call blocks the app even if the release check could not be made', async () => {
  await gate(jest.fn().mockResolvedValue(null), { forcedByApi: true });
  expect(await screen.findByText('Update Mtaani to keep going')).toBeOnTheScreen();
});

test('if the release check fails (offline), the app carries on', async () => {
  const check = jest.fn().mockResolvedValue(null);
  await gate(check);
  await waitFor(() => expect(check).toHaveBeenCalled());
  expect(screen.getByText('Home')).toBeOnTheScreen();
});

test('C49: an optional update is offered and can be dismissed', async () => {
  await gate(jest.fn().mockResolvedValue({ ...base, installedVersion: '1.2.5', updateAvailable: true }));
  expect(await screen.findByText('A new version of Mtaani is ready')).toBeOnTheScreen();
  // The sheet is modal for screen readers, so the screen behind it is hidden from them until it closes.
  expect(screen.getByText('Home', { includeHiddenElements: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Not now' }));
  expect(screen.getByText('Home')).toBeOnTheScreen();
  expect(screen.queryByText('A new version of Mtaani is ready')).toBeNull();
});

test('RP-12: while held (a rider on a job), the block waits', async () => {
  await gate(jest.fn().mockResolvedValue({ ...base, updateRequired: true }), { holdWhile: true });
  await waitFor(() => expect(screen.getByText('Home')).toBeOnTheScreen());
  expect(screen.queryByText('Update Mtaani to keep going')).toBeNull();
});
