import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { cx, formatBytes } from '../lib/utils';
import { validateFile } from '../lib/validation';

// Picks a file and pre-checks type/size in the browser. The server re-checks everything.
// `progress` (0–100) is shown while the parent uploads the file.
export default function DocumentUpload({ value, onChange, disabled, progress = null, label = 'Choose document' }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  function pick(file) {
    if (!file) return;
    const problem = validateFile(file);
    setError(problem ?? '');
    onChange(problem ? null : file);
  }

  if (value) {
    return (
      <div className="rounded-xl border border-purple-300/70 bg-purple-50/70 p-3 dark:border-purple-500/30 dark:bg-purple-500/10">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 shrink-0 text-purple-700 dark:text-purple-300" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{value.name}</p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {formatBytes(value.size)}
              {progress !== null && ` · uploading ${progress}%`}
            </p>
          </div>
          {!disabled && progress === null && (
            <button
              onClick={() => onChange(null)}
              aria-label="Remove file"
              className="rounded-lg p-1 text-stone-500 hover:bg-stone-900/5 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {progress !== null && (
          <span className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <span className="block h-full rounded-full bg-purple-600 transition-all" style={{ width: `${progress}%` }} />
          </span>
        )}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) pick(e.dataTransfer.files?.[0]);
        }}
        className={cx(
          'flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-6 text-center transition disabled:cursor-not-allowed disabled:opacity-60',
          dragging
            ? 'border-purple-500 bg-purple-50/70 dark:bg-purple-500/10'
            : error
              ? 'border-red-300 dark:border-red-500/50'
              : 'border-stone-300 hover:border-purple-500 hover:bg-white/50 dark:border-stone-700 dark:hover:bg-white/5',
        )}
      >
        <Upload className="h-6 w-6 text-stone-500" aria-hidden="true" />
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-stone-500 dark:text-stone-400">Drag & drop or click · PDF, JPG, PNG · under 5 MB</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {error && (
        <p className="mt-1.5 text-xs text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
