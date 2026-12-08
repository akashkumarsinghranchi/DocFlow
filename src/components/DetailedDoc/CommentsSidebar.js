import React, { useContext, useState } from 'react';
import { MdClose, MdDeleteOutline, MdSend } from 'react-icons/md';
import moment from 'moment';
import { AuthContext } from '../../context/auth/AuthState';
import { DocsContext } from '../../context/docs/DocsState';

const CommentsSidebar = ({ isOpen, onClose }) => {
  const { singleDoc, addComment, deleteComment } = useContext(DocsContext);
  const { user } = useContext(AuthContext);
  const [text, setText] = useState('');

  if (!isOpen) return null;

  const comments = singleDoc?.comments || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !singleDoc?.id) return;

    const newComment = {
      id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      authorName: user?.name || 'Guest User',
      authorPhoto:
        user?.photo || 'https://www.gravatar.com/avatar/?d=mp',
      authorUid: user?.uid || 'guest',
      createdAt: Date.now(),
    };

    setText('');
    await addComment(newComment, singleDoc.id);
  };

  return (
    <aside className='w-72 sm:w-80 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 flex flex-col h-[calc(100vh-84px)] sticky top-0 shrink-0 shadow-sm print:hidden'>
      <div className='flex items-center justify-between px-4 py-3 border-b dark:border-gray-800'>
        <h3 className='text-sm font-semibold text-gray-800 dark:text-gray-100'>
          Comments ({comments.length})
        </h3>
        <button
          onClick={onClose}
          className='p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400'
          title='Close comments'
        >
          <MdClose className='h-4 w-4' />
        </button>
      </div>

      <div className='flex-1 overflow-y-auto p-3 space-y-3'>
        {comments.length === 0 ? (
          <p className='text-xs text-gray-400 dark:text-gray-500 text-center py-8'>
            No comments yet. Start a conversation below!
          </p>
        ) : (
          comments.map((cmt) => (
            <div
              key={cmt.id}
              className='bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-3 space-y-1.5'
            >
              <div className='flex items-center justify-between gap-2'>
                <div className='flex items-center space-x-2 min-w-0'>
                  <img
                    src={cmt.authorPhoto}
                    alt={cmt.authorName}
                    className='h-6 w-6 rounded-full shrink-0'
                  />
                  <div className='min-w-0'>
                    <p className='text-xs font-semibold text-gray-800 dark:text-gray-100 truncate'>
                      {cmt.authorName}
                    </p>
                    <p className='text-[10px] text-gray-400'>
                      {moment(cmt.createdAt).fromNow()}
                    </p>
                  </div>
                </div>
                {(!cmt.authorUid || cmt.authorUid === user?.uid) && (
                  <button
                    onClick={() =>
                      deleteComment(cmt.id, comments, singleDoc.id)
                    }
                    className='text-gray-400 hover:text-red-500 p-1'
                    title='Delete comment'
                  >
                    <MdDeleteOutline className='h-4 w-4' />
                  </button>
                )}
              </div>
              <p className='text-xs text-gray-700 dark:text-gray-200 whitespace-pre-wrap'>
                {cmt.text}
              </p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className='p-3 border-t dark:border-gray-800 bg-gray-50 dark:bg-gray-900'>
        <div className='flex items-center space-x-2'>
          <input
            type='text'
            placeholder='Add a comment...'
            value={text}
            onChange={(e) => setText(e.target.value)}
            className='flex-1 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-800 dark:text-gray-100 focus:outline-none focus:border-indigo-500'
          />
          <button
            type='submit'
            disabled={!text.trim()}
            className='p-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-lg transition'
            title='Post comment'
          >
            <MdSend className='h-4 w-4' />
          </button>
        </div>
      </form>
    </aside>
  );
};

export default CommentsSidebar;
