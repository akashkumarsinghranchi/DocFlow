import React from 'react';
import { FaGithub, FaInstagram, FaLinkedin } from 'react-icons/fa';

const SOCIAL_LINKS = [
  {
    name: 'GitHub',
    href: 'https://github.com/akashkumarsinghranchi',
    icon: FaGithub,
    color: 'text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700',
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/akash-kumar-singh-tech-entrepreneur/',
    icon: FaLinkedin,
    color: 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30',
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/me.akashuu/',
    icon: FaInstagram,
    color: 'text-pink-600 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-pink-900/30',
  },
];

const AppsModal = () => {
  return (
    <div className='p-4 text-center shadow-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 w-72 absolute right-4 top-16 rounded-2xl z-50'>
      <h1 className='text-sm font-semibold text-gray-800 dark:text-gray-100 mb-3'>
        Connect with Creator
      </h1>
      <div className='flex items-center justify-center gap-3 my-1'>
        {SOCIAL_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.name}
              href={item.href}
              target='_blank'
              rel='noreferrer'
              title={item.name}
              className={`flex flex-col items-center gap-1 p-3 rounded-xl transition ${item.color}`}
            >
              <Icon className='h-6 w-6' />
              <span className='text-[11px] font-medium'>{item.name}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
};

export default AppsModal;
