import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AreaNotServed, listNames, type Coverage } from '../src/features/service-area/AreaNotServed';

const mockPut = jest.fn();
let mockProfile: { smsUpdates?: boolean } = { smsUpdates: true };
jest.mock('@mtaani/auth', () => ({
  ...jest.requireActual('@mtaani/auth'),
  useAuth: () => ({ api: { PUT: mockPut }, session: { user: { phone: '254712345678' } }, me: { profile: mockProfile } }),
}));

const notServed: Coverage = { served: false, area: null, city: null, liveAreaNames: [], onWaitlist: false };
const point = { lat: -1.28, lng: 36.78 };

beforeEach(() => {
  jest.clearAllMocks();
  mockProfile = { smsUpdates: true };
});

test('listNames joins area names the way people say them', () => {
  expect(listNames([])).toBe('');
  expect(listNames(['A'])).toBe('A');
  expect(listNames(['A', 'B', 'C'])).toBe('A, B and C');
});

test('C06: with no live area yet, says so plainly and names no place', async () => {
  await render(<AreaNotServed coverage={notServed} point={point} onDeliverElsewhere={jest.fn()} />);
  expect(screen.getByText('We’re not in your area yet')).toBeOnTheScreen();
  expect(screen.getByText(/isn’t delivering anywhere yet/)).toBeOnTheScreen();
  expect(screen.queryByText('Own a shop here?')).toBeNull();
});

test('C06: names the live areas from the server', async () => {
  await render(<AreaNotServed coverage={{ ...notServed, liveAreaNames: ['Area One', 'Area Two'] }} point={point} onDeliverElsewhere={jest.fn()} />);
  expect(screen.getByText(/Mtaani is starting in Area One and Area Two/)).toBeOnTheScreen();
});

test('C06: "Tell me when it opens" joins the waitlist at this point and shows the SMS number', async () => {
  mockPut.mockResolvedValue({ data: { onWaitlist: true } });
  await render(<AreaNotServed coverage={notServed} point={point} onDeliverElsewhere={jest.fn()} />);
  expect(screen.getByText('SMS to +254 712 345 678')).toBeOnTheScreen();
  await fireEvent(screen.getByLabelText('Tell me when it opens'), 'valueChange', true);
  await waitFor(() => expect(mockPut).toHaveBeenCalledWith('/v1/coverage/waitlist', { body: { ...point, join: true } }));
  expect(screen.getByLabelText('Tell me when it opens')).toHaveProp('value', true);
});

test('C06: warns when SMS updates are off, since the promise is an SMS', async () => {
  mockProfile = { smsUpdates: false };
  await render(<AreaNotServed coverage={{ ...notServed, onWaitlist: true }} point={point} onDeliverElsewhere={jest.fn()} />);
  expect(screen.getByText(/SMS updates are off/)).toBeOnTheScreen();
});

test('C06: "Own a shop here?" appears only with a shop app link; "Deliver somewhere else" moves on', async () => {
  const elsewhere = jest.fn();
  await render(<AreaNotServed coverage={notServed} point={point} onDeliverElsewhere={elsewhere} shopAppUrl="https://play.google.com/store/apps/details?id=x" />);
  expect(screen.getByText('Own a shop here?')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Deliver somewhere else' }));
  expect(elsewhere).toHaveBeenCalled();
});
