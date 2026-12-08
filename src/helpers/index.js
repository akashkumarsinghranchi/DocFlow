export const COVER_PRESETS = [
  { id: '', label: 'None', className: '' },
  {
    id: 'indigo',
    label: 'Indigo Flow',
    className: 'bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    className: 'bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400',
  },
  {
    id: 'emerald',
    label: 'Aurora',
    className: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    className: 'bg-gradient-to-r from-slate-800 via-indigo-900 to-slate-900',
  },
];

export const EMOJI_PRESETS = ['📝', '🚀', '💡', '📊', '📚', '✅', '🎯', '🔥'];

export const getCoverClass = (coverId) =>
  COVER_PRESETS.find((c) => c.id === coverId)?.className || '';

export const getRandomColors = () => {
  let arr = [
    'bg-red-500',
    'bg-blue-500',
    'bg-black-500',
    'bg-blue-500',
    'bg-yellow-500',
    'bg-green-500',
    'bg-gray-500',
  ];

  let random = Math.floor(Math.random() * arr.length);

  return arr[random];
};

export const getUserDocAccess = (docData, user) => {
  if (!docData) return 'edit';
  if (!docData.authID || docData.authID === user?.uid) return 'owner';

  const userEmail = user?.email?.toLowerCase();
  if (userEmail && Array.isArray(docData.sharedWith)) {
    const invite = docData.sharedWith.find(
      (item) => item.email?.toLowerCase() === userEmail
    );
    if (invite) return invite.role === 'view' ? 'view' : 'edit';
  }

  const mode = docData.accessMode || 'edit';
  if (mode === 'restricted') return 'denied';
  return mode === 'view' ? 'view' : 'edit';
};

export const compressImageToDataUrl = (file, maxWidth = 800) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
