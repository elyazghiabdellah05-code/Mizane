import React, { createContext, useContext, useEffect, useReducer, useCallback, useMemo } from 'react';
import * as Crypto from 'expo-crypto';
import { get, set, remove } from '../storage/storage';
import { getSecure, setSecure, removeSecure } from '../storage/secureStorage';
import { KEYS } from '../storage/keys';
import {
  validateName,
  validateEmail,
  validatePassword,
  validateConfirm,
} from '../utils/validation';

export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 5 * 60 * 1000;

const initialState = {
  user: null,
  status: 'loading', // 'loading' | 'signedOut' | 'signedIn'
  error: null,
  introSeen: false,
  lastEmail: '',
};

function authReducer(state, action) {
  switch (action.type) {
    case 'RESTORE':
      return {
        ...state,
        user: action.user,
        status: action.user ? 'signedIn' : 'signedOut',
        introSeen: action.introSeen,
        lastEmail: action.lastEmail,
        error: null,
      };
    case 'SIGN_IN':
      return { ...state, user: action.user, status: 'signedIn', error: null, lastEmail: action.user.email };
    case 'SIGN_OUT':
      return { ...state, user: null, status: 'signedOut', error: null };
    case 'UPDATE_USER':
      return { ...state, user: action.user };
    case 'INTRO_SEEN':
      return { ...state, introSeen: true };
    case 'ERROR':
      return { ...state, error: action.error };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
}

function toHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function newSalt() {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return toHex(bytes);
}

// Mot de passe : jamais stocké en clair. On enregistre seulement un sel aléatoire
// et l'empreinte SHA-256 de « sel:mot de passe ».
async function hashPassword(password, salt) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
}

// Anciens comptes (avant le sel) : empreinte SHA-256 du mot de passe seul.
async function legacyHash(password) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, password);
}

async function passwordMatches(record, password) {
  if (record.salt) return (await hashPassword(password, record.salt)) === record.passwordHash;
  return (await legacyHash(password)) === record.passwordHash;
}

function formatWait(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`;
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    let active = true;
    (async () => {
      const [session, introSeen, lastEmail, users] = await Promise.all([
        getSecure(KEYS.session, null),
        get(KEYS.introSeen, false),
        get(KEYS.lastEmail, ''),
        get(KEYS.users, {}),
      ]);
      // Une session n'est valable que si le compte existe encore.
      const valid = session && users[session.email] && users[session.email].id === session.id;
      if (active) {
        dispatch({ type: 'RESTORE', user: valid ? session : null, introSeen: Boolean(introSeen), lastEmail: lastEmail || '' });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fail = useCallback((error, field) => {
    dispatch({ type: 'ERROR', error });
    return { ok: false, error, field };
  }, []);

  const register = useCallback(
    async ({ name, email, password, confirm }) => {
      const cleanName = (name || '').trim();
      const cleanEmail = (email || '').trim().toLowerCase();
      const nameError = validateName(cleanName);
      if (nameError) return fail(nameError, 'name');
      const emailError = validateEmail(cleanEmail);
      if (emailError) return fail(emailError, 'email');
      const passwordError = validatePassword(password);
      if (passwordError) return fail(passwordError, 'password');
      if (confirm !== undefined) {
        const confirmError = validateConfirm(password, confirm);
        if (confirmError) return fail(confirmError, 'confirm');
      }

      const users = await get(KEYS.users, {});
      if (users[cleanEmail]) return fail('Un compte existe déjà avec cette adresse e-mail.', 'email');

      const salt = await newSalt();
      const passwordHash = await hashPassword(password, salt);
      const id = `u_${Date.now()}`;
      users[cleanEmail] = { id, name: cleanName, email: cleanEmail, salt, passwordHash };
      await set(KEYS.users, users);

      const sessionUser = { id, name: cleanName, email: cleanEmail };
      await setSecure(KEYS.session, sessionUser);
      await set(KEYS.lastEmail, cleanEmail);
      dispatch({ type: 'SIGN_IN', user: sessionUser });
      return { ok: true };
    },
    [fail]
  );

  const login = useCallback(
    async ({ email, password }) => {
      const cleanEmail = (email || '').trim().toLowerCase();
      const emailError = validateEmail(cleanEmail);
      if (emailError) return fail(emailError, 'email');
      if (!password) return fail('Le mot de passe est obligatoire.', 'password');

      const attempts = await get(KEYS.attempts, {});
      const entry = attempts[cleanEmail] || { count: 0, lockedUntil: 0 };
      const now = Date.now();
      if (entry.lockedUntil && entry.lockedUntil > now) {
        const retryInSec = Math.ceil((entry.lockedUntil - now) / 1000);
        dispatch({ type: 'ERROR', error: `Trop d'essais. Réessayez dans ${formatWait(retryInSec)}.` });
        return {
          ok: false,
          locked: true,
          retryInSec,
          failedCount: MAX_ATTEMPTS,
          maxAttempts: MAX_ATTEMPTS,
          error: `Trop d'essais. Réessayez dans ${formatWait(retryInSec)}.`,
        };
      }
      // Le blocage est terminé : on repart de zéro.
      if (entry.lockedUntil && entry.lockedUntil <= now) {
        entry.count = 0;
        entry.lockedUntil = 0;
      }

      const users = await get(KEYS.users, {});
      const record = users[cleanEmail];
      const valid = record ? await passwordMatches(record, password) : false;

      if (!valid) {
        entry.count += 1;
        const locked = entry.count >= MAX_ATTEMPTS;
        if (locked) entry.lockedUntil = now + LOCK_MS;
        attempts[cleanEmail] = entry;
        await set(KEYS.attempts, attempts);
        const error = locked
          ? `Trop d'essais. Compte bloqué pendant ${Math.round(LOCK_MS / 60000)} minutes.`
          : record
          ? 'Mot de passe incorrect.'
          : 'Aucun compte ne correspond à cette adresse e-mail.';
        dispatch({ type: 'ERROR', error });
        return {
          ok: false,
          error,
          field: record ? 'password' : 'email',
          locked,
          retryInSec: locked ? Math.round(LOCK_MS / 1000) : 0,
          failedCount: entry.count,
          maxAttempts: MAX_ATTEMPTS,
        };
      }

      // Connexion réussie : on efface les échecs et on met à niveau un ancien hachage.
      if (attempts[cleanEmail]) {
        delete attempts[cleanEmail];
        await set(KEYS.attempts, attempts);
      }
      if (!record.salt) {
        const salt = await newSalt();
        record.salt = salt;
        record.passwordHash = await hashPassword(password, salt);
        users[cleanEmail] = record;
        await set(KEYS.users, users);
      }

      const sessionUser = { id: record.id, name: record.name, email: record.email };
      await setSecure(KEYS.session, sessionUser);
      await set(KEYS.lastEmail, cleanEmail);
      dispatch({ type: 'SIGN_IN', user: sessionUser });
      return { ok: true };
    },
    [fail]
  );

  const signOut = useCallback(async () => {
    dispatch({ type: 'SIGN_OUT' });
    await removeSecure(KEYS.session);
  }, []);

  const clearError = useCallback(() => dispatch({ type: 'CLEAR_ERROR' }), []);

  const completeIntro = useCallback(async () => {
    dispatch({ type: 'INTRO_SEEN' });
    await set(KEYS.introSeen, true);
  }, []);

  const updateName = useCallback(
    async (name) => {
      const cleanName = (name || '').trim();
      const nameError = validateName(cleanName);
      if (nameError) return { ok: false, error: nameError };
      if (!state.user) return { ok: false, error: 'Aucun utilisateur connecté.' };
      const users = await get(KEYS.users, {});
      const record = users[state.user.email];
      if (!record) return { ok: false, error: 'Compte introuvable.' };
      record.name = cleanName;
      users[state.user.email] = record;
      await set(KEYS.users, users);
      const sessionUser = { id: record.id, name: cleanName, email: record.email };
      await setSecure(KEYS.session, sessionUser);
      dispatch({ type: 'UPDATE_USER', user: sessionUser });
      return { ok: true };
    },
    [state.user]
  );

  const changePassword = useCallback(
    async ({ current, next, confirm }) => {
      if (!state.user) return { ok: false, error: 'Aucun utilisateur connecté.' };
      const users = await get(KEYS.users, {});
      const record = users[state.user.email];
      if (!record) return { ok: false, error: 'Compte introuvable.' };
      if (!current || !(await passwordMatches(record, current))) {
        return { ok: false, field: 'current', error: 'Mot de passe actuel incorrect.' };
      }
      const nextError = validatePassword(next);
      if (nextError) return { ok: false, field: 'next', error: nextError };
      const confirmError = validateConfirm(next, confirm);
      if (confirmError) return { ok: false, field: 'confirm', error: confirmError };
      const salt = await newSalt();
      record.salt = salt;
      record.passwordHash = await hashPassword(next, salt);
      users[state.user.email] = record;
      await set(KEYS.users, users);
      return { ok: true };
    },
    [state.user]
  );

  // Supprime le compte et TOUTES ses données sur cet appareil (irréversible).
  const deleteAccount = useCallback(
    async (password) => {
      if (!state.user) return { ok: false, error: 'Aucun utilisateur connecté.' };
      const users = await get(KEYS.users, {});
      const record = users[state.user.email];
      if (!record) return { ok: false, error: 'Compte introuvable.' };
      if (!password || !(await passwordMatches(record, password))) {
        return { ok: false, error: 'Mot de passe incorrect.' };
      }
      delete users[state.user.email];
      await set(KEYS.users, users);
      await remove(KEYS.userData(record.id));
      const attempts = await get(KEYS.attempts, {});
      delete attempts[state.user.email];
      await set(KEYS.attempts, attempts);
      await remove(KEYS.lastEmail);
      await removeSecure(KEYS.session);
      dispatch({ type: 'SIGN_OUT' });
      return { ok: true };
    },
    [state.user]
  );

  const value = useMemo(
    () => ({
      ...state,
      register,
      login,
      signOut,
      clearError,
      completeIntro,
      updateName,
      changePassword,
      deleteAccount,
    }),
    [state, register, login, signOut, clearError, completeIntro, updateName, changePassword, deleteAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return ctx;
}
