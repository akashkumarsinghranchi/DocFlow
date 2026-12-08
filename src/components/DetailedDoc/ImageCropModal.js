import React, { useEffect, useRef, useState } from 'react';
import { MdClose, MdCrop, MdImage, MdUploadFile } from 'react-icons/md';

const RATIOS = [
  { id: 'original', label: 'Original', value: null },
  { id: '16:9', label: '16:9', value: 16 / 9 },
  { id: '4:3', label: '4:3', value: 4 / 3 },
  { id: '1:1', label: '1:1', value: 1 },
];

const ImageCropModal = ({ isOpen, onClose, onInsert }) => {
  const [imageSrc, setImageSrc] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [aspect, setAspect] = useState('original');
  const [cropFocus, setCropFocus] = useState('center');
  const [widthPx, setWidthPx] = useState(420);
  const [alignment, setAlignment] = useState('center');
  const [error, setError] = useState('');
  const canvasRef = useRef(null);
  const imgObjRef = useRef(null);

  useEffect(() => {
    if (!imageSrc || !canvasRef.current) return;
    setError('');

    const img = new Image();
    if (!imageSrc.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imgObjRef.current = img;
      drawCroppedPreview(img);
    };
    img.onerror = () => {
      imgObjRef.current = null;
      setError('Could not load preview (CORS or invalid URL). You can still insert the URL directly.');
    };
    img.src = imageSrc;
    // eslint-disable-next-line
  }, [imageSrc, aspect, cropFocus]);

  const drawCroppedPreview = (img) => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');

    const ratioObj = RATIOS.find((r) => r.id === aspect);
    const targetRatio = ratioObj?.value;

    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (targetRatio) {
      const currentRatio = img.width / img.height;
      if (currentRatio > targetRatio) {
        sw = Math.round(img.height * targetRatio);
        if (cropFocus === 'center') sx = Math.round((img.width - sw) / 2);
        else if (cropFocus === 'end') sx = img.width - sw;
      } else {
        sh = Math.round(img.width / targetRatio);
        if (cropFocus === 'center') sy = Math.round((img.height - sh) / 2);
        else if (cropFocus === 'end') sy = img.height - sh;
      }
    }

    const maxExportWidth = Math.min(800, sw);
    const scale = maxExportWidth / sw;
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result);
      setImageUrlInput('');
    };
    reader.readAsDataURL(file);
  };

  const handleApplyUrl = () => {
    if (!imageUrlInput.trim()) return;
    setImageSrc(imageUrlInput.trim());
  };

  const handleInsertClick = () => {
    if (!imageSrc) return;
    let finalSrc = imageSrc;

    if (canvasRef.current && imgObjRef.current) {
      try {
        finalSrc = canvasRef.current.toDataURL('image/jpeg', 0.85);
      } catch {
        // Fallback to raw URL if external image taints canvas
        finalSrc = imageSrc;
      }
    }

    onInsert({
      src: finalSrc,
      width: `${widthPx}px`,
      height: 'auto',
      alignment,
    });
    setImageSrc('');
    setImageUrlInput('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      onClick={onClose}
    >
      <div
        className='bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-gray-100 dark:border-gray-700'
        onClick={(e) => e.stopPropagation()}
      >
        <div className='flex items-center justify-between'>
          <div className='flex items-center space-x-2'>
            <MdCrop className='h-5 w-5 text-indigo-600 dark:text-indigo-400' />
            <h3 className='text-lg font-semibold text-gray-800 dark:text-gray-100'>
              Insert, Crop &amp; Resize Image
            </h3>
          </div>
          <button
            onClick={onClose}
            className='p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500'
          >
            <MdClose className='h-5 w-5' />
          </button>
        </div>

        <div className='flex flex-col sm:flex-row gap-2'>
          <label className='flex items-center justify-center space-x-1.5 px-4 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 text-xs font-medium cursor-pointer hover:bg-indigo-100 transition shrink-0'>
            <MdUploadFile className='h-4 w-4' />
            <span>Upload Image</span>
            <input
              type='file'
              accept='image/*'
              onChange={handleFileChange}
              className='hidden'
            />
          </label>
          <div className='flex flex-1 gap-1.5'>
            <input
              type='url'
              placeholder='Or paste image URL...'
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              className='flex-1 text-xs bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-800 dark:text-gray-100 focus:outline-none focus:border-indigo-500'
            />
            <button
              type='button'
              onClick={handleApplyUrl}
              className='px-3 py-2 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-lg hover:bg-gray-300'
            >
              Load
            </button>
          </div>
        </div>

        {imageSrc ? (
          <div className='space-y-3'>
            <div className='bg-gray-100 dark:bg-gray-900 rounded-xl p-3 flex items-center justify-center max-h-56 overflow-hidden border border-gray-200 dark:border-gray-700'>
              {error ? (
                <img
                  src={imageSrc}
                  alt='preview'
                  className='max-h-48 object-contain rounded'
                />
              ) : (
                <canvas
                  ref={canvasRef}
                  className='max-h-48 max-w-full object-contain rounded shadow-sm'
                />
              )}
            </div>
            {error && <p className='text-[11px] text-amber-600'>{error}</p>}

            <div className='grid grid-cols-2 gap-3 text-xs'>
              <div>
                <p className='font-medium text-gray-600 dark:text-gray-300 mb-1'>
                  Crop Aspect Ratio
                </p>
                <div className='flex flex-wrap gap-1'>
                  {RATIOS.map((r) => (
                    <button
                      key={r.id}
                      type='button'
                      onClick={() => setAspect(r.id)}
                      className={`px-2.5 py-1 rounded-md border ${
                        aspect === r.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className='font-medium text-gray-600 dark:text-gray-300 mb-1'>
                  Crop Anchor
                </p>
                <div className='flex gap-1'>
                  {[
                    { id: 'start', label: 'Top/Left' },
                    { id: 'center', label: 'Center' },
                    { id: 'end', label: 'Bot/Right' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type='button'
                      onClick={() => setCropFocus(f.id)}
                      className={`px-2 py-1 rounded-md border ${
                        cropFocus === f.id
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className='grid grid-cols-2 gap-3 text-xs items-center'>
              <div>
                <p className='font-medium text-gray-600 dark:text-gray-300 mb-1'>
                  Width: {widthPx}px
                </p>
                <input
                  type='range'
                  min='160'
                  max='700'
                  step='10'
                  value={widthPx}
                  onChange={(e) => setWidthPx(Number(e.target.value))}
                  className='w-full accent-indigo-600'
                />
              </div>
              <div>
                <p className='font-medium text-gray-600 dark:text-gray-300 mb-1'>
                  Alignment
                </p>
                <div className='flex gap-1'>
                  {['left', 'center', 'right'].map((al) => (
                    <button
                      key={al}
                      type='button'
                      onClick={() => setAlignment(al)}
                      className={`px-2.5 py-1 rounded-md border capitalize ${
                        alignment === al
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className='h-36 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-gray-400 text-xs space-y-1'>
            <MdImage className='h-8 w-8' />
            <span>Upload a file or paste a URL to crop and resize</span>
          </div>
        )}

        <div className='flex justify-end gap-2 pt-2'>
          <button
            type='button'
            onClick={onClose}
            className='px-4 py-2 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
          >
            Cancel
          </button>
          <button
            type='button'
            disabled={!imageSrc}
            onClick={handleInsertClick}
            className='px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white'
          >
            Insert into Document
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageCropModal;
