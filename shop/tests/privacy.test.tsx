import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import AccountTab from '../app/(tabs)/shop/index';
import PrivacyScreen from '../app/(tabs)/shop/privacy';

const mockGet = jest.fn();
const mockPost = jest.fn();
const mockSignOut = jest.fn();
const mockAuth = { api: { GET: (...a: unknown[]) => mockGet(...a), POST: (...a: unknown[]) => mockPost(...a) }, signOut: () => mockSignOut() };
jest.mock('../../shared/auth/src/AuthProvider', () => ({
  ...jest.requireActual('../../shared/auth/src/AuthProvider'),
  useAuth: () => mockAuth,
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const none = { status: 'none', requestedAt: null, scheduledFor: null, graceDays: 30, retained: [] };

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockResolvedValue({ data: none });
});

test('the account rows reach Privacy & my data and the legal texts, and log out', async () => {
  await render(<AccountTab />);
  await fireEvent.press(screen.getByRole('button', { name: /^Privacy & my data/ }));
  expect(router.push).toHaveBeenCalledWith('/shop/privacy');
  await fireEvent.press(screen.getByRole('button', { name: /^Terms & Privacy Policy/ }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/legal', params: { id: 'terms' } });
  await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
  expect(mockSignOut).toHaveBeenCalled();
});

test('deletion is requested for the shop account and says what this kind of account keeps', async () => {
  mockPost.mockResolvedValue({ data: { ...none, status: 'scheduled', scheduledFor: '2027-01-06T09:00:00Z' } });
  await render(<PrivacyScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: /Delete my account/ }));
  expect(screen.getByText('Sales, commission and payout records are kept for tax.')).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Type DELETE to confirm'), 'DELETE');
  await fireEvent.press(screen.getByRole('button', { name: 'Delete my account' }));
  await waitFor(() => expect(mockPost).toHaveBeenCalledWith('/v1/me/deletion', { body: { app: 'shop', confirm: 'DELETE' } }));
  expect(await screen.findByText('Your account will be deleted on 6 January 2027')).toBeOnTheScreen();
});

test('a staff account is told it is closed by an administrator', async () => {
  mockPost.mockResolvedValue({ error: { error: { code: 'STAFF_ACCOUNT', message: 'x' } } });
  await render(<PrivacyScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: /Delete my account/ }));
  await fireEvent.changeText(screen.getByLabelText('Type DELETE to confirm'), 'DELETE');
  await fireEvent.press(screen.getByRole('button', { name: 'Delete my account' }));
  expect(await screen.findByText(/closed by an administrator/)).toBeOnTheScreen();
});
