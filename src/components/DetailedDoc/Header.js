import { useContext, useState, useEffect, useRef } from 'react';
import { DocsContext } from '../../context/docs/DocsState';
import BrandLogo from '../utils/BrandLogo';
import { AuthContext } from '../../context/auth/AuthState';
import { ThemeContext } from '../../context/theme/ThemeState';
import { Link, useNavigate } from 'react-router-dom';
import {
  MdAddReaction,
  MdCloudDone,
  MdComment,
  MdDarkMode,
  MdHistory,
  MdLightMode,
  MdLock,
  MdPublic,
  MdSlideshow,
  MdStar,
  MdStarBorder,
  MdVisibility,
} from 'react-icons/md';
import { COVER_PRESETS, EMOJI_PRESETS } from '../../helpers';
import ShareModal from './ShareModal';
import HistoryModal from './HistoryModal';
import PageSetupModal from './PageSetupModal';
import PresentationModal from './PresentationModal';

const escapeHtml = (str) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const getBlockTableRows = (block, entityMap) => {
  const key = block?.entityRanges?.[0]?.key;
  if (key === undefined || !entityMap) return null;
  const entity = entityMap[key];
  if (entity?.type === 'TABLE' && Array.isArray(entity?.data?.rows)) {
    return entity.data.rows;
  }
  return null;
};

const blocksToTxt = (blocks = [], entityMap = {}) =>
  blocks
    .map((b) => {
      if (b.type === 'atomic') {
        const rows = getBlockTableRows(b, entityMap);
        if (rows) return rows.map((r) => r.join('\t')).join('\n');
      }
      return b.text || '';
    })
    .join('\n');

const blocksToMarkdown = (blocks = [], entityMap = {}) =>
  blocks
    .map((b) => {
      if (b.type === 'atomic') {
        const rows = getBlockTableRows(b, entityMap);
        if (rows && rows.length > 0) {
          const header = `| ${rows[0].join(' | ')} |`;
          const sep = `| ${rows[0].map(() => '---').join(' | ')} |`;
          const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`);
          return [header, sep, ...body].join('\n');
        }
      }
      const text = b.text || '';
      switch (b.type) {
        case 'header-one':
          return `# ${text}`;
        case 'header-two':
          return `## ${text}`;
        case 'header-three':
          return `### ${text}`;
        case 'unordered-list-item':
          return `- ${text}`;
        case 'ordered-list-item':
          return `1. ${text}`;
        case 'blockquote':
          return `> ${text}`;
        case 'code-block':
          return `\`\`\`\n${text}\n\`\`\``;
        default:
          return text;
      }
    })
    .join('\n\n');

const blocksToHtml = (docTitle, blocks = [], entityMap = {}) => {
  const body = blocks
    .map((b) => {
      if (b.type === 'atomic') {
        const rows = getBlockTableRows(b, entityMap);
        if (rows) {
          const trs = rows
            .map(
              (r, rIdx) =>
                `<tr>${r
                  .map((c) =>
                    rIdx === 0
                      ? `<th>${escapeHtml(c)}</th>`
                      : `<td>${escapeHtml(c)}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('');
          return `<table>${trs}</table>`;
        }
      }
      const text = escapeHtml(b.text || '');
      switch (b.type) {
        case 'header-one':
          return `<h1>${text}</h1>`;
        case 'header-two':
          return `<h2>${text}</h2>`;
        case 'header-three':
          return `<h3>${text}</h3>`;
        case 'unordered-list-item':
          return `<ul><li>${text}</li></ul>`;
        case 'ordered-list-item':
          return `<ol><li>${text}</li></ol>`;
        case 'blockquote':
          return `<blockquote>${text}</blockquote>`;
        case 'code-block':
          return `<pre><code>${text}</code></pre>`;
        default:
          return `<p>${text || '&nbsp;'}</p>`;
      }
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle || 'Untitled Document')}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 780px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #1f2937; }
    blockquote { border-left: 3px solid #4f46e5; padding-left: 12px; color: #4b5563; }
    pre { background: #f3f4f6; padding: 12px; border-radius: 8px; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #d1d5db; padding: 8px 12px; text-align: left; }
    th { background: #eef2ff; }
  </style>
</head>
<body>
${body}
</body>
</html>`;
};

const Header = ({
  showComments,
  setShowComments,
  setFocusMode,
  activeTabId,
  accessLevel,
  zoom,
  setZoom,
  setShowFind,
  editorActionsRef,
}) => {
  const {
    singleDoc,
    updateDocument,
    updateDocumentFields,
    toggleStarDocument,
    duplicateDocument,
  } = useContext(DocsContext);
  const { user } = useContext(AuthContext);
  const { darkMode, toggleDarkMode } = useContext(ThemeContext);
  const navigate = useNavigate();

  const [title, setTitle] = useState(singleDoc?.title || '');
  const [shareOpen, setShareOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [presentOpen, setPresentOpen] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);

  const menuBarRef = useRef(null);
  const coverPickerRef = useRef(null);
  const isViewOnly = accessLevel === 'view';

  useEffect(() => {
    if (singleDoc?.title !== undefined) {
      setTitle(singleDoc.title);
    }
  }, [singleDoc?.title]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
      if (
        coverPickerRef.current &&
        !coverPickerRef.current.contains(e.target)
      ) {
        setCoverPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    if (singleDoc?.id && nextTitle && !isViewOnly) {
      updateDocument(nextTitle, singleDoc.id);
    }
  };

  const triggerDownload = (content, ext, mime) => {
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title || 'Untitled Document'}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setOpenMenu(null);
  };

  const handleExport = (format) => {
    const activeTab = singleDoc?.tabs?.find((t) => t.id === activeTabId);
    const contentObj = activeTab?.content || singleDoc?.content || {};
    const blocks = contentObj.blocks || [];
    const entityMap = contentObj.entityMap || {};
    if (format === 'txt') {
      triggerDownload(blocksToTxt(blocks, entityMap), 'txt', 'text/plain');
    } else if (format === 'md') {
      triggerDownload(
        blocksToMarkdown(blocks, entityMap),
        'md',
        'text/markdown'
      );
    } else if (format === 'html') {
      triggerDownload(
        blocksToHtml(title, blocks, entityMap),
        'html',
        'text/html'
      );
    }
  };

  const handleDuplicate = async () => {
    setOpenMenu(null);
    if (!singleDoc) return;
    const newId = await duplicateDocument(singleDoc, user?.uid);
    if (newId) {
      navigate(`/document/${newId}`);
    }
  };

  const runAction = (fn) => {
    setOpenMenu(null);
    if (typeof fn === 'function') fn();
  };

  const commentCount = singleDoc?.comments?.length || 0;
  const versionCount = singleDoc?.versions?.length || 0;
  const accessMode = singleDoc?.accessMode || 'edit';

  const activeCollaborators = Object.values(singleDoc?.activeUsers || {}).filter(
    (u) => u?.uid !== user?.uid && Date.now() - (u?.lastSeen || 0) < 90000
  );

  const menuBtnClass = (name) =>
    `px-2 py-0.5 rounded text-[13px] transition ${
      openMenu === name
        ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white'
        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
    }`;

  const itemClass =
    'w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700 flex items-center justify-between gap-4 disabled:opacity-40';

  return (
    <>
      <header className='relative z-50 flex justify-between items-center px-3 py-2 bg-white dark:bg-gray-900 print:hidden'>
        <div className='flex items-center gap-2 min-w-0 flex-1'>
          <Link to='/' className='shrink-0'>
            <BrandLogo showText={false} />
          </Link>

          <div className='min-w-0 flex-1'>
            <div className='flex items-center space-x-1.5 relative' ref={coverPickerRef}>
              {!isViewOnly && (
                <button
                  onClick={() => setCoverPickerOpen((o) => !o)}
                  className='p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition shrink-0'
                  title='Set document icon & cover'
                >
                  {singleDoc?.icon ? (
                    <span className='text-lg leading-none'>{singleDoc.icon}</span>
                  ) : (
                    <MdAddReaction className='h-4 w-4' />
                  )}
                </button>
              )}
              {coverPickerOpen && (
                <div className='absolute left-0 top-9 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl p-3 z-50 space-y-3'>
                  <div>
                    <div className='flex items-center justify-between mb-1.5'>
                      <span className='text-[11px] font-semibold text-gray-500 dark:text-gray-400'>
                        Icon
                      </span>
                      {singleDoc?.icon && (
                        <button
                          onClick={() =>
                            updateDocumentFields({ icon: '' }, singleDoc.id)
                          }
                          className='text-[10px] text-red-500 hover:underline'
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className='flex flex-wrap gap-1.5'>
                      {EMOJI_PRESETS.map((em) => (
                        <button
                          key={em}
                          onClick={() =>
                            updateDocumentFields({ icon: em }, singleDoc.id)
                          }
                          className={`p-1.5 rounded-lg text-base hover:bg-gray-100 dark:hover:bg-gray-700 ${
                            singleDoc?.icon === em
                              ? 'bg-indigo-100 dark:bg-indigo-900/50'
                              : ''
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className='text-[11px] font-semibold text-gray-500 dark:text-gray-400 block mb-1.5'>
                      Cover Banner
                    </span>
                    <div className='grid grid-cols-5 gap-1.5'>
                      {COVER_PRESETS.map((cov) => (
                        <button
                          key={cov.id || 'none'}
                          onClick={() =>
                            updateDocumentFields({ cover: cov.id }, singleDoc.id)
                          }
                          title={cov.label}
                          className={`h-6 rounded-md border ${
                            cov.className || 'bg-gray-100 dark:bg-gray-700'
                          } ${
                            (singleDoc?.cover || '') === cov.id
                              ? 'ring-2 ring-indigo-600'
                              : 'border-gray-300 dark:border-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <input
                type='text'
                disabled={isViewOnly}
                className='text-[17px] font-medium px-1.5 py-0.5 rounded bg-transparent text-gray-800 dark:text-gray-100 hover:border border-transparent focus:border-indigo-500 focus:outline-none disabled:bg-transparent truncate max-w-[180px] sm:max-w-xs'
                value={title}
                onChange={handleTitleChange}
              />
              {singleDoc?.id && (
                <button
                  onClick={() =>
                    toggleStarDocument(!singleDoc?.isStarred, singleDoc.id)
                  }
                  className='p-1 rounded-full hover:bg-amber-50 dark:hover:bg-amber-900/30 transition shrink-0'
                  title={
                    singleDoc?.isStarred
                      ? 'Remove from Starred'
                      : 'Add to Starred'
                  }
                >
                  {singleDoc?.isStarred ? (
                    <MdStar className='h-4 w-4 text-amber-500' />
                  ) : (
                    <MdStarBorder className='h-4 w-4 text-gray-400 hover:text-amber-500' />
                  )}
                </button>
              )}
              <span
                className='hidden sm:inline-flex items-center space-x-1 text-xs text-gray-400 shrink-0'
                title='All changes saved'
              >
                <MdCloudDone className='h-4 w-4' />
              </span>
            </div>

            {/* Classic Google Docs Menu Bar */}
            <div
              ref={menuBarRef}
              className='flex flex-wrap items-center gap-0.5 relative mt-0.5'
            >
              <div className='relative'>
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'file' ? null : 'file')
                  }
                  className={menuBtnClass('file')}
                >
                  File
                </button>
                {openMenu === 'file' && (
                  <div className='absolute left-0 mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-50'>
                    <button
                      onClick={() => runAction(() => navigate('/'))}
                      className={itemClass}
                    >
                      <span>New / Home</span>
                    </button>
                    <button
                      onClick={handleDuplicate}
                      className={itemClass}
                    >
                      <span>Make a copy</span>
                    </button>
                    <hr className='my-1 border-gray-100 dark:border-gray-700' />
                    <button
                      onClick={() => handleExport('txt')}
                      className={itemClass}
                    >
                      <span>Download (.txt)</span>
                    </button>
                    <button
                      onClick={() => handleExport('md')}
                      className={itemClass}
                    >
                      <span>Download (.md)</span>
                    </button>
                    <button
                      onClick={() => handleExport('html')}
                      className={itemClass}
                    >
                      <span>Download (.html)</span>
                    </button>
                    <hr className='my-1 border-gray-100 dark:border-gray-700' />
                    <button
                      onClick={() => runAction(() => setPageSetupOpen(true))}
                      className={itemClass}
                    >
                      <span>Page setup</span>
                    </button>
                    <button
                      onClick={() => runAction(() => window.print())}
                      className={itemClass}
                    >
                      <span>Print</span>
                      <span className='text-[10px] text-gray-400'>⌘P</span>
                    </button>
                  </div>
                )}
              </div>

              <div className='relative'>
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'edit' ? null : 'edit')
                  }
                  className={menuBtnClass('edit')}
                >
                  Edit
                </button>
                {openMenu === 'edit' && (
                  <div className='absolute left-0 mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-50'>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(editorActionsRef?.current?.undo)
                      }
                      className={itemClass}
                    >
                      <span>Undo</span>
                      <span className='text-[10px] text-gray-400'>⌘Z</span>
                    </button>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(editorActionsRef?.current?.redo)
                      }
                      className={itemClass}
                    >
                      <span>Redo</span>
                      <span className='text-[10px] text-gray-400'>⌘Y</span>
                    </button>
                    <hr className='my-1 border-gray-100 dark:border-gray-700' />
                    <button
                      onClick={() =>
                        runAction(() => setShowFind && setShowFind((f) => !f))
                      }
                      className={itemClass}
                    >
                      <span>Find and replace</span>
                    </button>
                  </div>
                )}
              </div>

              <div className='relative'>
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'view' ? null : 'view')
                  }
                  className={menuBtnClass('view')}
                >
                  View
                </button>
                {openMenu === 'view' && (
                  <div className='absolute left-0 mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-50'>
                    <button
                      onClick={() => runAction(() => setPresentOpen(true))}
                      className={itemClass}
                    >
                      <span>Present slides</span>
                    </button>
                    <button
                      onClick={() => runAction(() => setFocusMode(true))}
                      className={itemClass}
                    >
                      <span>Focus mode</span>
                    </button>
                    <button
                      onClick={() => runAction(toggleDarkMode)}
                      className={itemClass}
                    >
                      <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
                    </button>
                    <button
                      onClick={() =>
                        runAction(() => setShowComments((s) => !s))
                      }
                      className={itemClass}
                    >
                      <span>
                        {showComments ? 'Hide comments' : 'Show comments'}
                      </span>
                    </button>
                    <hr className='my-1 border-gray-100 dark:border-gray-700' />
                    {[0.75, 1, 1.25, 1.5].map((z) => (
                      <button
                        key={z}
                        onClick={() => runAction(() => setZoom(z))}
                        className={itemClass}
                      >
                        <span>Zoom {Math.round(z * 100)}%</span>
                        {zoom === z && (
                          <span className='text-indigo-600 font-bold'>✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className='relative'>
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'insert' ? null : 'insert')
                  }
                  className={menuBtnClass('insert')}
                >
                  Insert
                </button>
                {openMenu === 'insert' && (
                  <div className='absolute left-0 mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-50'>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(editorActionsRef?.current?.openImageCrop)
                      }
                      className={itemClass}
                    >
                      <span>Image / Crop</span>
                    </button>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(editorActionsRef?.current?.openTableModal)
                      }
                      className={itemClass}
                    >
                      <span>Table</span>
                    </button>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(editorActionsRef?.current?.insertChecklist)
                      }
                      className={itemClass}
                    >
                      <span>Checklist (☐)</span>
                    </button>
                  </div>
                )}
              </div>

              <div className='relative hidden sm:block'>
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'format' ? null : 'format')
                  }
                  className={menuBtnClass('format')}
                >
                  Format
                </button>
                {openMenu === 'format' && (
                  <div className='absolute left-0 mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-50'>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(() =>
                          editorActionsRef?.current?.toggleInlineStyle('BOLD')
                        )
                      }
                      className={itemClass}
                    >
                      <span>Bold</span>
                      <span className='text-[10px] text-gray-400'>⌘B</span>
                    </button>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(() =>
                          editorActionsRef?.current?.toggleInlineStyle('ITALIC')
                        )
                      }
                      className={itemClass}
                    >
                      <span>Italic</span>
                      <span className='text-[10px] text-gray-400'>⌘I</span>
                    </button>
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(() =>
                          editorActionsRef?.current?.toggleInlineStyle(
                            'UNDERLINE'
                          )
                        )
                      }
                      className={itemClass}
                    >
                      <span>Underline</span>
                      <span className='text-[10px] text-gray-400'>⌘U</span>
                    </button>
                    <hr className='my-1 border-gray-100 dark:border-gray-700' />
                    <button
                      disabled={isViewOnly}
                      onClick={() =>
                        runAction(editorActionsRef?.current?.clearFormatting)
                      }
                      className={itemClass}
                    >
                      <span>Clear formatting</span>
                    </button>
                  </div>
                )}
              </div>

              <div className='relative hidden sm:block'>
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'tools' ? null : 'tools')
                  }
                  className={menuBtnClass('tools')}
                >
                  Tools
                </button>
                {openMenu === 'tools' && (
                  <div className='absolute left-0 mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-50'>
                    <button
                      onClick={() => runAction(() => setHistoryOpen(true))}
                      className={itemClass}
                    >
                      <span>Version history</span>
                    </button>
                    <button
                      onClick={() =>
                        runAction(() => setShowComments((s) => !s))
                      }
                      className={itemClass}
                    >
                      <span>Comments ({commentCount})</span>
                    </button>
                    <button
                      onClick={() => runAction(() => setPageSetupOpen(true))}
                      className={itemClass}
                    >
                      <span>Page setup</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Minimal right-side icons + rounded Share pill + Avatar */}
        <div className='flex items-center space-x-1.5 shrink-0'>
          {activeCollaborators.length > 0 && (
            <div className='hidden sm:flex -space-x-2 mr-1'>
              {activeCollaborators.slice(0, 4).map((collab) => (
                <img
                  key={collab.uid}
                  src={collab.photo}
                  alt={collab.name}
                  title={`${collab.name} is viewing`}
                  className='h-7 w-7 rounded-full border-2 border-white dark:border-gray-900 object-cover'
                />
              ))}
            </div>
          )}

          <button
            onClick={() => setPresentOpen(true)}
            className='p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition'
            title='Present slides'
          >
            <MdSlideshow className='h-5 w-5' />
          </button>

          <button
            onClick={() => setHistoryOpen(true)}
            className='relative p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition'
            title='Version history'
          >
            <MdHistory className='h-5 w-5' />
            {versionCount > 0 && (
              <span className='absolute top-1 right-1 h-2 w-2 rounded-full bg-indigo-500' />
            )}
          </button>

          <button
            onClick={() => setShowComments((s) => !s)}
            className={`relative p-2 rounded-full transition ${
              showComments
                ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
            title='Comments'
          >
            <MdComment className='h-5 w-5' />
            {commentCount > 0 && (
              <span className='absolute -top-0.5 -right-0.5 bg-indigo-600 text-white text-[9px] font-bold px-1 rounded-full'>
                {commentCount}
              </span>
            )}
          </button>

          <button
            onClick={toggleDarkMode}
            className='p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition'
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? (
              <MdLightMode className='h-5 w-5 text-amber-400' />
            ) : (
              <MdDarkMode className='h-5 w-5' />
            )}
          </button>

          <button
            onClick={() => setShareOpen(true)}
            className='flex items-center space-x-1.5 bg-[#C2E7FF] hover:bg-[#b3dcf8] text-[#001D35] dark:bg-indigo-600 dark:hover:bg-indigo-700 dark:text-white text-sm font-medium px-4 py-2 rounded-full shadow-sm transition'
            title='Share & permissions'
          >
            {accessMode === 'restricted' ? (
              <MdLock className='h-4 w-4' />
            ) : accessMode === 'view' ? (
              <MdVisibility className='h-4 w-4' />
            ) : (
              <MdPublic className='h-4 w-4' />
            )}
            <span>Share</span>
          </button>

          {user?.photo && (
            <img
              src={user.photo}
              alt='account'
              className='h-8 w-8 rounded-full cursor-pointer ml-1 border border-gray-200 dark:border-gray-700'
            />
          )}
        </div>
      </header>

      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} />
      <HistoryModal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        isViewOnly={isViewOnly}
      />
      <PageSetupModal
        isOpen={pageSetupOpen}
        onClose={() => setPageSetupOpen(false)}
        isViewOnly={isViewOnly}
      />
      <PresentationModal
        isOpen={presentOpen}
        onClose={() => setPresentOpen(false)}
        singleDoc={singleDoc}
      />
    </>
  );
};

export default Header;
