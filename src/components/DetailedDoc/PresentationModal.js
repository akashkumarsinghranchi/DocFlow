import React, { useEffect, useState } from 'react';
import {
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdSlideshow,
} from 'react-icons/md';

const buildSlides = (singleDoc) => {
  if (!singleDoc) return [];
  const tabs =
    Array.isArray(singleDoc.tabs) && singleDoc.tabs.length > 0
      ? singleDoc.tabs
      : [{ id: 'tab-1', title: singleDoc.title || 'Slide 1', content: singleDoc.content }];

  // If multiple tabs exist, render each tab (or its heading sections) cleanly
  if (tabs.length > 1) {
    return tabs.map((tab) => {
      const blocks = tab.content?.blocks || [];
      return {
        title: tab.title || singleDoc.title || 'Untitled',
        lines: blocks.map((b) => ({ type: b.type, text: b.text || '' })).filter((l) => l.text.trim()),
      };
    });
  }

  // Single tab: split by headings (header-one / header-two) or fall back to 1 slide
  const blocks = tabs[0]?.content?.blocks || [];
  const slides = [];
  let current = null;

  for (const b of blocks) {
    const text = (b.text || '').trim();
    if (!text) continue;
    if (b.type === 'header-one' || b.type === 'header-two') {
      if (current) slides.push(current);
      current = { title: text, lines: [] };
    } else {
      if (!current) {
        current = { title: singleDoc.title || 'Untitled Document', lines: [] };
      }
      current.lines.push({ type: b.type, text });
    }
  }
  if (current) slides.push(current);

  if (slides.length === 0) {
    slides.push({
      title: singleDoc.title || 'Untitled Document',
      lines: [{ type: 'unstyled', text: 'Empty document — add headings or tabs to split into slides.' }],
    });
  }

  return slides;
};

const PresentationModal = ({ isOpen, onClose, singleDoc }) => {
  const [index, setIndex] = useState(0);
  const slides = buildSlides(singleDoc);

  useEffect(() => {
    if (!isOpen) return;
    setIndex(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, slides.length, onClose]);

  if (!isOpen) return null;

  const activeSlide = slides[index] || slides[0];

  return (
    <div className='fixed inset-0 z-[100] bg-gray-950 text-white flex flex-col'>
      <div className='flex items-center justify-between px-6 py-4 border-b border-gray-800'>
        <div className='flex items-center space-x-2 text-sm text-gray-300'>
          <MdSlideshow className='h-5 w-5 text-indigo-400' />
          <span className='font-medium'>
            {singleDoc?.icon ? `${singleDoc.icon} ` : ''}
            {singleDoc?.title || 'Presentation'}
          </span>
        </div>
        <div className='flex items-center space-x-4'>
          <span className='text-xs text-gray-400'>
            Slide {index + 1} of {slides.length}
          </span>
          <button
            onClick={onClose}
            className='flex items-center space-x-1 text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 py-1.5 rounded-lg transition'
          >
            <MdClose className='h-4 w-4' />
            <span>Exit (Esc)</span>
          </button>
        </div>
      </div>

      <div className='flex-1 flex items-center justify-center p-6 sm:p-12 overflow-y-auto'>
        <div className='max-w-4xl w-full bg-gradient-to-br from-gray-900 to-slate-900 border border-gray-800 rounded-3xl p-8 sm:p-14 shadow-2xl space-y-6'>
          <h1 className='text-2xl sm:text-4xl font-bold text-white tracking-tight'>
            {activeSlide?.title}
          </h1>
          <div className='space-y-3 text-base sm:text-xl text-gray-300 leading-relaxed'>
            {activeSlide?.lines?.map((line, i) => (
              <p
                key={i}
                className={
                  line.type === 'blockquote'
                    ? 'border-l-4 border-indigo-500 pl-4 italic text-indigo-200'
                    : line.type === 'unordered-list-item'
                    ? 'pl-4 before:content-["•_"] before:text-indigo-400'
                    : ''
                }
              >
                {line.text}
              </p>
            ))}
          </div>
        </div>
      </div>

      <div className='flex items-center justify-center gap-4 py-4 border-t border-gray-800'>
        <button
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className='flex items-center space-x-1 px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-sm transition'
        >
          <MdChevronLeft className='h-5 w-5' />
          <span>Previous</span>
        </button>
        <button
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          disabled={index >= slides.length - 1}
          className='flex items-center space-x-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-sm transition'
        >
          <span>Next</span>
          <MdChevronRight className='h-5 w-5' />
        </button>
      </div>
    </div>
  );
};

export default PresentationModal;
