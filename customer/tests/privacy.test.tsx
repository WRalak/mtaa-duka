import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import PrivacyScreen from '../app/(tabs)/me/privacy';

const mockGet = jest.fn();
const mockPost = jest.fn();
const mockDelete = jest.fn();
// PrivacyAndData reads the session from the provider module itself, so that module is the one replaced.
// One api object for the whole test, as the real provider memoises it.
const mockAuth = { api: { GET: (...a: unknown[]) => mockGet(...a), POST: (...a: unknown[]) => mockPost(...a), DELETE: (...a: unknown[]) => mockDelete(...a) } };
jest.mock('../../shared/auth/src/AuthProvider', () => ({
  ...jest.requireActual('../../shared/auth/src/AuthProvider'),
  useAuth: () => mockAuth,
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const retained = [{ category: 'Payments and refunds', why: 'Needed for tax and to settle disputes.', period: 'Period set by law — awaiting legal confirmation' }];
const none = { status: 'none', requestedAt: null, scheduledFor: null, graceDays: 30, retained };
const scheduled = { ...none, status: 'scheduled', requestedAt: '2026-12-07T09:00:00Z', scheduledFor: '2027-01-06T09:00:00Z' };

beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockImplementation(async (path: string) => (path === '/v1/me/deletion' ? { data: none } : { data: '{"profile":{}}', response: { status: 200 } }));
});

test('C44: lists download, Terms, Privacy and delete; legal rows open the reader', async () => {
  await render(<PrivacyScreen />);
  expect(await screen.findByText('Privacy & my data')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /Privacy Policy/ }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/legal', params: { id: 'privacy' } });
});

test('C44: "Download my data" saves the API export as a JSON file and opens the share sheet', async () => {
  await render(<PrivacyScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: /Download my data/ }));
  await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalled());
  expect(mockGet).toHaveBeenCalledWith('/v1/me/export', { params: { query: { app: 'customer' } }, parseAs: 'text' });
  const [uri, opts] = (Sharing.shareAsync as jest.Mock).mock.calls[0];
  expect(uri).toMatch(/^file:\/\/\/cache\/mtaani-my-data-\d{4}-\d{2}-\d{2}\.json$/);
  expect(opts).toMatchObject({ mimeType: 'application/json' });
  expect(await screen.findByText('Your data file is ready.')).toBeOnTheScreen();
});

test('C44: too many exports in an hour says so', async () => {
  mockGet.mockImplementation(async (path: string) => (path === '/v1/me/deletion' ? { data: none } : { error: { error: { code: 'RATE_LIMITED' } }, response: { status: 429 } }));
  await render(<PrivacyScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: /Download my data/ }));
  expect(await screen.findByText(/several times this hour/)).toBeOnTheScreen();
});

test('C45: deletion needs DELETE typed, shows what is kept, then schedules with the 30-day date (C46)', async () => {
  mockPost.mockResolvedValue({ data: scheduled });
  await render(<PrivacyScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: /Delete my account/ }));
  expect(screen.getByText('Payments and refunds')).toBeOnTheScreen();
  expect(screen.getByText(/awaiting legal confirmation/)).toBeOnTheScreen();
  const confirm = screen.getByRole('button', { name: 'Delete my account' });
  expect(confirm).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Type DELETE to confirm'), 'delete');
  expect(confirm).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Type DELETE to confirm'), 'DELETE');
  await fireEvent.press(screen.getByRole('button', { name: 'Delete my account' }));
  await waitFor(() => expect(mockPost).toHaveBeenCalledWith('/v1/me/deletion', { body: { app: 'customer', confirm: 'DELETE' } }));
  expect(await screen.findByText('Your account will be deleted on 6 January 2027')).toBeOnTheScreen();
});

test('C46: "Keep my account" cancels the scheduled deletion', async () => {
  mockGet.mockResolvedValue({ data: scheduled });
  mockDelete.mockResolvedValue({ data: { ...none, status: 'cancelled' } });
  await render(<PrivacyScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Keep my account' }));
  expect(await screen.findByText('Your account will stay. Nothing was deleted.')).toBeOnTheScreen();
  expect(mockDelete).toHaveBeenCalledWith('/v1/me/deletion');
});

test('a load failure offers a retry', async () => {
  mockGet.mockResolvedValueOnce({ error: { error: { code: 'SERVICE_UNAVAILABLE' } } });
  await render(<PrivacyScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Privacy & my data')).toBeOnTheScreen();
});
