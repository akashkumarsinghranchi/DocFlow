import React, { useState } from 'react';
import { MdViewList, MdViewModule } from 'react-icons/md';
import ListView from '../docs/ListView';

const RecentDocs = ({
  docs,
  filterMode = 'all',
  setFilterMode,
  totalCount = 0,
  starredCount = 0,
}) => {
  const [viewMode, setViewMode] = useState('grid');

  return (
    <section className='py-7 px-4 max-w-5xl mx-auto'>
      <div className='flex flex-wrap items-center justify-between gap-3 mb-5'>
        <p className='text-base font-semibold text-gray-800 dark:text-gray-100'>
          Your documents
        </p>
        <div className='flex items-center gap-2 flex-wrap'>
          {setFilterMode && (
            <div className='flex items-center space-x-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl text-xs font-medium'>
              <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filterMode === 'all'
                    ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white'
                }`}
              >
                All ({totalCount})
              </button>
              <button
                onClick={() => setFilterMode('starred')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filterMode === 'starred'
                    ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white'
                }`}
              >
                Starred ({starredCount})
              </button>
            </div>
          )}

          <div className='flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl'>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
              title='Grid view'
            >
              <MdViewModule className='h-4 w-4' />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
              title='List view'
            >
              <MdViewList className='h-4 w-4' />
            </button>
          </div>
        </div>
      </div>

      {docs?.length === 0 ? (
        <div className='rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-800 py-14 text-center'>
          <p className='text-sm text-gray-500 dark:text-gray-400'>
            {filterMode === 'starred'
              ? 'No starred documents yet. Click the star icon on any document to favorite it.'
              : 'No documents found. Click a template above to get started!'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
          {docs?.map((doc) => (
            <ListView doc={doc} key={doc.id} viewMode='grid' />
          ))}
        </div>
      ) : (
        <div className='space-y-1'>
          {docs?.map((doc) => (
            <ListView doc={doc} key={doc.id} viewMode='list' />
          ))}
        </div>
      )}
    </section>
  );
};

export default RecentDocs;
