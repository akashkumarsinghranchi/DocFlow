import React, { useContext, useState } from 'react';
import { MdClose, MdHistory, MdRestore, MdSave } from 'react-icons/md';
import moment from 'moment';
import { AuthContext } from '../../context/auth/AuthState';
import { DocsContext } from '../../context/docs/DocsState';

const HistoryModal = ({ isOpen, onClose, isViewOnly }) => {
  const { singleDoc, saveVersion, restoreVersion } = useContext(DocsContext);
  const { user } = useContext(AuthContext);
  const [label, setLabel] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  if (!isOpen) return null;

  const versions = [...(singleDoc?.versions || [])].sort(
    (a, b) => (b.savedAt || 0) - (a.savedAt || 0)
  );

  const handleSaveSnapshot = async (e) => {
    e.preventDefault();
    if (!singleDoc?.id || isViewOnly) return;

    const snapshot = {
      id: `ver_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: label.trim() || `Snapshot ${versions.length + 1}`,
      content: singleDoc?.content || { blocks: [], entityMap: {} },
      savedBy: user?.name || 'Guest User',
      savedAt: Date.now(),
    };

    setLabel('');
    await saveVersion(snapshot, singleDoc.id);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleRestore = async (version) => {
    if (!singleDoc?.id || isViewOnly) return;
    await restoreVersion(version.content, singleDoc.id);
    onClose();
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      onClick={onClose}
    >
      <div
        className='bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-gray-100 dark:border-gray-700'
        onClick={(e) => e.stopPropagation()}
      >
        <div className='flex items-center justify-between'>
          <div className='flex items-center space-x-2'>
            <MdHistory className='h-5 w-5 text-indigo-600 dark:text-indigo-400' />
            <h3 className='text-lg font-semibold text-gray-800 dark:text-gray-100'>
              Version History
            </h3>
          </div>
          <button
            onClick={onClose}
            className='p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400'
          >
            <MdClose className='h-5 w-5' />
          </button>
        </div>

        {!isViewOnly && (
          <form onSubmit={handleSaveSnapshot} className='flex items-center gap-2'>
            <input
              type='text'
              placeholder='Snapshot name (optional)...'
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className='flex-1 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-800 dark:text-gray-100 focus:outline-none focus:border-indigo-500'
            />
            <button
              type='submit'
              className='flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition shrink-0'
            >
              <MdSave className='h-4 w-4' />
              <span>{savedNotice ? 'Saved!' : 'Save Snapshot'}</span>
            </button>
          </form>
        )}

        <div className='max-h-72 overflow-y-auto space-y-2 pr-1'>
          {versions.length === 0 ? (
            <p className='text-sm text-gray-400 text-center py-8'>
              No saved snapshots yet. Save a snapshot anytime to track revisions.
            </p>
          ) : (
            versions.map((ver) => (
              <div
                key={ver.id}
                className='flex items-center justify-between gap-3 bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 rounded-xl p-3'
              >
                <div className='min-w-0'>
                  <p className='text-sm font-medium text-gray-800 dark:text-gray-100 truncate'>
                    {ver.label}
                  </p>
                  <p className='text-xs text-gray-500 dark:text-gray-400'>
                    {ver.savedBy} &middot; {moment(ver.savedAt).format('DD MMM YYYY, h:mm A')}
                  </p>
                </div>
                {!isViewOnly && (
                  <button
                    onClick={() => handleRestore(ver)}
                    className='flex items-center space-x-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-700 transition shrink-0'
                  >
                    <MdRestore className='h-4 w-4' />
                    <span>Restore</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default HistoryModal;
