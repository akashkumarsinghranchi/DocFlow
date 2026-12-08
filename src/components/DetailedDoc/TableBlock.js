import React from 'react';
import { MdAdd, MdDeleteOutline } from 'react-icons/md';

const TableBlock = ({ block, contentState, blockProps }) => {
  const entityKey = block.getEntityAt(0);
  if (!entityKey) return null;

  const entity = contentState.getEntity(entityKey);
  const data = entity.getData() || {};
  const rows = Array.isArray(data.rows) ? data.rows : [['Header 1', 'Header 2'], ['Cell', 'Cell']];
  const isReadOnly = blockProps?.readOnly;
  const isDarkPage = blockProps?.isDarkPage;

  const updateRows = (nextRows) => {
    if (isReadOnly || !blockProps?.onUpdateTable) return;
    blockProps.onUpdateTable(entityKey, nextRows);
  };

  const handleCellChange = (rIdx, cIdx, val) => {
    const nextRows = rows.map((row, r) =>
      r === rIdx ? row.map((cell, c) => (c === cIdx ? val : cell)) : row
    );
    updateRows(nextRows);
  };

  const handleAddRow = () => {
    const colCount = rows[0]?.length || 2;
    updateRows([...rows, Array.from({ length: colCount }, () => '')]);
  };

  const handleAddCol = () => {
    updateRows(
      rows.map((row, idx) => [...row, idx === 0 ? `Header ${row.length + 1}` : ''])
    );
  };

  const handleRemoveTable = () => {
    if (isReadOnly || !blockProps?.onRemoveBlock) return;
    blockProps.onRemoveBlock(block.getKey());
  };

  return (
    <div className='my-4 select-none' contentEditable={false}>
      <div
        className={`overflow-x-auto rounded-lg border ${
          isDarkPage ? 'border-gray-600' : 'border-gray-300'
        }`}
      >
        <table className='w-full border-collapse text-sm'>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={
                  rIdx === 0
                    ? isDarkPage
                      ? 'bg-indigo-950/60 font-semibold'
                      : 'bg-indigo-50/70 font-semibold'
                    : isDarkPage
                    ? 'bg-slate-900'
                    : 'bg-white'
                }
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`border p-0 min-w-[90px] ${
                      isDarkPage ? 'border-gray-700' : 'border-gray-300'
                    }`}
                  >
                    <input
                      type='text'
                      readOnly={isReadOnly}
                      value={cell}
                      placeholder={rIdx === 0 ? `Col ${cIdx + 1}` : 'Type...'}
                      onChange={(e) => handleCellChange(rIdx, cIdx, e.target.value)}
                      className={`w-full px-3 py-2 bg-transparent focus:outline-none ${
                        isDarkPage
                          ? 'text-gray-100 placeholder:text-gray-500 focus:bg-indigo-900/30'
                          : 'text-gray-900 placeholder:text-gray-400 focus:bg-indigo-50/40'
                      }`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!isReadOnly && (
        <div className='flex items-center gap-2 mt-1.5 text-[11px] text-gray-500'>
          <button
            type='button'
            onClick={handleAddRow}
            className='inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
          >
            <MdAdd className='h-3 w-3' />
            Row
          </button>
          <button
            type='button'
            onClick={handleAddCol}
            className='inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
          >
            <MdAdd className='h-3 w-3' />
            Col
          </button>
          <button
            type='button'
            onClick={handleRemoveTable}
            className='inline-flex items-center gap-0.5 px-2 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500 ml-auto'
          >
            <MdDeleteOutline className='h-3.5 w-3.5' />
            Remove table
          </button>
        </div>
      )}
    </div>
  );
};

export default TableBlock;
