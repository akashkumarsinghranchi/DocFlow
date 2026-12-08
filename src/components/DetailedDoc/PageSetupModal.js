import React, { useContext, useState } from 'react';
import { MdClose, MdPalette } from 'react-icons/md';
import { DocsContext } from '../../context/docs/DocsState';

const PAGE_COLORS = [
  { id: '#ffffff', label: 'White' },
  { id: '#fefce8', label: 'Warm Cream' },
  { id: '#eff6ff', label: 'Soft Blue' },
  { id: '#ecfdf5', label: 'Mint' },
  { id: '#f5f3ff', label: 'Lavender' },
  { id: '#1e293b', label: 'Dark Slate' },
];

const MARGINS = [
  { id: 'narrow', label: 'Narrow' },
  { id: 'normal', label: 'Normal' },
  { id: 'wide', label: 'Wide' },
];

const PageSetupModal = ({ isOpen, onClose, isViewOnly }) => {
  const { singleDoc, updateDocumentFields } = useContext(DocsContext);
  const currentSetup = singleDoc?.pageSetup || { bg: '#ffffff', margin: 'normal' };
  const [bg, setBg] = useState(currentSetup.bg || '#ffffff');
  const [margin, setMargin] = useState(currentSetup.margin || 'normal');

  if (!isOpen) return null;

  const handleApply = async () => {
    if (singleDoc?.id && !isViewOnly) {
      await updateDocumentFields({ pageSetup: { bg, margin } }, singleDoc.id);
    }
    onClose();
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      onClick={onClose}
    >
      <div
        className='bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-5 border border-gray-100 dark:border-gray-700'
        onClick={(e) => e.stopPropagation()}
      >
        <div className='flex items-center justify-between'>
          <div className='flex items-center space-x-2'>
            <MdPalette className='h-5 w-5 text-indigo-600 dark:text-indigo-400' />
            <h3 className='text-lg font-semibold text-gray-800 dark:text-gray-100'>
              Page Setup
            </h3>
          </div>
          <button
            onClick={onClose}
            className='p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500'
          >
            <MdClose className='h-5 w-5' />
          </button>
        </div>

        <div className='space-y-3'>
          <div>
            <p className='text-xs font-medium text-gray-600 dark:text-gray-300 mb-2'>
              Page Color
            </p>
            <div className='flex flex-wrap gap-2'>
              {PAGE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type='button'
                  onClick={() => setBg(c.id)}
                  title={c.label}
                  style={{ backgroundColor: c.id }}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    bg === c.id
                      ? 'border-indigo-600 scale-110 shadow'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <p className='text-xs font-medium text-gray-600 dark:text-gray-300 mb-2'>
              Page Margins
            </p>
            <div className='grid grid-cols-3 gap-2 text-xs'>
              {MARGINS.map((m) => (
                <button
                  key={m.id}
                  type='button'
                  onClick={() => setMargin(m.id)}
                  className={`py-2 rounded-lg border font-medium transition ${
                    margin === m.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className='flex justify-end gap-2 pt-2'>
          <button
            type='button'
            onClick={onClose}
            className='px-4 py-2 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
          >
            Cancel
          </button>
          <button
            type='button'
            disabled={isViewOnly}
            onClick={handleApply}
            className='px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white'
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};

export default PageSetupModal;
