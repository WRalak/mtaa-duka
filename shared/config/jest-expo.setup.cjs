// In-memory expo-secure-store: the device keystore does not exist under Jest. Cleared before each test file.
const store = new Map();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k) => (store.has(k) ? store.get(k) : null)),
  setItemAsync: jest.fn(async (k, v) => void store.set(k, v)),
  deleteItemAsync: jest.fn(async (k) => void store.delete(k)),
  __reset: () => store.clear(),
}));
