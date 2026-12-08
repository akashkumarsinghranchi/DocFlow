import { useNavigate } from 'react-router-dom';
import { addDoc, serverTimestamp } from 'firebase/firestore';
import { colRef, isFirebaseConfigured, localStore } from '../../firebase';
import { useContext } from 'react';
import { AuthContext } from '../../context/auth/AuthState';
import { DocsContext } from '../../context/docs/DocsState';
import { ContentState, convertToRaw } from 'draft-js';
import { MdAdd, MdAssignment, MdEventNote, MdViewWeek } from 'react-icons/md';

const TEMPLATES = [
  {
    id: 'blank',
    name: 'Blank Document',
    desc: 'Start from a clean canvas',
    docTitle: 'Untitled Document',
    docIcon: '',
    icon: MdAdd,
    accent: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400',
    ring: 'group-hover:border-indigo-500',
    body: '',
  },
  {
    id: 'meeting',
    name: 'Meeting Notes',
    desc: 'Agenda, attendees & tasks',
    docTitle: 'Meeting Notes',
    docIcon: '📝',
    icon: MdEventNote,
    accent: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-400',
    ring: 'group-hover:border-cyan-500',
    body: 'Date:\nAttendees:\n\nAgenda:\n1. \n2. \n\nAction Items:\n- [ ] ',
  },
  {
    id: 'brief',
    name: 'Project Brief',
    desc: 'Overview, goals & timeline',
    docTitle: 'Project Brief',
    docIcon: '🚀',
    icon: MdAssignment,
    accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
    ring: 'group-hover:border-emerald-500',
    body: 'Overview:\n\nGoals:\n- \n\nTimeline & Milestones:\n- ',
  },
  {
    id: 'weekly',
    name: 'Weekly Digest',
    desc: 'Highlights, blockers & plan',
    docTitle: 'Weekly Digest',
    docIcon: '📊',
    icon: MdViewWeek,
    accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400',
    ring: 'group-hover:border-amber-500',
    body: 'Highlights:\n- \n\nBlockers:\n- \n\nNext Week:\n- ',
  },
];

const NewDoc = () => {
  const { user } = useContext(AuthContext);
  const { docs, dispatch } = useContext(DocsContext);

  const uid = user?.uid ? user?.uid : '';
  const navigate = useNavigate();
  const firstName = user?.name?.split(' ')[0] || 'Creator';
  const totalDocs = docs?.length || 0;
  const starredDocs = docs?.filter((d) => d.isStarred).length || 0;

  const handleNewDoc = async (template) => {
    const content = template.body
      ? convertToRaw(ContentState.createFromText(template.body))
      : null;

    const payload = {
      authID: uid,
      title: template.docTitle,
      icon: template.docIcon || '',
      cover: '',
      accessMode: 'edit',
      sharedWith: [],
      isStarred: false,
      comments: [],
      versions: [],
      tabs: [
        {
          id: 'tab-1',
          title: 'Tab 1',
          ...(content ? { content } : {}),
        },
      ],
      pageSetup: { bg: '#ffffff', margin: 'normal' },
      ...(content ? { content } : {}),
    };

    if (!isFirebaseConfigured) {
      const newLocalDoc = localStore.addDoc(payload);
      dispatch({ type: 'STORE_SINGLE_DOC', payload: newLocalDoc });
      navigate(`/document/${newLocalDoc.id}`);
      return;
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
      navigate(`/document/${docRef.id}`);
    } catch (error) {
      console.error('Error adding document: ', error);
    }
  };

  return (
    <section className='py-7 px-4 bg-gradient-to-b from-indigo-50/70 via-gray-50 to-white dark:from-gray-900 dark:via-gray-900 dark:to-gray-950 border-b border-gray-200 dark:border-gray-800'>
      <div className='max-w-5xl mx-auto space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div>
            <h1 className='text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight'>
              Welcome back, {firstName}
            </h1>
            <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
              {totalDocs} {totalDocs === 1 ? 'document' : 'documents'} in your workspace &middot; {starredDocs} starred
            </p>
          </div>
          <button
            onClick={() => handleNewDoc(TEMPLATES[0])}
            className='inline-flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-md shadow-indigo-500/20 transition transform hover:-translate-y-0.5 shrink-0'
          >
            <MdAdd className='h-5 w-5' />
            <span>New Blank Document</span>
          </button>
        </div>

        <div>
          <p className='text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3'>
            Quick Start Templates
          </p>
          <div className='grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4'>
            {TEMPLATES.map((tpl) => {
              const Icon = tpl.icon;
              return (
                <button
                  key={tpl.id}
                  onClick={() => handleNewDoc(tpl)}
                  className='group text-left focus:outline-none'
                >
                  <div
                    className={`rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm ${tpl.ring} group-hover:shadow-md transition-all transform group-hover:-translate-y-0.5 p-4 flex items-center space-x-3`}
                  >
                    <div className={`p-3 rounded-xl ${tpl.accent} shrink-0`}>
                      <Icon className='h-6 w-6' />
                    </div>
                    <div className='min-w-0'>
                      <p className='text-sm font-semibold text-gray-800 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate'>
                        {tpl.name}
                      </p>
                      <p className='text-xs text-gray-400 dark:text-gray-500 truncate'>
                        {tpl.desc}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default NewDoc;
