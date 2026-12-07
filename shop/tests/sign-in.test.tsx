import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import ShopOnboarding from '../app/(auth)/index';
import PhoneScreen from '../app/(auth)/phone';
import CodeScreen from '../app/(auth)/code';

const mockAuth = { sendCode: jest.fn(), verifyCode: jest.fn() };
jest.mock('@mtaani/auth', () => ({ ...jest.requireActual('@mtaani/auth'), useAuth: () => mockAuth }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({ phone: '+254112345678' }) }));

beforeEach(() => {
  jest.clearAllMocks();
  (jest.requireMock('expo-secure-store') as { __reset(): void }).__reset();
});

test('S01: states the decided 8 % commission and both ways in lead to phone sign-in', async () => {
  await render(<ShopOnboarding />);
  expect(screen.getByText('To M-Pesa. Mtaani keeps 8% of item sales.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Register my shop' }));
  await fireEvent.press(screen.getByRole('button', { name: 'I work at a shop already' }));
  expect(router.push).toHaveBeenCalledTimes(2);
  expect(router.push).toHaveBeenCalledWith('/phone');
});

test('Shop sign-in: an 01… number is accepted and the code goes to its E.164 form', async () => {
  mockAuth.sendCode.mockResolvedValue({});
  await render(<PhoneScreen />);
  await fireEvent.changeText(screen.getByLabelText('Phone number'), '0112 345 678');
  await fireEvent.press(screen.getByRole('checkbox'));
  await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
  await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/code', params: { phone: '+254112345678' } }));
});

test('Shop sign-in: the code is verified for the number it was sent to', async () => {
  mockAuth.verifyCode.mockResolvedValue({});
  await render(<CodeScreen />);
  await fireEvent.changeText(screen.getByTestId('otp-input'), '654321');
  expect(mockAuth.verifyCode).toHaveBeenCalledWith('+254112345678', '654321');
});
