import { initializeApp } from 'firebase/app';
import { collection, getFirestore } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const cleanEnv = (val) =>
  typeof val === 'string'
    ? val.trim().replace(/^['"]+/, '').replace(/['",]+$/, '')
    : '';

const apiKey = cleanEnv(process.env.REACT_APP_FIREBASE_API_KEY);
const authDomain = cleanEnv(process.env.REACT_APP_FIREBASE_AUTH_DOMAIN);
const projectId = cleanEnv(process.env.REACT_APP_FIREBASE_PROJECT_ID);
const appId = cleanEnv(process.env.REACT_APP_FIREBASE_APP_ID);
const storageBucket = cleanEnv(process.env.REACT_APP_FIREBASE_STORAGE_BUCKET);
const messagingSenderId = cleanEnv(
  process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID
);

// Check if Firebase environment variables are configured
let isFirebaseConfigured = Boolean(apiKey && projectId && appId);

let db = null;
let colRef = null;
let provider = null;
let auth = null;

if (isFirebaseConfigured) {
  try {
    const firebaseConfig = {
      apiKey,
      authDomain,
      projectId,
      appId,
      ...(storageBucket ? { storageBucket } : {}),
      ...(messagingSenderId ? { messagingSenderId } : {}),
    };

    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    colRef = collection(db, 'gdocs');
    provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    auth = getAuth(app);
  } catch (err) {
    console.error('Firebase initialization failed, using local fallback:', err);
    isFirebaseConfigured = false;
    db = null;
    colRef = null;
    provider = null;
    auth = null;
  }
}

export { isFirebaseConfigured, db, colRef, provider, auth };

// LocalStorage fallback when Firebase is not configured or popup auth is blocked
const LOCAL_USER_KEY = 'gdocs_local_user';
const LOCAL_DOCS_KEY = 'gdocs_local_docs';

const DEFAULT_LOCAL_USER = {
  name: 'Guest User',
  email: 'guest@docflow.app',
  photo: 'https://www.gravatar.com/avatar/?d=mp',
  uid: 'local-user-1',
};

const readLocalDocs = () => {
  try {
    const raw = localStorage.getItem(LOCAL_DOCS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeLocalDocs = (docs) => {
  localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs));
  window.dispatchEvent(new Event('local-docs-updated'));
};

export const localStore = {
  getUser: () => {
    try {
      const raw = localStorage.getItem(LOCAL_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  login: () => {
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(DEFAULT_LOCAL_USER));
    return DEFAULT_LOCAL_USER;
  },
  logout: () => {
    localStorage.removeItem(LOCAL_USER_KEY);
  },
  getDocs: (uid) => {
    return readLocalDocs()
      .filter((d) => d.authID === uid)
      .sort((a, b) => (b.timeStamp?.seconds || 0) - (a.timeStamp?.seconds || 0))
      .map((d) => ({
        ...d,
        timeStamp: {
          ...d.timeStamp,
          toDate: () => new Date((d.timeStamp?.seconds || Date.now() / 1000) * 1000),
        },
      }));
  },
  getDocById: (id) => {
    const found = readLocalDocs().find((d) => d.id === id);
    if (!found) return null;
    return {
      ...found,
      timeStamp: {
        ...found.timeStamp,
        toDate: () =>
          new Date((found.timeStamp?.seconds || Date.now() / 1000) * 1000),
      },
    };
  },
  addDoc: (data) => {
    const docs = readLocalDocs();
    const id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const seconds = Math.floor(Date.now() / 1000);
    const newDoc = {
      ...data,
      id,
      timeStamp: { seconds },
    };
    docs.push(newDoc);
    writeLocalDocs(docs);
    return {
      ...newDoc,
      timeStamp: {
        seconds,
        toDate: () => new Date(seconds * 1000),
      },
    };
  },
  updateDoc: (id, data) => {
    const docs = readLocalDocs();
    const updated = docs.map((d) => (d.id === id ? { ...d, ...data } : d));
    writeLocalDocs(updated);
  },
  deleteDoc: (id) => {
    const docs = readLocalDocs().filter((d) => d.id !== id);
    writeLocalDocs(docs);
  },
};
