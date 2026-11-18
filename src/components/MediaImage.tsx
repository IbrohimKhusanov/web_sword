import { useState } from 'react';
import { Scissors } from 'lucide-react';

interface MediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaImage({ src, alt, className = '', fallbackLabel }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#ECECE8] to-[#DFDFDA] text-[#5B6068] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Scissors className="w-8 h-8 stroke-[1.5] mb-2 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide px-3 text-center line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
