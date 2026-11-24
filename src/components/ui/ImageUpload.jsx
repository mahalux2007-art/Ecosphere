import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';

// `value` is a File object (or null). This component previews it locally
// via an object URL and hands the raw File back through onChange — the
// parent is responsible for uploading it (see services/apiClient.js
// uploadImage) and swapping in the resulting hosted URL before saving.
export default function ImageUpload({ label = 'Photo (optional)', value, onChange, hint }) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!value) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(value);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onChange(file);
  };

  return (
    <div>
      <span className="label">{label}</span>
      {previewUrl ? (
        <div className="relative inline-block">
          <img src={previewUrl} alt="Upload preview" className="h-32 w-32 rounded-xl object-cover border border-forest-100" />
          <button
            type="button"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            aria-label="Remove photo"
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-muted shadow-card border border-forest-100 hover:text-red-600"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-32 w-32 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-forest-200 text-muted hover:border-forest-400 hover:text-forest-600 hover:bg-forest-50 transition-colors"
        >
          <ImagePlus size={22} />
          <span className="text-xs font-medium">Add photo</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
