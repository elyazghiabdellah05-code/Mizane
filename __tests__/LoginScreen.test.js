jest.setTimeout(15000);

import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../src/context/ThemeContext';
import { AuthProvider } from '../src/context/AuthContext';
import LoginScreen from '../src/screens/LoginScreen';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(false)),
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve()),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA256' },
  digestStringAsync: jest.fn(() => Promise.resolve('hashed')),
  getRandomBytesAsync: jest.fn(() => Promise.resolve(new Uint8Array(16))),
}));

test("l'écran de connexion affiche les erreurs de validation en cas de champs vides", async () => {
  await render(
    <ThemeProvider>
      <AuthProvider>
        <LoginScreen navigation={{ navigate: jest.fn() }} />
      </AuthProvider>
    </ThemeProvider>
  );

  fireEvent.press(screen.getByText('Se connecter'));

  expect(await screen.findByText("L'adresse e-mail est obligatoire.")).toBeTruthy();
  expect(await screen.findByText('Le mot de passe est obligatoire.')).toBeTruthy();
  // Le compteur de tentatives n'apparaît qu'après un premier échec réel.
  expect(screen.queryByText(/Tentative/)).toBeNull();
});
