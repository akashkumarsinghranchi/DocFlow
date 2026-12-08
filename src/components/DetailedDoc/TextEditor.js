import {
  AtomicBlockUtils,
  convertFromRaw,
  convertToRaw,
  EditorState,
  Modifier,
  RichUtils,
  SelectionState,
} from 'draft-js';
import { useContext, useEffect, useRef, useState } from 'react';
import { Editor } from 'react-draft-wysiwyg';
import 'react-draft-wysiwyg/dist/react-draft-wysiwyg.css';
import {
  MdAdd,
  MdCheckBox,
  MdClose,
  MdCode,
  MdCrop,
  MdDeleteOutline,
  MdEdit,
  MdFindReplace,
  MdFormatQuote,
  MdFullscreenExit,
  MdGridOn,
  MdMic,
  MdMicOff,
  MdSearch,
  MdTitle,
  MdViewSidebar,
} from 'react-icons/md';
import { useParams } from 'react-router-dom';
import { DocsContext } from '../../context/docs/DocsState';
import { ThemeContext } from '../../context/theme/ThemeState';
import { compressImageToDataUrl, getCoverClass } from '../../helpers';
import CommentsSidebar from './CommentsSidebar';
import ImageCropModal from './ImageCropModal';
import TableBlock from './TableBlock';

const ZOOM_OPTIONS = [
  { label: '75%', value: 0.75 },
  { label: '100%', value: 1 },
  { label: '125%', value: 1.25 },
  { label: '150%', value: 1.5 },
];

const MARGIN_CLASSES = {
  narrow: 'px-6 pb-8',
  normal: 'px-10 pb-10',
  wide: 'px-16 pb-12',
};

const TextEditor = ({
  showComments,
  setShowComments,
  focusMode,
  setFocusMode,
  activeTabId,
  setActiveTabId,
  accessLevel,
  zoom,
  setZoom,
  showFind,
  setShowFind,
  editorActionsRef,
}) => {
  const [editorState, setEditorState] = useState(EditorState.createEmpty());
  const [readOnly, setReadOnly] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [renamingTabId, setRenamingTabId] = useState(null);
  const [tabTitleInput, setTabTitleInput] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [menuSearchFocused, setMenuSearchFocused] = useState(false);
  const [mobileTabsOpen, setMobileTabsOpen] = useState(false);
  const [slashOpen, setSlashOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');

  const tablePopoverRef = useRef(null);
  const menuSearchRef = useRef(null);
  const slashMenuRef = useRef(null);
  const recognitionRef = useRef(null);
  const editorStateRef = useRef(editorState);
  editorStateRef.current = editorState;
  const { singleDoc, updateDocumentFields } = useContext(DocsContext);
  const { darkMode } = useContext(ThemeContext);
  const { id } = useParams();

  const isForcedViewOnly = accessLevel === 'view';
  const effectiveReadOnly = isForcedViewOnly || readOnly;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        tablePopoverRef.current &&
        !tablePopoverRef.current.contains(e.target)
      ) {
        setTableModalOpen(false);
      }
      if (menuSearchRef.current && !menuSearchRef.current.contains(e.target)) {
        setMenuSearchFocused(false);
      }
      if (slashMenuRef.current && !slashMenuRef.current.contains(e.target)) {
        setSlashOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setSlashOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  // Stop speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const docTabs =
    Array.isArray(singleDoc?.tabs) && singleDoc.tabs.length > 0
      ? singleDoc.tabs
      : [{ id: 'tab-1', title: 'Tab 1', content: singleDoc?.content || null }];

  const currentTab = docTabs.find((t) => t.id === activeTabId) || docTabs[0];

  useEffect(() => {
    const incomingContent = currentTab?.content;
    if (incomingContent) {
      const currentRaw = JSON.stringify(
        convertToRaw(editorState.getCurrentContent())
      );
      const incomingRaw = JSON.stringify(incomingContent);
      if (currentRaw !== incomingRaw) {
        setEditorState(
          EditorState.createWithContent(convertFromRaw(incomingContent))
        );
      }
    } else if (
      editorState.getCurrentContent().getPlainText('').length > 0 &&
      !incomingContent
    ) {
      setEditorState(EditorState.createEmpty());
    }
    // eslint-disable-next-line
  }, [singleDoc?.id, currentTab?.id, currentTab?.content]);

  const persistActiveTabContent = async (rawContent) => {
    if (!id) return;
    const nextTabs = docTabs.map((t) =>
      t.id === currentTab.id ? { ...t, content: rawContent } : t
    );
    const fields = {
      tabs: nextTabs,
      ...(currentTab.id === docTabs[0].id ? { content: rawContent } : {}),
    };
    await updateDocumentFields(fields, id);
  };

  const handleEditorStateChange = async (nextState) => {
    const contentChanged =
      editorState.getCurrentContent() !== nextState.getCurrentContent();
    setEditorState(nextState);

    if (effectiveReadOnly || !contentChanged) return;

    // Detect "/" slash command trigger at cursor
    const sel = nextState.getSelection();
    const block = nextState
      .getCurrentContent()
      .getBlockForKey(sel.getStartKey());
    const textBefore = block
      ? block.getText().slice(0, sel.getStartOffset())
      : '';
    if (textBefore === '/' || textBefore.endsWith(' /')) {
      setSlashOpen(true);
    } else {
      setSlashOpen(false);
    }

    const rawContent = convertToRaw(nextState.getCurrentContent());
    await persistActiveTabContent(rawContent);
  };

  const runSlashCommand = (type) => {
    setSlashOpen(false);
    if (effectiveReadOnly) return;

    const latest = editorStateRef.current;
    const sel = latest.getSelection();
    const key = sel.getStartKey();
    const offset = sel.getStartOffset();
    const content = latest.getCurrentContent();
    const block = content.getBlockForKey(key);
    let workingState = latest;

    if (block && offset > 0 && block.getText()[offset - 1] === '/') {
      const slashSel = SelectionState.createEmpty(key).merge({
        anchorOffset: offset - 1,
        focusOffset: offset,
      });
      const cleaned = Modifier.replaceText(content, slashSel, '');
      workingState = EditorState.push(latest, cleaned, 'remove-range');
    }

    if (type === 'header-one' || type === 'header-two' || type === 'blockquote' || type === 'code-block') {
      handleEditorStateChange(RichUtils.toggleBlockType(workingState, type));
    } else if (type === 'checklist') {
      const c = workingState.getCurrentContent();
      const s = workingState.getSelection();
      const nextC = Modifier.insertText(c, s, '☐ ');
      handleEditorStateChange(
        EditorState.push(workingState, nextC, 'insert-characters')
      );
    } else if (type === 'table') {
      setEditorState(workingState);
      setTableModalOpen(true);
    } else if (type === 'image') {
      setEditorState(workingState);
      setCropModalOpen(true);
    }
  };

  const handleToggleDictation = () => {
    if (effectiveReadOnly) return;
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechNotice('Voice dictation requires Chrome or Edge.');
      setTimeout(() => setSpeechNotice(''), 3000);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += `${event.results[i][0].transcript} `;
        }
      }
      if (!transcript.trim()) return;

      const latest = editorStateRef.current;
      const content = latest.getCurrentContent();
      const selection = latest.getSelection();
      const nextContent = Modifier.insertText(content, selection, transcript);
      const nextState = EditorState.push(
        latest,
        nextContent,
        'insert-characters'
      );
      handleEditorStateChange(nextState);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setSpeechNotice('Microphone permission blocked or unavailable.');
      setTimeout(() => setSpeechNotice(''), 3000);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const handleInsertChecklist = () => {
    if (effectiveReadOnly) return;
    const content = editorState.getCurrentContent();
    const selection = editorState.getSelection();
    const nextContent = Modifier.insertText(content, selection, '☐ ');
    const nextState = EditorState.push(
      editorState,
      nextContent,
      'insert-characters'
    );
    handleEditorStateChange(nextState);
  };

  // Expose editor actions to Header Menu Bar
  useEffect(() => {
    if (!editorActionsRef) return;
    editorActionsRef.current = {
      undo: () => handleEditorStateChange(EditorState.undo(editorState)),
      redo: () => handleEditorStateChange(EditorState.redo(editorState)),
      openImageCrop: () => setCropModalOpen(true),
      openTableModal: () => setTableModalOpen(true),
      insertChecklist: handleInsertChecklist,
      toggleInlineStyle: (style) =>
        handleEditorStateChange(RichUtils.toggleInlineStyle(editorState, style)),
      clearFormatting: () => {
        const selection = editorState.getSelection();
        let content = editorState.getCurrentContent();
        ['BOLD', 'ITALIC', 'UNDERLINE', 'STRIKETHROUGH'].forEach((style) => {
          content = Modifier.removeInlineStyle(content, selection, style);
        });
        handleEditorStateChange(
          EditorState.push(editorState, content, 'change-inline-style')
        );
      },
    };
  });

  // Multi-tab actions
  const handleAddTab = async () => {
    if (effectiveReadOnly || !id) return;
    const newId = `tab-${Date.now()}`;
    const nextTabs = [
      ...docTabs,
      { id: newId, title: `Tab ${docTabs.length + 1}`, content: null },
    ];
    await updateDocumentFields({ tabs: nextTabs }, id);
    setActiveTabId(newId);
    setEditorState(EditorState.createEmpty());
  };

  const handleDeleteTab = async (e, tabId) => {
    e.stopPropagation();
    if (effectiveReadOnly || !id || docTabs.length <= 1) return;
    const nextTabs = docTabs.filter((t) => t.id !== tabId);
    await updateDocumentFields({ tabs: nextTabs }, id);
    if (currentTab.id === tabId) {
      setActiveTabId(nextTabs[0].id);
    }
  };

  const handleSaveTabRename = async (tabId) => {
    const trimmed = tabTitleInput.trim();
    setRenamingTabId(null);
    if (!trimmed || effectiveReadOnly || !id) return;
    const nextTabs = docTabs.map((t) =>
      t.id === tabId ? { ...t, title: trimmed } : t
    );
    await updateDocumentFields({ tabs: nextTabs }, id);
  };

  const handleToolbarImageUpload = async (file) => {
    const dataUrl = await compressImageToDataUrl(file, 800);
    return { data: { link: dataUrl } };
  };

  const handleInsertCroppedImage = ({ src, width, height, alignment }) => {
    if (effectiveReadOnly) return;
    const contentState = editorState.getCurrentContent();
    const contentWithEntity = contentState.createEntity('IMAGE', 'MUTABLE', {
      src,
      width,
      height,
      alignment,
    });
    const entityKey = contentWithEntity.getLastCreatedEntityKey();
    const newState = EditorState.set(editorState, {
      currentContent: contentWithEntity,
    });
    const inserted = AtomicBlockUtils.insertAtomicBlock(newState, entityKey, ' ');
    handleEditorStateChange(inserted);
  };

  const handleInsertTable = () => {
    if (effectiveReadOnly) return;
    const rCount = Math.max(1, Math.min(10, Number(tableRows) || 3));
    const cCount = Math.max(1, Math.min(8, Number(tableCols) || 3));

    const rows = [
      Array.from({ length: cCount }, (_, c) => `Header ${c + 1}`),
      ...Array.from({ length: Math.max(1, rCount - 1) }, () =>
        Array.from({ length: cCount }, () => '')
      ),
    ];

    const contentState = editorState.getCurrentContent();
    const contentWithEntity = contentState.createEntity('TABLE', 'IMMUTABLE', {
      rows,
    });
    const entityKey = contentWithEntity.getLastCreatedEntityKey();
    const newState = EditorState.set(editorState, {
      currentContent: contentWithEntity,
    });
    const inserted = AtomicBlockUtils.insertAtomicBlock(newState, entityKey, ' ');
    handleEditorStateChange(inserted);
    setTableModalOpen(false);
  };

  const handleUpdateTable = async (entityKey, nextRows) => {
    if (effectiveReadOnly) return;
    const contentState = editorState.getCurrentContent();
    const nextContent = contentState.mergeEntityData(entityKey, {
      rows: nextRows,
    });
    const nextState = EditorState.set(editorState, {
      currentContent: nextContent,
    });
    setEditorState(nextState);
    await persistActiveTabContent(convertToRaw(nextContent));
  };

  const handleRemoveTableBlock = async (blockKey) => {
    if (effectiveReadOnly) return;
    const contentState = editorState.getCurrentContent();
    const block = contentState.getBlockForKey(blockKey);
    if (!block) return;

    const selection = SelectionState.createEmpty(blockKey).merge({
      anchorOffset: 0,
      focusOffset: block.getLength(),
    });
    const cleared = Modifier.removeRange(contentState, selection, 'backward');
    const withoutBlock = Modifier.setBlockType(
      cleared,
      cleared.getSelectionAfter(),
      'unstyled'
    );
    const nextState = EditorState.push(
      editorState,
      withoutBlock,
      'remove-range'
    );
    await handleEditorStateChange(nextState);
  };

  const customBlockRenderFunc = (block) => {
    if (block.getType() === 'atomic') {
      const entityKey = block.getEntityAt(0);
      if (entityKey) {
        const entity = editorState.getCurrentContent().getEntity(entityKey);
        if (entity.getType() === 'TABLE') {
          return {
            component: TableBlock,
            editable: false,
            props: {
              readOnly: effectiveReadOnly,
              isDarkPage,
              onUpdateTable: handleUpdateTable,
              onRemoveBlock: handleRemoveTableBlock,
            },
          };
        }
      }
    }
    return undefined;
  };

  const blocks = editorState.getCurrentContent().getBlocksAsArray();

  const matchCount = (() => {
    if (!findText) return 0;
    const needle = findText.toLowerCase();
    let total = 0;
    for (const block of blocks) {
      const hay = block.getText().toLowerCase();
      let idx = hay.indexOf(needle);
      while (idx !== -1) {
        total += 1;
        idx = hay.indexOf(needle, idx + needle.length);
      }
    }
    return total;
  })();

  const handleReplaceNext = () => {
    if (effectiveReadOnly || !findText) return;
    const needle = findText.toLowerCase();
    let content = editorState.getCurrentContent();

    for (const block of content.getBlocksAsArray()) {
      const idx = block.getText().toLowerCase().indexOf(needle);
      if (idx !== -1) {
        const selection = SelectionState.createEmpty(block.getKey()).merge({
          anchorOffset: idx,
          focusOffset: idx + findText.length,
        });
        content = Modifier.replaceText(content, selection, replaceText);
        const nextState = EditorState.push(
          editorState,
          content,
          'insert-characters'
        );
        handleEditorStateChange(nextState);
        return;
      }
    }
  };

  const handleReplaceAll = () => {
    if (effectiveReadOnly || !findText) return;
    const needle = findText.toLowerCase();
    let content = editorState.getCurrentContent();
    let changed = false;

    for (const block of content.getBlocksAsArray()) {
      const hay = block.getText().toLowerCase();
      const offsets = [];
      let idx = hay.indexOf(needle);
      while (idx !== -1) {
        offsets.push(idx);
        idx = hay.indexOf(needle, idx + needle.length);
      }
      for (let i = offsets.length - 1; i >= 0; i--) {
        const start = offsets[i];
        const selection = SelectionState.createEmpty(block.getKey()).merge({
          anchorOffset: start,
          focusOffset: start + findText.length,
        });
        content = Modifier.replaceText(content, selection, replaceText);
        changed = true;
      }
    }

    if (changed) {
      const nextState = EditorState.push(
        editorState,
        content,
        'insert-characters'
      );
      handleEditorStateChange(nextState);
    }
  };

  const quickActions = [
    {
      label: 'Insert Image / Crop',
      action: () => !effectiveReadOnly && setCropModalOpen(true),
    },
    {
      label: 'Insert Table',
      action: () => !effectiveReadOnly && setTableModalOpen(true),
    },
    {
      label: 'Insert Checklist',
      action: handleInsertChecklist,
    },
    {
      label: 'Find & Replace',
      action: () => setShowFind && setShowFind(true),
    },
    {
      label: 'Focus Mode',
      action: () => setFocusMode && setFocusMode(true),
    },
    {
      label: 'Print Document',
      action: () => window.print(),
    },
  ].filter((q) => q.label.toLowerCase().includes(menuSearch.toLowerCase()));

  const plainText = editorState.getCurrentContent().getPlainText('').trim();
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;
  const charCount = editorState.getCurrentContent().getPlainText('').length;
  const readMinutes =
    wordCount === 0 ? 0 : Math.max(1, Math.ceil(wordCount / 200));

  const headings = blocks
    .filter(
      (b) => b.getType().startsWith('header') || b.getText().trim().endsWith(':')
    )
    .map((b) => ({ key: b.getKey(), text: b.getText().trim() }))
    .filter((h) => h.text.length > 0);

  const pageSetup = singleDoc?.pageSetup || { bg: '#ffffff', margin: 'normal' };
  const marginClass = MARGIN_CLASSES[pageSetup.margin] || 'px-10 pb-10';
  const effectiveBg =
    darkMode && (!pageSetup.bg || pageSetup.bg === '#ffffff')
      ? '#0f172a'
      : pageSetup.bg || '#ffffff';
  const isDarkPage = effectiveBg === '#0f172a' || effectiveBg === '#1e293b';

  return (
    <div className='bg-[#F8F9FA] dark:bg-gray-950 min-h-screen pb-16 relative transition-colors'>
      {/* Compact quick-controls strip (Menus search, Insert shortcuts, Zoom, Mode) */}
      <div className='flex flex-wrap items-center justify-between gap-2 px-4 pt-1.5 pb-1 relative z-30 print:hidden'>
        <div className='flex items-center gap-2 flex-wrap'>
          {!focusMode && (
            <button
              onClick={() => setMobileTabsOpen((o) => !o)}
              className={`lg:hidden flex items-center space-x-1 text-xs font-medium px-2.5 py-1 rounded-full transition ${
                mobileTabsOpen
                  ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-200'
                  : 'bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200'
              }`}
              title='Toggle tabs & outline'
            >
              <MdViewSidebar className='h-3.5 w-3.5' />
              <span>Tabs</span>
            </button>
          )}

          <div className='relative' ref={menuSearchRef}>
            <div className='flex items-center bg-[#EDF2FA] dark:bg-gray-800 rounded-full px-3 py-1 text-xs border border-transparent focus-within:border-indigo-400'>
              <MdSearch className='h-3.5 w-3.5 text-gray-500 mr-1.5' />
              <input
                type='text'
                placeholder='Menus'
                value={menuSearch}
                onFocus={() => setMenuSearchFocused(true)}
                onChange={(e) => {
                  setMenuSearch(e.target.value);
                  setMenuSearchFocused(true);
                }}
                className='w-24 sm:w-32 bg-transparent text-gray-700 dark:text-gray-200 placeholder:text-gray-500 focus:outline-none'
              />
            </div>
            {menuSearchFocused && (
              <div className='absolute left-0 mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg py-1 z-50 text-xs'>
                {quickActions.length > 0 ? (
                  quickActions.map((qa) => (
                    <button
                      key={qa.label}
                      onClick={() => {
                        setMenuSearchFocused(false);
                        setMenuSearch('');
                        qa.action();
                      }}
                      className='w-full text-left px-3 py-1.5 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700'
                    >
                      {qa.label}
                    </button>
                  ))
                ) : (
                  <p className='px-3 py-1.5 text-gray-400'>No matching action</p>
                )}
              </div>
            )}
          </div>

          <select
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className='text-xs font-medium px-2.5 py-1 rounded-full bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none cursor-pointer'
            title='Page zoom'
          >
            {ZOOM_OPTIONS.map((z) => (
              <option key={z.value} value={z.value}>
                {z.label}
              </option>
            ))}
          </select>

          {!effectiveReadOnly && (
            <>
              <button
                onClick={() => setCropModalOpen(true)}
                className='flex items-center space-x-1 text-xs font-medium px-2.5 py-1 rounded-full bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700 transition'
                title='Insert, crop & resize image'
              >
                <MdCrop className='h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400' />
                <span className='hidden sm:inline'>Image / Crop</span>
              </button>
              <button
                onClick={handleInsertChecklist}
                className='flex items-center space-x-1 text-xs font-medium px-2.5 py-1 rounded-full bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700 transition'
                title='Insert checklist item'
              >
                <MdCheckBox className='h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400' />
                <span className='hidden md:inline'>Checklist</span>
              </button>
              <div className='relative' ref={tablePopoverRef}>
                <button
                  onClick={() => setTableModalOpen((t) => !t)}
                  className='flex items-center space-x-1 text-xs font-medium px-2.5 py-1 rounded-full bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700 transition'
                  title='Insert table'
                >
                  <MdGridOn className='h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400' />
                  <span className='hidden md:inline'>Table</span>
                </button>
                {tableModalOpen && (
                  <div className='absolute left-0 mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg p-3 z-50 text-xs space-y-2'>
                    <p className='font-semibold text-gray-700 dark:text-gray-200'>
                      Insert Table
                    </p>
                    <div className='flex items-center justify-between gap-2'>
                      <label className='text-gray-500'>Rows</label>
                      <input
                        type='number'
                        min='1'
                        max='10'
                        value={tableRows}
                        onChange={(e) => setTableRows(e.target.value)}
                        className='w-16 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100'
                      />
                    </div>
                    <div className='flex items-center justify-between gap-2'>
                      <label className='text-gray-500'>Cols</label>
                      <input
                        type='number'
                        min='1'
                        max='8'
                        value={tableCols}
                        onChange={(e) => setTableCols(e.target.value)}
                        className='w-16 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100'
                      />
                    </div>
                    <button
                      onClick={handleInsertTable}
                      className='w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium'
                    >
                      Insert
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className='flex items-center gap-2'>
          {focusMode && (
            <button
              onClick={() => setFocusMode(false)}
              className='flex items-center space-x-1 text-xs font-medium px-3 py-1 rounded-full border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 shadow-sm'
            >
              <MdFullscreenExit className='h-4 w-4' />
              <span>Exit Focus</span>
            </button>
          )}

          {!effectiveReadOnly && (
            <button
              onClick={handleToggleDictation}
              className={`flex items-center space-x-1 text-xs font-medium px-2.5 py-1 rounded-full transition ${
                isListening
                  ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-200 animate-pulse border border-red-300'
                  : 'bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700'
              }`}
              title='Voice-to-text dictation'
            >
              {isListening ? (
                <MdMicOff className='h-3.5 w-3.5 text-red-600' />
              ) : (
                <MdMic className='h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400' />
              )}
              <span className='hidden sm:inline'>
                {isListening ? 'Listening...' : 'Dictate'}
              </span>
            </button>
          )}

          <button
            onClick={() => setShowFind && setShowFind((f) => !f)}
            className={`flex items-center space-x-1 text-xs font-medium px-2.5 py-1 rounded-full transition ${
              showFind
                ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-200'
                : 'bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700'
            }`}
            title='Find and replace text'
          >
            <MdFindReplace className='h-3.5 w-3.5' />
            <span className='hidden sm:inline'>Find</span>
          </button>

          {isForcedViewOnly ? (
            <span className='text-xs font-medium px-3 py-1 rounded-full border border-amber-300 bg-amber-50 text-amber-800'>
              Viewing (shared)
            </span>
          ) : (
            <button
              onClick={() => setReadOnly((r) => !r)}
              className='flex items-center space-x-1 text-xs font-medium px-3 py-1 rounded-full bg-[#EDF2FA] dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700 transition'
            >
              <MdEdit className='h-3.5 w-3.5' />
              <span>{readOnly ? 'Viewing' : 'Editing'}</span>
            </button>
          )}
        </div>
      </div>

      {showFind && (
        <div className='max-w-2xl mx-auto my-2 px-4 print:hidden'>
          <div className='bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-md p-2.5 flex flex-wrap items-center gap-2 text-xs'>
            <div className='flex items-center flex-1 min-w-[140px] bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5'>
              <MdSearch className='h-4 w-4 text-gray-400 mr-1.5 shrink-0' />
              <input
                type='text'
                placeholder='Find...'
                value={findText}
                onChange={(e) => setFindText(e.target.value)}
                className='w-full bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none'
              />
              {findText && (
                <span className='text-[10px] text-gray-500 ml-1 shrink-0'>
                  {matchCount}
                </span>
              )}
            </div>
            <input
              type='text'
              placeholder='Replace with...'
              disabled={effectiveReadOnly}
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              className='flex-1 min-w-[140px] bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-gray-800 dark:text-gray-100 focus:outline-none disabled:opacity-50'
            />
            <button
              onClick={handleReplaceNext}
              disabled={effectiveReadOnly || !findText || matchCount === 0}
              className='px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-medium transition'
            >
              Replace
            </button>
            <button
              onClick={handleReplaceAll}
              disabled={effectiveReadOnly || !findText || matchCount === 0}
              className='px-2.5 py-1.5 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 text-gray-800 dark:text-gray-100 font-medium transition'
            >
              Replace all
            </button>
            <button
              onClick={() => setShowFind && setShowFind(false)}
              className='p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500'
              title='Close'
            >
              <MdClose className='h-4 w-4' />
            </button>
          </div>
        </div>
      )}

      <div className='flex relative'>
        {!focusMode && (
          <aside
            className={`${
              mobileTabsOpen
                ? 'block fixed inset-y-0 left-0 z-50 w-64 bg-white/95 dark:bg-gray-900/95 backdrop-blur p-4 shadow-2xl border-r border-gray-200 dark:border-gray-800 overflow-y-auto lg:static lg:bg-transparent lg:dark:bg-transparent lg:shadow-none lg:border-0 lg:p-0 lg:pl-4 lg:pt-14 lg:w-56'
                : 'hidden lg:block w-56 pl-4 pt-14'
            } shrink-0 print:hidden`}
          >
            {mobileTabsOpen && (
              <div className='flex items-center justify-between mb-3 lg:hidden'>
                <span className='text-xs font-semibold text-gray-700 dark:text-gray-200'>
                  Workspace Tabs
                </span>
                <button
                  onClick={() => setMobileTabsOpen(false)}
                  className='p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500'
                >
                  <MdClose className='h-4 w-4' />
                </button>
              </div>
            )}
            <div className='bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 shadow-sm'>
              <div className='flex items-center justify-between mb-2'>
                <p className='text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider'>
                  Document tabs
                </p>
                {!effectiveReadOnly && (
                  <button
                    onClick={handleAddTab}
                    className='p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-indigo-600'
                    title='Add new tab'
                  >
                    <MdAdd className='h-4 w-4' />
                  </button>
                )}
              </div>

              <div className='space-y-1 mb-4'>
                {docTabs.map((tab) => {
                  const isActive = tab.id === currentTab.id;
                  return (
                    <div
                      key={tab.id}
                      onClick={() => setActiveTabId(tab.id)}
                      className={`group flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg text-sm cursor-pointer transition ${
                        isActive
                          ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-medium'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {renamingTabId === tab.id ? (
                        <input
                          type='text'
                          autoFocus
                          value={tabTitleInput}
                          onChange={(e) => setTabTitleInput(e.target.value)}
                          onBlur={() => handleSaveTabRename(tab.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveTabRename(tab.id);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className='w-full text-xs bg-white dark:bg-gray-800 border border-indigo-400 rounded px-1.5 py-0.5 text-gray-800 dark:text-gray-100 focus:outline-none'
                        />
                      ) : (
                        <span className='truncate text-xs'>{tab.title}</span>
                      )}

                      {!effectiveReadOnly && renamingTabId !== tab.id && (
                        <div className='hidden group-hover:flex items-center gap-0.5 shrink-0'>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenamingTabId(tab.id);
                              setTabTitleInput(tab.title);
                            }}
                            className='p-0.5 text-gray-400 hover:text-indigo-600'
                            title='Rename tab'
                          >
                            <MdEdit className='h-3.5 w-3.5' />
                          </button>
                          {docTabs.length > 1 && (
                            <button
                              onClick={(e) => handleDeleteTab(e, tab.id)}
                              className='p-0.5 text-gray-400 hover:text-red-500'
                              title='Delete tab'
                            >
                              <MdDeleteOutline className='h-3.5 w-3.5' />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className='text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1'>
                Outline
              </p>
              {headings.length > 0 ? (
                <ul className='space-y-1 text-xs text-gray-600 dark:text-gray-300'>
                  {headings.map((h) => (
                    <li
                      key={h.key}
                      className='truncate hover:text-indigo-600 dark:hover:text-indigo-400'
                    >
                      {h.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='text-xs text-gray-400 dark:text-gray-500'>
                  Headings you add to the document will appear here.
                </p>
              )}
            </div>
          </aside>
        )}

        <div className='flex-1 min-w-0 relative'>
          {speechNotice && (
            <div className='max-w-md mx-auto my-2 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-xs text-center'>
              {speechNotice}
            </div>
          )}

          {slashOpen && !effectiveReadOnly && (
            <div
              ref={slashMenuRef}
              className='max-w-xs mx-auto my-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl p-2 z-50 text-xs print:hidden'
            >
              <p className='px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400'>
                Slash Commands (/)
              </p>
              <div className='grid grid-cols-2 gap-1 mt-1'>
                <button
                  type='button'
                  onClick={() => runSlashCommand('header-one')}
                  className='flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-left'
                >
                  <MdTitle className='h-4 w-4 text-indigo-500' />
                  <span>Heading 1</span>
                </button>
                <button
                  type='button'
                  onClick={() => runSlashCommand('header-two')}
                  className='flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-left'
                >
                  <MdTitle className='h-3.5 w-3.5 text-cyan-500' />
                  <span>Heading 2</span>
                </button>
                <button
                  type='button'
                  onClick={() => runSlashCommand('checklist')}
                  className='flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-left'
                >
                  <MdCheckBox className='h-4 w-4 text-emerald-500' />
                  <span>Checklist</span>
                </button>
                <button
                  type='button'
                  onClick={() => runSlashCommand('table')}
                  className='flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-left'
                >
                  <MdGridOn className='h-4 w-4 text-indigo-500' />
                  <span>Table</span>
                </button>
                <button
                  type='button'
                  onClick={() => runSlashCommand('image')}
                  className='flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-left'
                >
                  <MdCrop className='h-4 w-4 text-amber-500' />
                  <span>Image / Crop</span>
                </button>
                <button
                  type='button'
                  onClick={() => runSlashCommand('blockquote')}
                  className='flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-left'
                >
                  <MdFormatQuote className='h-4 w-4 text-purple-500' />
                  <span>Quote</span>
                </button>
                <button
                  type='button'
                  onClick={() => runSlashCommand('code-block')}
                  className='flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-left col-span-2'
                >
                  <MdCode className='h-4 w-4 text-slate-500' />
                  <span>Code Block</span>
                </button>
              </div>
            </div>
          )}

          {!focusMode && getCoverClass(singleDoc?.cover) && (
            <div
              className={`h-20 rounded-xl w-11/12 lg:w-4/5 mx-auto mt-2 shadow-sm flex items-end p-4 text-white font-bold text-lg ${getCoverClass(
                singleDoc.cover
              )}`}
            >
              <span>
                {singleDoc?.icon ? `${singleDoc.icon} ` : ''}
                {singleDoc?.title}
              </span>
            </div>
          )}

          <div
            style={
              zoom !== 1
                ? { transform: `scale(${zoom})`, transformOrigin: 'top center' }
                : undefined
            }
          >
            <Editor
              editorState={editorState}
              readOnly={effectiveReadOnly}
              onEditorStateChange={handleEditorStateChange}
              customBlockRenderFunc={customBlockRenderFunc}
              wrapperClassName='docflow-editor'
              toolbar={{
                image: {
                  uploadEnabled: true,
                  uploadCallback: handleToolbarImageUpload,
                  previewImage: true,
                  alt: { present: true, mandatory: false },
                },
              }}
              toolbarClassName='sticky top-0 z-20 !justify-center print:!hidden'
              editorStyle={{
                backgroundColor: effectiveBg,
                color: isDarkPage ? '#f1f5f9' : '#111827',
              }}
              editorClassName={`mt-2 shadow-lg w-11/12 lg:w-4/5 mx-auto ${marginClass} border border-gray-200 dark:border-gray-800 mb-10 min-h-screen`}
            />
          </div>
        </div>

        {!focusMode && (
          <CommentsSidebar
            isOpen={showComments}
            onClose={() => setShowComments && setShowComments(false)}
          />
        )}
      </div>

      <div className='fixed bottom-4 left-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm rounded-md px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 z-40 print:hidden'>
        {wordCount} {wordCount === 1 ? 'word' : 'words'} &middot; {charCount}{' '}
        {charCount === 1 ? 'character' : 'characters'} &middot; ~{readMinutes}{' '}
        min read
      </div>

      <div className='fixed bottom-4 right-4 bg-white/90 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 shadow-sm rounded-md px-2.5 py-1 text-[11px] text-gray-400 dark:text-gray-500 z-40 print:hidden select-none'>
        Created by <span className='font-medium text-gray-500 dark:text-gray-400'>Akash Kumar Singh Tech</span>
      </div>

      <ImageCropModal
        isOpen={cropModalOpen}
        onClose={() => setCropModalOpen(false)}
        onInsert={handleInsertCroppedImage}
      />
    </div>
  );
};

export default TextEditor;
