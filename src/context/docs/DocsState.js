import {
  addDoc,
  arrayUnion,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore';
import { createContext, useContext, useEffect, useReducer } from 'react';
import { colRef, db, isFirebaseConfigured, localStore } from '../../firebase';
import { AuthContext } from '../auth/AuthState';
import { initialState, reducer } from './DocsReducer';

export const DocsContext = createContext();

const DocsState = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const { user } = useContext(AuthContext);

  const uid = user?.uid ? user?.uid : '';

  // GET THE USER'S DOCS!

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
        const docList = snapshpt.docs
          .map((doc) => ({
            ...doc.data(),
            id: doc.id,
          }))
          .sort(
            (a, b) => (b.timeStamp?.seconds || 0) - (a.timeStamp?.seconds || 0)
          );
        dispatch({ type: 'GET_INITIAL_DOCS', payload: docList });
      },
      (err) => console.error('Error syncing docs:', err)
    );
    return () => unsub();
  }, [uid]);

  const storeSingleDoc = (doc) => {
    dispatch({ type: 'STORE_SINGLE_DOC', payload: doc });
  };

  // UPDATE DOC!

  const updateDocument = async (title, id) => {
    if (!isFirebaseConfigured) {
      localStore.updateDoc(id, { title });
      return;
    }

    try {
      const docRef = doc(db, 'gdocs', id);
      await updateDoc(docRef, {
        title,
      });
    } catch (error) {
      console.error('Error updating document:', error);
    }
  };

  // DELETE DOC!

  const deleteDocument = async (id) => {
    if (!isFirebaseConfigured) {
      localStore.deleteDoc(id);
      return;
    }

    try {
      const docRef = doc(db, 'gdocs', id);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error deleting document:', error);
    }
  };

  // TOGGLE STARRED!
  const toggleStarDocument = async (isStarred, id) => {
    if (!isFirebaseConfigured) {
      localStore.updateDoc(id, { isStarred });
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), { isStarred });
    } catch (error) {
      console.error('Error toggling star:', error);
    }
  };

  // UPDATE ACCESS MODE ('edit' | 'view')!
  const updateAccessMode = async (accessMode, id) => {
    if (!isFirebaseConfigured) {
      localStore.updateDoc(id, { accessMode });
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), { accessMode });
    } catch (error) {
      console.error('Error updating access mode:', error);
    }
  };

  // ADD COMMENT!
  const addComment = async (comment, id) => {
    if (!isFirebaseConfigured) {
      const existing = localStore.getDocById(id);
      const nextComments = [...(existing?.comments || []), comment];
      localStore.updateDoc(id, { comments: nextComments });
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), {
        comments: arrayUnion(comment),
      });
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  // DELETE COMMENT!
  const deleteComment = async (commentId, currentComments, id) => {
    const nextComments = (currentComments || []).filter(
      (c) => c.id !== commentId
    );

    if (!isFirebaseConfigured) {
      localStore.updateDoc(id, { comments: nextComments });
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), { comments: nextComments });
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  // SAVE VERSION SNAPSHOT!
  const saveVersion = async (version, id) => {
    if (!isFirebaseConfigured) {
      const existing = localStore.getDocById(id);
      const nextVersions = [...(existing?.versions || []), version];
      localStore.updateDoc(id, { versions: nextVersions });
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), {
        versions: arrayUnion(version),
      });
    } catch (error) {
      console.error('Error saving version:', error);
    }
  };

  // RESTORE VERSION SNAPSHOT!
  const restoreVersion = async (content, id) => {
    if (!isFirebaseConfigured) {
      localStore.updateDoc(id, { content });
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), { content });
    } catch (error) {
      console.error('Error restoring version:', error);
    }
  };

  // DUPLICATE ("MAKE A COPY")!
  const duplicateDocument = async (sourceDoc, ownerUid) => {
    if (!sourceDoc) return null;

    const payload = {
      authID: ownerUid || sourceDoc.authID || '',
      title: `${sourceDoc.title || 'Untitled Document'} (Copy)`,
      accessMode: 'edit',
      isStarred: false,
      comments: [],
      versions: [],
      ...(sourceDoc.content ? { content: sourceDoc.content } : {}),
    };

    if (!isFirebaseConfigured) {
      const created = localStore.addDoc(payload);
      dispatch({ type: 'STORE_SINGLE_DOC', payload: created });
      return created.id;
    }

    try {
      const docRef = await addDoc(colRef, {
        ...payload,
        timeStamp: serverTimestamp(),
      });
      dispatch({
        type: 'STORE_SINGLE_DOC',
        payload: { ...payload, id: docRef.id },
      });
      return docRef.id;
    } catch (error) {
      console.error('Error duplicating document:', error);
      return null;
    }
  };

  // UPDATE SHARE SETTINGS (accessMode + sharedWith)!
  const updateShareSettings = async (settings, id) => {
    if (!isFirebaseConfigured) {
      localStore.updateDoc(id, settings);
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), settings);
    } catch (error) {
      console.error('Error updating share settings:', error);
    }
  };

  // UPDATE MULTI-TAB CONTENT!
  const updateDocumentFields = async (fields, id) => {
    if (!isFirebaseConfigured) {
      localStore.updateDoc(id, fields);
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), fields);
    } catch (error) {
      console.error('Error updating document fields:', error);
    }
  };

  // UPDATE COLLABORATOR PRESENCE!
  const updatePresence = async (user, id) => {
    if (!id || !user?.uid) return;
    const entry = {
      uid: user.uid,
      name: user.name || 'Guest User',
      photo: user.photo || 'https://www.gravatar.com/avatar/?d=mp',
      lastSeen: Date.now(),
    };

    if (!isFirebaseConfigured) {
      const existing = localStore.getDocById(id);
      const nextActive = { ...(existing?.activeUsers || {}), [user.uid]: entry };
      localStore.updateDoc(id, { activeUsers: nextActive });
      return;
    }

    try {
      await updateDoc(doc(db, 'gdocs', id), {
        [`activeUsers.${user.uid}`]: entry,
      });
    } catch (error) {
      console.error('Error updating presence:', error);
    }
  };

  return (
    <DocsContext.Provider
      value={{
        ...state,
        deleteDocument,
        storeSingleDoc,
        updateDocument,
        toggleStarDocument,
        updateAccessMode,
        updateShareSettings,
        updateDocumentFields,
        updatePresence,
        addComment,
        deleteComment,
        saveVersion,
        restoreVersion,
        duplicateDocument,
        dispatch,
      }}
    >
      {children}
    </DocsContext.Provider>
  );
};

export default DocsState;
