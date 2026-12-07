import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import PhoneScreen from '../app/(auth)/phone';

const mockSendCode = jest.fn();
jest.mock('@mtaani/auth', () => ({ ...jest.requireActual('@mtaani/auth'), useAuth: () => ({ sendCode: mockSendCode }) }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

beforeEach(() => jest.clearAllMocks());

async function fill(number: string) {
  await render(<PhoneScreen />);
  await fireEvent.changeText(screen.getByLabelText('Phone number'), number);
  await fireEvent.press(screen.getByRole('checkbox'));
}

test('C03: "Send code" stays off until the number is valid and Terms are accepted', async () => {
  await render(<PhoneScreen />);
  expect(screen.getByRole('button', { name: 'Send code' })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Phone number'), '0712 345 678');
  expect(screen.getByRole('button', { name: 'Send code' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('checkbox'));
  expect(screen.getByRole('button', { name: 'Send code' })).toBeEnabled();
});

test('C03: sends the code to the E.164 number and opens code entry', async () => {
  mockSendCode.mockResolvedValue({});
  await fill('0712 345 678');
  await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
  await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/code', params: { phone: '+254712345678' } }));
  expect(mockSendCode).toHaveBeenCalledWith('+254712345678');
});

test('C03: shows the send error and stays on the screen', async () => {
  mockSendCode.mockResolvedValue({ error: 'Too many codes requested. Wait a few minutes and try again.' });
  await fill('712345678');
  await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
  expect(await screen.findByText('Too many codes requested. Wait a few minutes and try again.')).toBeOnTheScreen();
  expect(router.push).not.toHaveBeenCalled();
});

test('C03: an invalid number shows the format hint after leaving the field', async () => {
  await render(<PhoneScreen />);
  const input = screen.getByLabelText('Phone number');
  await fireEvent.changeText(input, '0812');
  await fireEvent(input, 'blur');
  expect(screen.getByText('That doesn’t look like a Kenyan mobile number. It should start with 7 or 1.')).toBeOnTheScreen();
});
