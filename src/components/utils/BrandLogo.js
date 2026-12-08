const BrandLogo = ({ showText = true, size = 'md' }) => {
  const iconSize = size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textSize = size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <div className='flex items-center space-x-2 select-none'>
      <svg
        className={iconSize}
        viewBox='0 0 40 40'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
      >
        <defs>
          <linearGradient id='docflowGrad' x1='0' y1='0' x2='40' y2='40' gradientUnits='userSpaceOnUse'>
            <stop stopColor='#4F46E5' />
            <stop offset='1' stopColor='#06B6D4' />
          </linearGradient>
        </defs>
        <rect width='40' height='40' rx='10' fill='url(#docflowGrad)' />
        <path
          d='M12 13H28M12 20H24M12 27H20'
          stroke='white'
          strokeWidth='2.8'
          strokeLinecap='round'
        />
      </svg>
      {showText && (
        <span className={`${textSize} font-bold tracking-tight text-gray-800 dark:text-gray-100`}>
          Doc<span className='text-indigo-600 dark:text-indigo-400'>Flow</span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
