// In-memory expo-secure-store: the device keystore does not exist under Jest. Cleared before each test file.
const store = new Map();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k) => (store.has(k) ? store.get(k) : null)),
  setItemAsync: jest.fn(async (k, v) => void store.set(k, v)),
  deleteItemAsync: jest.fn(async (k) => void store.delete(k)),
  __reset: () => store.clear(),
}));

// expo-file-system and expo-sharing are native: an in-memory file list and a recorded share call.
const files = new Map();
jest.mock('expo-file-system', () => {
  class File {
    constructor(dir, name) {
      this.uri = `${dir.uri ?? dir}/${name}`;
    }
    get exists() {
      return files.has(this.uri);
    }
    create() {
      files.set(this.uri, '');
    }
    delete() {
      files.delete(this.uri);
    }
    write(text) {
      files.set(this.uri, text);
    }
    text() {
      return files.get(this.uri);
    }
  }
  return { File, Paths: { cache: { uri: 'file:///cache' } }, __files: files };
});
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => undefined) }));
