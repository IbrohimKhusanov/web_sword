import { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';

interface MediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
}

export function MediaImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#E9EDF1] text-[#4A5663] border border-[#D7DCE2] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Scissors className="w-7 h-7 stroke-[1.5] mb-2 text-[#2B5C8A] opacity-80" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide px-4 text-center line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

