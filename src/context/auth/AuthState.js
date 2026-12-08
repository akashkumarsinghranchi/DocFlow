import { onAuthStateChanged, signOut, signInWithPopup } from 'firebase/auth';
import { onSnapshot, query, where } from 'firebase/firestore';
import { createContext, useEffect, useReducer, useState } from 'react';
import {
  auth,
  colRef,
  isFirebaseConfigured,
  localStore,
  provider,
} from '../../firebase';
import { initialState, reducer } from './AuthReducer';

export const AuthContext = createContext();

const AuthState = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [authError, setAuthError] = useState('');

  const uid = state?.user?.uid ? state?.user?.uid : '';

  // USER PERSISTENCE
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const localUser = localStore.getUser();
      if (localUser) {
        dispatch({ type: 'USER_PERSISTENCE', payload: localUser });
      } else {
        dispatch({ type: 'NO_USER' });
      }
      return;
    }

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        dispatch({
          type: 'USER_PERSISTENCE',
          payload: {
            name: user.displayName,
            email: user.email,
            photo: user.photoURL,
            uid: user.uid,
          },
        });
      } else {
        const guestUser = localStore.getUser();
        if (guestUser) {
          dispatch({ type: 'USER_PERSISTENCE', payload: guestUser });
        } else {
          dispatch({ type: 'NO_USER' });
        }
      }
    });
    return () => unsubAuth();
  }, []);

  // GET THE USER'S DOCS
  useEffect(() => {
    if (!uid) {
      dispatch({ type: 'GET_INITIAL_DOCS', payload: [] });
      return;
    }

    if (!isFirebaseConfigured || !colRef) {
      const syncDocs = () => {
        dispatch({ type: 'GET_INITIAL_DOCS', payload: localStore.getDocs(uid) });
      };
      syncDocs();
      window.addEventListener('local-docs-updated', syncDocs);
      return () => window.removeEventListener('local-docs-updated', syncDocs);
    }

    const q = query(colRef, where('authID', '==', uid));
    const unsub = onSnapshot(
      q,
      (snapshpt) => {
        const docList = snapshpt.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }));
        dispatch({ type: 'GET_INITIAL_DOCS', payload: docList });
      },
      (err) => console.error('Error loading user docs:', err)
    );
    return () => unsub();
  }, [uid]);

  // GUEST / FALLBACK LOGIN
  const loginAsGuest = () => {
    setAuthError('');
    const user = localStore.login();
    dispatch({ type: 'LOGIN', payload: user });
  };

  // GOOGLE LOGIN WITH AUTOMATIC FALLBACK
  const login = async () => {
    setAuthError('');

    if (!isFirebaseConfigured || !auth || !provider) {
      loginAsGuest();
      return;
    }

    try {
      const { user } = await signInWithPopup(auth, provider);
      localStore.logout();
      dispatch({
        type: 'LOGIN',
        payload: {
          name: user.displayName,
          email: user.email,
          photo: user.photoURL,
          uid: user.uid,
        },
      });
    } catch (error) {
      console.warn('Google sign-in error:', error?.code, error?.message);
      const fallbackCodes = [
        'auth/internal-error',
        'auth/popup-blocked',
        'auth/unauthorized-domain',
        'auth/operation-not-supported-in-this-environment',
        'auth/network-request-failed',
        'auth/invalid-api-key',
      ];
      if (fallbackCodes.includes(error?.code)) {
        // Automatically sign in as Guest so blocked popups/cookies never block access
        loginAsGuest();
      } else if (
        error?.code === 'auth/popup-closed-by-user' ||
        error?.code === 'auth/cancelled-popup-request'
      ) {
        setAuthError(
          'Sign-in popup was closed. Try again or continue as Guest.'
        );
      } else {
        setAuthError(
          error?.message || 'Unable to sign in with Google. Try Guest mode.'
        );
      }
    }
  };

  // LOGOUT
  const logout = async () => {
    setAuthError('');
    localStore.logout();

    if (!isFirebaseConfigured || !auth) {
      dispatch({ type: 'LOGOUT' });
      return;
    }

    try {
      await signOut(auth);
    } catch (error) {
      console.error('Sign-out error:', error);
    } finally {
      dispatch({ type: 'LOGOUT' });
    }
  };

  return (
    <AuthContext.Provider
      value={{ ...state, login, loginAsGuest, logout, authError }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthState;
