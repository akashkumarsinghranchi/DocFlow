import React, { useContext } from 'react';
import {
  MdAutoAwesome,
  MdBolt,
  MdDarkMode,
  MdGroup,
  MdLightMode,
  MdTab,
} from 'react-icons/md';
import { AuthContext } from '../../context/auth/AuthState';
import { ThemeContext } from '../../context/theme/ThemeState';
import BrandLogo from './BrandLogo';

const HIGHLIGHTS = [
  { icon: MdBolt, label: 'Real-time cloud sync' },
  { icon: MdTab, label: 'Multi-tab documents' },
  { icon: MdGroup, label: 'Role-based link sharing' },
  { icon: MdAutoAwesome, label: 'Image crop, tables & history' },
];

const FAQS = [
  {
    q: 'What is DocFlow?',
    a: 'DocFlow is an open-source, real-time collaborative document editor built with React, Tailwind CSS, Draft.js, and Firebase Cloud Firestore by Akash Kumar Singh in Ranchi, India.',
  },
  {
    q: 'Can I use DocFlow offline without a Google account?',
    a: 'Yes. Click Continue as Guest to create, edit, organize multi-tab docs, save version snapshots, and export locally via automatic browser localStorage fallback.',
  },
  {
    q: 'How do slash commands, voice dictation, and exports work?',
    a: 'Type / anywhere in the editor to insert headings, checklists, HTML tables, quotes, code blocks, or cropped images. Use Dictate for Web Speech API voice typing and export to .txt, .md, .html, or Print.',
  },
  {
    q: 'How is document access shared safely?',
    a: 'Owners can keep documents Restricted (invited emails only) or open link sharing to Anyone: Can view or Anyone: Can edit, enforced in real time.',
  },
];

const Login = () => {
  const { login, loginAsGuest, authError } = useContext(AuthContext);
  const { darkMode, toggleDarkMode } = useContext(ThemeContext);

  return (
    <main className='min-h-screen flex flex-col items-center justify-start bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950/40 px-4 py-10 sm:py-14 relative transition-colors'>
      <button
        onClick={toggleDarkMode}
        className='fixed top-4 right-4 z-20 p-2.5 rounded-full bg-white/85 dark:bg-gray-800/85 backdrop-blur border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 shadow-sm hover:scale-105 transition'
        title={darkMode ? 'Light mode' : 'Dark mode'}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {darkMode ? (
          <MdLightMode className='h-5 w-5 text-amber-400' />
        ) : (
          <MdDarkMode className='h-5 w-5' />
        )}
      </button>

      <div className='w-full max-w-lg my-auto bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-2xl rounded-3xl p-8 sm:p-10 text-center space-y-6'>
        <div className='flex justify-center'>
          <BrandLogo size='lg' />
        </div>

        <div className='space-y-2'>
          <h1 className='text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight'>
            Write, organize &amp; collaborate faster.
          </h1>
          <p className='text-gray-500 dark:text-gray-400 text-sm'>
            Your modern multi-tab workspace for notes, briefs, tables, voice dictation, and live team docs.
          </p>
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left'>
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className='flex items-center space-x-2 bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-800 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200'
              >
                <Icon className='h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0' />
                <span className='truncate'>{item.label}</span>
              </div>
            );
          })}
        </div>

        {authError && (
          <div className='bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-xs rounded-xl p-3'>
            {authError}
          </div>
        )}

        <div className='space-y-2.5 pt-1'>
          <button
            className='w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-xl shadow-md shadow-indigo-500/20 transition transform hover:-translate-y-0.5'
            onClick={login}
          >
            Continue with Google
          </button>
          <button
            className='w-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium py-2.5 px-6 rounded-xl transition text-sm'
            onClick={loginAsGuest}
          >
            Continue as Guest
          </button>
        </div>

        <p className='text-[11px] text-gray-400 dark:text-gray-500 pt-2'>
          Created by{' '}
          <a
            href='https://dilwado.com'
            target='_blank'
            rel='noopener noreferrer'
            className='font-medium text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 underline-offset-2 hover:underline'
          >
            Akash Kumar Singh
          </a>{' '}
          (Ranchi, India)
        </p>
      </div>

      <section
        aria-label='About DocFlow and Frequently Asked Questions'
        className='w-full max-w-2xl mt-10 bg-white/80 dark:bg-gray-900/75 backdrop-blur border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 text-left space-y-5 shadow-sm'
      >
        <div className='space-y-1.5'>
          <h2 className='text-base font-semibold text-gray-900 dark:text-gray-100'>
            About DocFlow Collaborative Workspace
          </h2>
          <p className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed'>
            Engineered by{' '}
            <strong className='font-medium text-gray-800 dark:text-gray-200'>
              Akash Kumar Singh
            </strong>{' '}
            (Sarala Birla University, Ranchi; Founder @{' '}
            <a
              href='https://dilwado.com'
              target='_blank'
              rel='noopener noreferrer'
              className='text-indigo-600 dark:text-indigo-400 hover:underline'
            >
              Dilwado.com
            </a>
            ), DocFlow pairs Draft.js rich text editing, multi-tab workspace organization, HTML5 canvas image cropping, Web Speech API dictation, and Firebase Firestore cloud sync with instant offline Guest access.
          </p>
        </div>

        <div className='space-y-2'>
          <h3 className='text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400'>
            Quick Answers
          </h3>
          <div className='divide-y divide-gray-100 dark:divide-gray-800 border border-gray-100 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-900'>
            {FAQS.map((item) => (
              <details key={item.q} className='group px-4 py-3'>
                <summary className='cursor-pointer list-none flex items-center justify-between text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200'>
                  <span>{item.q}</span>
                  <span className='text-gray-400 group-open:rotate-45 transition-transform text-base leading-none ml-2'>
                    +
                  </span>
                </summary>
                <p className='mt-2 text-xs text-gray-600 dark:text-gray-400 leading-relaxed'>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>

        <div className='flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-gray-400 dark:text-gray-500'>
          <span>Open Source · React · Tailwind CSS · Draft.js · Firebase</span>
          <a
            href='https://github.com/akashkumarsinghranchi/DocFlow'
            target='_blank'
            rel='noopener noreferrer'
            className='text-indigo-600 dark:text-indigo-400 hover:underline font-medium'
          >
            View Source on GitHub →
          </a>
        </div>
      </section>
    </main>
  );
};

export default Login;
