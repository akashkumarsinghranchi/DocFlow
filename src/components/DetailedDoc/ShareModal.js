import React, { useContext, useState } from 'react';
import {
  MdCheck,
  MdClose,
  MdContentCopy,
  MdDeleteOutline,
  MdLock,
  MdPersonAdd,
  MdPublic,
  MdVisibility,
} from 'react-icons/md';
import { AuthContext } from '../../context/auth/AuthState';
import { DocsContext } from '../../context/docs/DocsState';

const ShareModal = ({ isOpen, onClose }) => {
  const { singleDoc, updateShareSettings } = useContext(DocsContext);
  const { user } = useContext(AuthContext);
  const [copied, setCopied] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('edit');

  if (!isOpen) return null;

  const accessMode = singleDoc?.accessMode || 'edit';
  const sharedWith = singleDoc?.sharedWith || [];
  const isOwner = !singleDoc?.authID || singleDoc?.authID === user?.uid;
  const shareUrl = window.location.href;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link to share:', shareUrl);
    }
  };

  const handleRoleChange = (e) => {
    if (!isOwner || !singleDoc?.id) return;
    updateShareSettings({ accessMode: e.target.value }, singleDoc.id);
  };

  const handleAddInvite = (e) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email || !isOwner || !singleDoc?.id) return;

    const filtered = sharedWith.filter(
      (item) => item.email?.toLowerCase() !== email
    );
    const nextSharedWith = [...filtered, { email, role: inviteRole }];
    setInviteEmail('');
    updateShareSettings({ sharedWith: nextSharedWith }, singleDoc.id);
  };

  const handleRemoveInvite = (emailToRemove) => {
    if (!isOwner || !singleDoc?.id) return;
    const nextSharedWith = sharedWith.filter(
      (item) => item.email?.toLowerCase() !== emailToRemove.toLowerCase()
    );
    updateShareSettings({ sharedWith: nextSharedWith }, singleDoc.id);
  };

  const handleUpdateInviteRole = (email, nextRole) => {
    if (!isOwner || !singleDoc?.id) return;
    const nextSharedWith = sharedWith.map((item) =>
      item.email?.toLowerCase() === email.toLowerCase()
        ? { ...item, role: nextRole }
        : item
    );
    updateShareSettings({ sharedWith: nextSharedWith }, singleDoc.id);
  };

  const accessDescription =
    accessMode === 'restricted'
      ? 'Only owner & invited people can open'
      : accessMode === 'view'
      ? 'Anyone with the link can view only'
      : 'Anyone with the link can edit';

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      onClick={onClose}
    >
      <div
        className='bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6 space-y-5 border border-gray-100 dark:border-gray-700'
        onClick={(e) => e.stopPropagation()}
      >
        <div className='flex items-center justify-between'>
          <h3 className='text-lg font-semibold text-gray-800 dark:text-gray-100 truncate pr-4'>
            Share "{singleDoc?.title || 'Untitled Document'}"
          </h3>
          <button
            onClick={onClose}
            className='p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400'
          >
            <MdClose className='h-5 w-5' />
          </button>
        </div>

        {isOwner && (
          <form onSubmit={handleAddInvite} className='flex items-center gap-2'>
            <input
              type='email'
              placeholder='Add people by email...'
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className='flex-1 text-xs bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-800 dark:text-gray-100 focus:outline-none focus:border-indigo-500'
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className='text-xs border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200'
            >
              <option value='edit'>Editor</option>
              <option value='view'>Viewer</option>
            </select>
            <button
              type='submit'
              disabled={!inviteEmail.trim()}
              className='p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white'
              title='Invite'
            >
              <MdPersonAdd className='h-4 w-4' />
            </button>
          </form>
        )}

        {sharedWith.length > 0 && (
          <div className='space-y-1.5 max-h-32 overflow-y-auto'>
            <p className='text-xs font-medium text-gray-500 dark:text-gray-400'>
              People with access
            </p>
            {sharedWith.map((item) => (
              <div
                key={item.email}
                className='flex items-center justify-between gap-2 text-xs bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5'
              >
                <span className='text-gray-700 dark:text-gray-200 truncate'>
                  {item.email}
                </span>
                <div className='flex items-center gap-1.5 shrink-0'>
                  {isOwner ? (
                    <>
                      <select
                        value={item.role}
                        onChange={(e) =>
                          handleUpdateInviteRole(item.email, e.target.value)
                        }
                        className='text-[11px] bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded px-1.5 py-0.5 text-gray-700 dark:text-gray-200'
                      >
                        <option value='edit'>Editor</option>
                        <option value='view'>Viewer</option>
                      </select>
                      <button
                        type='button'
                        onClick={() => handleRemoveInvite(item.email)}
                        className='text-gray-400 hover:text-red-500'
                        title='Remove access'
                      >
                        <MdDeleteOutline className='h-4 w-4' />
                      </button>
                    </>
                  ) : (
                    <span className='text-[11px] text-gray-500 capitalize'>
                      {item.role}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className='bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-3'>
          <div className='flex items-center justify-between gap-3'>
            <div className='flex items-center space-x-2.5'>
              <div className='p-2 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400'>
                {accessMode === 'restricted' ? (
                  <MdLock className='h-5 w-5' />
                ) : accessMode === 'view' ? (
                  <MdVisibility className='h-5 w-5' />
                ) : (
                  <MdPublic className='h-5 w-5' />
                )}
              </div>
              <div>
                <p className='text-sm font-medium text-gray-800 dark:text-gray-100'>
                  General access
                </p>
                <p className='text-xs text-gray-500 dark:text-gray-400'>
                  {accessDescription}
                </p>
              </div>
            </div>

            {isOwner ? (
              <select
                value={accessMode}
                onChange={handleRoleChange}
                className='text-xs border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:border-indigo-500'
              >
                <option value='edit'>Anyone: Can edit</option>
                <option value='view'>Anyone: Can view</option>
                <option value='restricted'>Restricted</option>
              </select>
            ) : (
              <span className='text-xs font-medium px-2.5 py-1 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 capitalize'>
                {accessMode}
              </span>
            )}
          </div>
        </div>

        <div className='flex items-center space-x-2'>
          <input
            type='text'
            readOnly
            value={shareUrl}
            className='flex-1 text-xs bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-600 dark:text-gray-300 select-all focus:outline-none'
          />
          <button
            onClick={handleCopy}
            className='flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition shrink-0'
          >
            {copied ? (
              <>
                <MdCheck className='h-4 w-4' />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <MdContentCopy className='h-4 w-4' />
                <span>Copy link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
