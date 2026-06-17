/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Request Calendar scopes to sync assessment dates
provider.addScope('https://www.googleapis.com/auth/calendar.events');

let isSigningIn = false;
let cachedAccessToken: string | null = null;

// Initialize onAuthStateChanged hook
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  if (!cachedAccessToken) {
    try {
      cachedAccessToken = localStorage.getItem('abbeys_google_access_token');
    } catch {
      // Ignored
    }
  }

  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (!cachedAccessToken) {
        try {
          cachedAccessToken = localStorage.getItem('abbeys_google_access_token');
        } catch {
          // Ignored
        }
      }
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      try {
        localStorage.removeItem('abbeys_google_access_token');
        localStorage.removeItem('abbeys_google_user_email');
      } catch {
        // Ignored
      }
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Initiate Google Sign In popup
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Google Auth');
    }
    cachedAccessToken = credential.accessToken;
    try {
      localStorage.setItem('abbeys_google_access_token', cachedAccessToken);
      localStorage.setItem('abbeys_google_user_email', result.user.email || '');
    } catch (e) {
      console.warn('Storage persistence disabled:', e);
    }
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign-in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Initiate Google Sign In redirect (especially helpful in full browser window)
export const googleSignInRedirect = async (): Promise<void> => {
  try {
    isSigningIn = true;
    await signInWithRedirect(auth, provider);
  } catch (error: any) {
    console.error('Google Redirect error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

// Check for redirect result on page load/mount
export const checkRedirectResult = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    const result = await getRedirectResult(auth);
    if (result) {
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
        try {
          localStorage.setItem('abbeys_google_access_token', cachedAccessToken);
          localStorage.setItem('abbeys_google_user_email', result.user.email || '');
        } catch (e) {
          console.warn('Storage persistence disabled:', e);
        }
        return { user: result.user, accessToken: cachedAccessToken };
      }
    }
  } catch (error) {
    console.error('Error handling redirect result:', error);
  }
  return null;
};

export const getAccessToken = async (): Promise<string | null> => {
  if (!cachedAccessToken) {
    try {
      cachedAccessToken = localStorage.getItem('abbeys_google_access_token');
    } catch {
      // Ignored
    }
  }
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
  try {
    if (token) {
      localStorage.setItem('abbeys_google_access_token', token);
    } else {
      localStorage.removeItem('abbeys_google_access_token');
      localStorage.removeItem('abbeys_google_user_email');
    }
  } catch {
    // Ignored
  }
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
  try {
    localStorage.removeItem('abbeys_google_access_token');
    localStorage.removeItem('abbeys_google_user_email');
  } catch {
    // Ignored
  }
};
