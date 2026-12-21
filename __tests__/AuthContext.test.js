jest.setTimeout(20000);

import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth, MAX_ATTEMPTS } from '../src/context/AuthContext';

const mockStore = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((k) => Promise.resolve(k in mockStore ? mockStore[k] : null)),
  setItem: jest.fn((k, v) => { mockStore[k] = v; return Promise.resolve(); }),
  removeItem: jest.fn((k) => { delete mockStore[k]; return Promise.resolve(); }),
}));
jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(false)),
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve()),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
let mockRand = 0;
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA256' },
  digestStringAsync: jest.fn((_a, s) => Promise.resolve(require('crypto').createHash('sha256').update(s).digest('hex'))),
  getRandomBytesAsync: jest.fn(() => Promise.resolve(new Uint8Array(16).fill(++mockRand))),
}));

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

async function setup() {
  const hook = await renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(hook.result.current.status).not.toBe('loading'));
  return hook;
}

beforeEach(() => { Object.keys(mockStore).forEach((k) => delete mockStore[k]); });

const NEW = { name: 'Sara', email: 'sara@test.ma', password: 'motdepasse1', confirm: 'motdepasse1' };

test("l'inscription refuse un mot de passe trop court ou non confirmé", async () => {
  const { result } = await setup();
  let r;
  await act(async () => { r = await result.current.register({ ...NEW, password: 'abc', confirm: 'abc' }); });
  expect(r.ok).toBe(false);
  await act(async () => { r = await result.current.register({ ...NEW, confirm: 'autre' }); });
  expect(r.ok).toBe(false);
  expect(result.current.status).toBe('signedOut');
});

test('le mot de passe est stocké salé et haché, jamais en clair', async () => {
  const { result } = await setup();
  await act(async () => { await result.current.register(NEW); });
  expect(result.current.status).toBe('signedIn');
  const raw = mockStore['mizane:users'];
  expect(raw).not.toContain('motdepasse1');
  const [user] = Object.values(JSON.parse(raw));
  expect(user.salt).toBeTruthy();
  expect(user.passwordHash).toMatch(/^[0-9a-f]{64}$/);
});

test('deux comptes avec le même mot de passe ont des hachés différents (sel)', async () => {
  const { result } = await setup();
  await act(async () => { await result.current.register(NEW); });
  await act(async () => { await result.current.signOut(); });
  await act(async () => { await result.current.register({ ...NEW, name: 'Omar', email: 'omar@test.ma' }); });
  const users = Object.values(JSON.parse(mockStore['mizane:users']));
  expect(users).toHaveLength(2);
  const hashes = users.map((u) => u.passwordHash);
  expect(hashes[0]).not.toBe(hashes[1]);
});

test(`verrouillage après ${MAX_ATTEMPTS} échecs, même avec le bon mot de passe`, async () => {
  const { result } = await setup();
  await act(async () => { await result.current.register(NEW); });
  await act(async () => { await result.current.signOut(); });
  let r;
  for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
    await act(async () => { r = await result.current.login({ email: NEW.email, password: 'mauvais123' }); });
    expect(r.ok).toBe(false);
  }
  expect(r.locked).toBe(true);
  await act(async () => { r = await result.current.login({ email: NEW.email, password: NEW.password }); });
  expect(r.ok).toBe(false);
  expect(r.locked).toBe(true);
});

test('suppression du compte : utilisateur supprimé, mot de passe exigé', async () => {
  const { result } = await setup();
  await act(async () => { await result.current.register(NEW); });
  let r;
  await act(async () => { r = await result.current.deleteAccount('faux-mot-de-passe'); });
  expect(r.ok).toBe(false);
  await act(async () => { r = await result.current.deleteAccount(NEW.password); });
  expect(r.ok).toBe(true);
  expect(result.current.status).toBe('signedOut');
  expect(Object.keys(JSON.parse(mockStore['mizane:users'] || '{}'))).toHaveLength(0);
});
