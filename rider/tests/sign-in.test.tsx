import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import RiderOnboarding from '../app/(auth)/index';
import PhoneScreen from '../app/(auth)/phone';
import CodeScreen from '../app/(auth)/code';

const mockAuth = { sendCode: jest.fn(), verifyCode: jest.fn() };
jest.mock('@mtaani/auth', () => ({ ...jest.requireActual('@mtaani/auth'), useAuth: () => mockAuth }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ phone: '+254712345678' }) }));

beforeEach(() => {
  jest.clearAllMocks();
  (jest.requireMock('expo-secure-store') as { __reset(): void }).__reset();
});

test('R01: lists the documents a rider needs and starts sign-up by phone', async () => {
  await render(<RiderOnboarding />);
  for (const doc of ['National ID', 'Driving licence (class A)', 'Valid insurance sticker']) expect(screen.getByText(doc)).toBeOnTheScreen();
  // Pay frequency is undecided (B-7): the headline must not promise it.
  expect(screen.queryByText(/paid daily/i)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Start sign-up' }));
  expect(router.push).toHaveBeenCalledWith('/phone');
});

test('R23: sends the code and opens code entry', async () => {
  mockAuth.sendCode.mockResolvedValue({});
  await render(<PhoneScreen />);
  await fireEvent.changeText(screen.getByLabelText('Phone number'), '712 345 678');
  await fireEvent.press(screen.getByRole('checkbox'));
  await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
  await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/code', params: { phone: '+254712345678' } }));
});

test('R24: a wrong code shows the tries left; "Change" goes back to the number', async () => {
  mockAuth.verifyCode.mockResolvedValue({ error: 'Wrong code.', wrongCode: true });
  await render(<CodeScreen />);
  await fireEvent.changeText(screen.getByTestId('otp-input'), '000000');
  expect(await screen.findByText(/2 tries left/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Change'));
  expect(router.back).toHaveBeenCalled();
});
