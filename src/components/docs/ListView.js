import React, { useContext } from 'react';
import {
  MdComment,
  MdDelete,
  MdLock,
  MdStar,
  MdStarBorder,
  MdTab,
  MdTextSnippet,
  MdVisibility,
} from 'react-icons/md';
import moment from 'moment';
import { DocsContext } from '../../context/docs/DocsState';
import { getCoverClass } from '../../helpers';
import { Link } from 'react-router-dom';

const getDocPreview = (doc) => {
  const blocks = doc?.tabs?.[0]?.content?.blocks || doc?.content?.blocks || [];
  const text = blocks
    .map((b) => b.text)
    .filter(Boolean)
    .join(' ')
    .trim();
  return text || 'Empty document — click to start writing...';
};

const ListView = ({ doc, viewMode = 'list' }) => {
  const { deleteDocument, storeSingleDoc, toggleStarDocument } =
    useContext(DocsContext);

  const handleDelete = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    const confirmed = window.confirm('Are you sure you want to delete this?');
    if (confirmed) {
      deleteDocument(id);
    }
  };

  const handleStar = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleStarDocument(!doc?.isStarred, doc.id);
  };

  const dateText = doc?.timeStamp?.toDate
    ? moment(doc.timeStamp.toDate()).format('DD MMM YYYY')
    : 'Just now';

  const tabCount = doc?.tabs?.length || 1;
  const commentCount = doc?.comments?.length || 0;
  const coverClass = getCoverClass(doc?.cover);

  if (viewMode === 'grid') {
    return (
      <Link
        to={`/document/${doc.id}`}
        onClick={() => storeSingleDoc(doc)}
        className='group bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all transform hover:-translate-y-0.5 flex flex-col justify-between h-48'
      >
        {coverClass && <div className={`h-2 w-full ${coverClass}`} />}
        <div className='p-4 flex flex-col justify-between flex-1'>
        <div>
          <div className='flex items-start justify-between gap-2 mb-2'>
            <div className='flex items-center gap-2 min-w-0'>
              <div className='p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0'>
                {doc?.icon ? (
                  <span className='text-base leading-none'>{doc.icon}</span>
                ) : (
                  <MdTextSnippet className='h-5 w-5' />
                )}
              </div>
              <h3 className='text-sm font-semibold text-gray-800 dark:text-gray-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400'>
                {doc?.title}
              </h3>
            </div>
            <div className='flex items-center gap-0.5 shrink-0'>
              <button
                onClick={handleStar}
                className='p-1 rounded-full hover:bg-amber-50 dark:hover:bg-amber-900/30 transition'
                title={doc?.isStarred ? 'Remove from Starred' : 'Add to Starred'}
              >
                {doc?.isStarred ? (
                  <MdStar className='h-4 w-4 text-amber-500' />
                ) : (
                  <MdStarBorder className='h-4 w-4 text-gray-400 hover:text-amber-500' />
                )}
              </button>
              <button
                onClick={(e) => handleDelete(e, doc.id)}
                className='p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/30 transition'
                title='Delete document'
              >
                <MdDelete className='h-4 w-4 text-gray-400 hover:text-red-500' />
              </button>
            </div>
          </div>

          <p className='text-xs text-gray-500 dark:text-gray-400 line-clamp-3 leading-relaxed'>
            {getDocPreview(doc)}
          </p>
        </div>

        <div className='flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-400'>
          <span>{dateText}</span>
          <div className='flex items-center gap-2'>
            {doc?.accessMode === 'restricted' && (
              <span className='inline-flex items-center gap-0.5 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded'>
                <MdLock className='h-3 w-3' />
                Restricted
              </span>
            )}
            {doc?.accessMode === 'view' && (
              <span className='inline-flex items-center gap-0.5 bg-gray-100 dark:bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded'>
                <MdVisibility className='h-3 w-3' />
                View
              </span>
            )}
            {tabCount > 1 && (
              <span className='inline-flex items-center gap-0.5'>
                <MdTab className='h-3 w-3' />
                {tabCount}
              </span>
            )}
            {commentCount > 0 && (
              <span className='inline-flex items-center gap-0.5'>
                <MdComment className='h-3 w-3' />
                {commentCount}
              </span>
            )}
          </div>
        </div>
        </div>
      </Link>
    );
  }

  return (
    <section
      className='cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900 rounded-xl px-3 transition'
      onClick={() => storeSingleDoc(doc)}
    >
      <div className='flex items-center justify-between py-3 gap-3'>
        <Link
          to={`/document/${doc.id}`}
          className='flex items-center gap-3 min-w-0 flex-1'
        >
          {doc?.icon ? (
            <span className='text-lg shrink-0'>{doc.icon}</span>
          ) : (
            <MdTextSnippet className='h-6 w-6 text-indigo-600 dark:text-indigo-400 shrink-0' />
          )}
          <p className='text-sm font-medium text-gray-800 dark:text-gray-100 truncate'>
            {doc?.title}
          </p>
          {doc?.accessMode === 'view' && (
            <span className='text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-full shrink-0'>
              View only
            </span>
          )}
          {doc?.accessMode === 'restricted' && (
            <span className='text-[10px] font-medium bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full shrink-0'>
              Restricted
            </span>
          )}
        </Link>
        <div className='flex items-center gap-4 sm:gap-6 shrink-0'>
          <p className='text-xs text-gray-500 dark:text-gray-400 md:block hidden'>
            {dateText}
          </p>
          <button
            onClick={handleStar}
            className='p-1 rounded-full hover:bg-amber-50 dark:hover:bg-amber-900/30 transition'
            title={doc?.isStarred ? 'Remove from Starred' : 'Add to Starred'}
          >
            {doc?.isStarred ? (
              <MdStar className='h-5 w-5 text-amber-500' />
            ) : (
              <MdStarBorder className='h-5 w-5 text-gray-400 hover:text-amber-500' />
            )}
          </button>
          <button
            onClick={(e) => handleDelete(e, doc.id)}
            className='p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/30 transition'
            title='Delete document'
          >
            <MdDelete className='h-5 w-5 text-gray-500 dark:text-gray-400 hover:text-red-500' />
          </button>
        </div>
      </div>
      <hr className='dark:border-gray-800' />
    </section>
  );
};

export default ListView;
