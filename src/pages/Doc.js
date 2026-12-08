import { doc, onSnapshot } from 'firebase/firestore';
import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MdLock } from 'react-icons/md';
import Header from '../components/DetailedDoc/Header';
import TextEditor from '../components/DetailedDoc/TextEditor';
import { AuthContext } from '../context/auth/AuthState';
import { DocsContext } from '../context/docs/DocsState';
import { db, isFirebaseConfigured, localStore } from '../firebase';
import { getUserDocAccess } from '../helpers';

const Doc = () => {
  const { id } = useParams();
  const { docs, singleDoc, storeSingleDoc, updatePresence } =
    useContext(DocsContext);
  const { user, login } = useContext(AuthContext);
  const [showComments, setShowComments] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [zoom, setZoom] = useState(1);
  const [showFind, setShowFind] = useState(false);
  const editorActionsRef = useRef({});

  useEffect(() => {
    if (!id) return;

    if (!isFirebaseConfigured) {
      const syncLocalDoc = () => {
        const found =
          localStore.getDocById(id) || docs?.find((d) => d.id === id);
        if (found) storeSingleDoc(found);
      };
      syncLocalDoc();
      window.addEventListener('local-docs-updated', syncLocalDoc);
      return () =>
        window.removeEventListener('local-docs-updated', syncLocalDoc);
    }

    if (db) {
      const unsub = onSnapshot(
        doc(db, 'gdocs', id),
        (snap) => {
          if (snap.exists()) {
            storeSingleDoc({ ...snap.data(), id: snap.id });
          }
        },
        (err) => console.error('Error syncing shared doc:', err)
      );
      return () => unsub();
    }
    // eslint-disable-next-line
  }, [id]);

  // Keep activeTabId valid when tabs change
  useEffect(() => {
    const tabs = singleDoc?.tabs;
    if (Array.isArray(tabs) && tabs.length > 0) {
      if (!tabs.some((t) => t.id === activeTabId)) {
        setActiveTabId(tabs[0].id);
      }
    } else {
      setActiveTabId('tab-1');
    }
  }, [singleDoc?.id, singleDoc?.tabs, activeTabId]);

  const accessLevel = getUserDocAccess(singleDoc, user);

  // Live collaborator presence heartbeat
  useEffect(() => {
    if (!id || !user?.uid || accessLevel === 'denied') return;
    updatePresence(user, id);
    const interval = setInterval(() => {
      updatePresence(user, id);
    }, 25000);
    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, [id, user?.uid, accessLevel]);

  if (singleDoc && accessLevel === 'denied') {
    return (
      <div className='min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4'>
        <div className='bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl max-w-md w-full p-8 text-center space-y-4'>
          <div className='mx-auto w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center'>
            <MdLock className='h-6 w-6' />
          </div>
          <h2 className='text-xl font-semibold text-gray-800 dark:text-gray-100'>
            You need access
          </h2>
          <p className='text-sm text-gray-500 dark:text-gray-400'>
            This document is restricted. Ask the owner to invite your email (
            <span className='font-medium text-gray-700 dark:text-gray-200'>
              {user?.email || 'not signed in'}
            </span>
            ) or change General access.
          </p>
          <div className='flex flex-col sm:flex-row gap-2 pt-2 justify-center'>
            <Link
              to='/'
              className='px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
            >
              Back to Home
            </Link>
            {!user && (
              <button
                onClick={login}
                className='px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium'
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-[#F8F9FA] dark:bg-gray-950'>
      {!focusMode && (
        <Header
          showComments={showComments}
          setShowComments={setShowComments}
          setFocusMode={setFocusMode}
          activeTabId={activeTabId}
          accessLevel={accessLevel}
          zoom={zoom}
          setZoom={setZoom}
          setShowFind={setShowFind}
          editorActionsRef={editorActionsRef}
        />
      )}
      <TextEditor
        showComments={showComments}
        setShowComments={setShowComments}
        focusMode={focusMode}
        setFocusMode={setFocusMode}
        activeTabId={activeTabId}
        setActiveTabId={setActiveTabId}
        accessLevel={accessLevel}
        zoom={zoom}
        setZoom={setZoom}
        showFind={showFind}
        setShowFind={setShowFind}
        editorActionsRef={editorActionsRef}
      />
    </div>
  );
};

export default Doc;
