import React, { useContext } from 'react';
import { AuthContext } from '../../context/auth/AuthState';

const AccountModal = () => {
  const { user, logout } = useContext(AuthContext);

  return (
    <div className='p-5 text-center shadow-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 w-72 absolute right-5 top-16 rounded-2xl z-50'>
      <div className='flex justify-center'>
        <img
          src={user?.photo}
          alt='profile'
          className='my-2 h-16 w-16 rounded-full border-2 border-indigo-100 dark:border-indigo-900 object-cover'
        />
      </div>
      <p className='text-lg font-semibold text-gray-900 dark:text-gray-100'>
        {user?.name}
      </p>
      <p className='text-xs text-gray-500 dark:text-gray-400 mb-4 mt-1'>
        {user?.email}
      </p>
      <button
        className='w-full bg-indigo-600 hover:bg-indigo-700 py-2 px-5 text-white text-sm font-medium rounded-xl transition'
        onClick={logout}
      >
        Logout
      </button>
    </div>
  );
};

export default AccountModal;
