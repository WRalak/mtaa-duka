import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CodeScreen from '../app/(auth)/code';

const mockAuth = { sendCode: jest.fn(), verifyCode: jest.fn() };
jest.mock('@mtaani/auth', () => ({ ...jest.requireActual('@mtaani/auth'), useAuth: () => mockAuth }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: () => ({ phone: '+254712345678' }) }));

beforeEach(() => {
  jest.clearAllMocks();
  (jest.requireMock('expo-secure-store') as { __reset(): void }).__reset();
});

async function enter(code: string) {
  await fireEvent.changeText(screen.getByTestId('otp-input'), code);
}

test('C04: a complete code is verified for the number it was sent to', async () => {
  mockAuth.verifyCode.mockResolvedValue({});
  await render(<CodeScreen />);
  expect(screen.getByText('+254 712 345 678')).toBeOnTheScreen();
  await enter('123456');
  expect(mockAuth.verifyCode).toHaveBeenCalledWith('+254712345678', '123456');
});

test('C04: wrong codes count down, and the third locks code entry for 10 minutes', async () => {
  mockAuth.verifyCode.mockResolvedValue({ error: 'Wrong code.', wrongCode: true });
  await render(<CodeScreen />);
  await enter('111111');
  expect(await screen.findByText(/2 tries left/)).toBeOnTheScreen();
  await enter('222222');
  expect(await screen.findByText(/1 try left/)).toBeOnTheScreen();
  await enter('333333');
  expect(await screen.findByText('Too many wrong codes.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Verify' })).toBeDisabled();
  // The lock is stored on the device: a fresh screen for the same number is still locked and verifies nothing.
  await render(<CodeScreen />);
  await act(async () => {});
  await enter('444444');
  expect(mockAuth.verifyCode).toHaveBeenCalledTimes(3);
});

test('C04: "Resend code" appears after 60 seconds and sends a new code', async () => {
  jest.useFakeTimers();
  mockAuth.sendCode.mockResolvedValue({});
  await render(<CodeScreen />);
  expect(screen.getByText(/Resend code in/)).toBeOnTheScreen();
  await act(async () => { jest.advanceTimersByTime(61_000); });
  await fireEvent.press(screen.getByRole('button', { name: 'Resend code' }));
  expect(mockAuth.sendCode).toHaveBeenCalledWith('+254712345678');
  expect(screen.getByText(/Resend code in/)).toBeOnTheScreen();
  jest.useRealTimers();
});
