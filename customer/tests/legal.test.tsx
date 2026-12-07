import { LegalMarkdown } from '@mtaani/auth';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LegalScreen from '../app/legal';

const mockGet = jest.fn();
const mockAuth = { api: { GET: (...a: unknown[]) => mockGet(...a) } };
jest.mock('../../shared/auth/src/AuthProvider', () => ({
  ...jest.requireActual('../../shared/auth/src/AuthProvider'),
  useAuth: () => mockAuth,
}));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ id: 'privacy' }) }));

const doc = (id: 'terms' | 'privacy', status: 'draft' | 'approved' = 'draft') => ({
  data: { id, title: id, version: 'draft-2026-12-07', status, legalEntityName: null, updatedOn: '2026-12-07', markdown: `> DRAFT\n\n# ${id === 'terms' ? 'Terms of Service' : 'Privacy Policy'}\n\nRun by **[Registered legal entity name — pending confirmation]**.\n\n- Phone number\n- Name` },
});

beforeEach(() => jest.clearAllMocks());

test('C47: opens the requested document from the server with the draft banner', async () => {
  mockGet.mockImplementation(async (_p: string, o: { params: { path: { id: 'terms' | 'privacy' } } }) => doc(o.params.path.id));
  await render(<LegalScreen />);
  expect(await screen.findByText('Privacy Policy')).toBeOnTheScreen();
  expect(screen.getByText(/Awaiting review by Kenyan legal counsel/)).toBeOnTheScreen();
  expect(screen.getByText('[Registered legal entity name — pending confirmation]')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Terms' }));
  expect(await screen.findByText('Terms of Service')).toBeOnTheScreen();
});

test('C47: an approved document has no draft banner', async () => {
  mockGet.mockResolvedValue(doc('privacy', 'approved'));
  await render(<LegalScreen />);
  expect(await screen.findByText('Privacy Policy')).toBeOnTheScreen();
  expect(screen.queryByText(/Awaiting review/)).toBeNull();
});

test('renders bullets and bold, and leaves the quoted draft notice to the banner', async () => {
  await render(<LegalMarkdown markdown={'> DRAFT notice\n\n## Heading\n\n- one\n- **two**'} />);
  expect(screen.getByText('Heading')).toBeOnTheScreen();
  expect(screen.getByText('two')).toBeOnTheScreen();
  expect(screen.queryByText(/DRAFT notice/)).toBeNull();
});
