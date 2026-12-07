import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import MeScreen from '../app/(tabs)/me/index';

const mockPatch = jest.fn();
const mockRefreshMe = jest.fn();
const mockSignOut = jest.fn();
jest.mock('@mtaani/auth', () => ({
  ...jest.requireActual('@mtaani/auth'),
  useAuth: () => ({
    session: { user: { phone: '254712345678', created_at: '2026-11-02T08:00:00Z' } },
    me: { id: 'u1', roles: ['customer'], profile: { fullName: 'Wanjiku Kamau', locale: 'en', phoneMasked: null, dataSaver: false, smsUpdates: true } },
    api: { PATCH: mockPatch },
    refreshMe: mockRefreshMe,
    signOut: mockSignOut,
  }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

beforeEach(() => jest.clearAllMocks());

test('C38: shows the profile from the session and the API', async () => {
  await render(<MeScreen />);
  expect(screen.getByText('WK')).toBeOnTheScreen();
  expect(screen.getByText('Wanjiku Kamau')).toBeOnTheScreen();
  expect(screen.getByText(/\+254 712 345 678 · since Nov 2026/)).toBeOnTheScreen();
  expect(screen.getByLabelText('Data saver')).toHaveProp('value', false);
  expect(screen.getByLabelText('SMS updates')).toHaveProp('value', true);
});

test('C38: turning on data saver saves it through the API, then reloads the profile', async () => {
  mockPatch.mockResolvedValue({ data: {}, error: undefined });
  await render(<MeScreen />);
  await fireEvent(screen.getByLabelText('Data saver'), 'valueChange', true);
  await waitFor(() => expect(mockRefreshMe).toHaveBeenCalled());
  expect(mockPatch).toHaveBeenCalledWith('/v1/me', { body: { dataSaver: true } });
});

test('C38: a failed save shows the API message and keeps the old value', async () => {
  mockPatch.mockResolvedValue({ error: { error: { code: 'SERVICE_UNAVAILABLE', message: 'We couldn’t save that. Try again.' } } });
  await render(<MeScreen />);
  await fireEvent(screen.getByLabelText('SMS updates'), 'valueChange', false);
  expect(await screen.findByText('We couldn’t save that. Try again.')).toBeOnTheScreen();
  expect(mockRefreshMe).not.toHaveBeenCalled();
});

test('C38: log out signs out of Supabase', async () => {
  await render(<MeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
  expect(mockSignOut).toHaveBeenCalled();
});
