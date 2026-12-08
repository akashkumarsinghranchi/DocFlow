import React, { useContext, useEffect, useState } from 'react';
import Header from '../components/utils/Header';
import Login from '../components/utils/Login';
import NewDoc from '../components/docs/NewDoc';
import RecentDocs from '../components/docs/RecentDocs';
import { AuthContext } from '../context/auth/AuthState';
import { DocsContext } from '../context/docs/DocsState';

const Home = () => {
  const { user } = useContext(AuthContext);
  const { docs } = useContext(DocsContext);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  const [results, setResults] = useState([]);

  useEffect(() => {
    const resArr = docs?.filter((doc) => {
      const matchesSearch = doc.title
        .toUpperCase()
        .includes(searchTerm.toUpperCase());
      const matchesFilter =
        filterMode === 'starred' ? Boolean(doc.isStarred) : true;
      return matchesSearch && matchesFilter;
    });
    setResults(resArr);
  }, [searchTerm, docs, filterMode]);

  const totalCount = docs?.length || 0;
  const starredCount = docs?.filter((d) => d.isStarred).length || 0;

  return (
    <>
      {user ? (
        <div className='min-h-screen bg-white dark:bg-gray-950 transition-colors'>
          <Header
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            setResults={setResults}
          />
          <NewDoc />
          <RecentDocs
            docs={results}
            filterMode={filterMode}
            setFilterMode={setFilterMode}
            totalCount={totalCount}
            starredCount={starredCount}
          />
          <footer className='py-6 text-center text-xs text-gray-400 dark:text-gray-500'>
            Created by{' '}
            <span className='font-medium text-gray-500 dark:text-gray-400'>
              Akash Kumar Singh Tech
            </span>
          </footer>
        </div>
      ) : (
        <Login />
      )}
    </>
  );
};

export default Home;
