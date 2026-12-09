import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ImageCarouselProps {
  images: string[];
  alt: string;
  className?: string;
  /** When set, the current photo is a link (e.g. to Booking.com) opened in a new tab. */
  href?: string;
  linkLabel?: string;
}

/** A swipeable photo carousel with arrows and dots. Arrows and dots stay above the link so they never trigger it. */
const ImageCarousel: React.FC<ImageCarouselProps> = ({ images, alt, className = 'h-60', href, linkLabel }) => {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const count = images.length;
  const go = (next: number) => setIndex((next + count) % count);

  if (!count) {
    return <div className={`flex items-center justify-center bg-beige-100 text-beige-400 ${className}`}><ImageOff size={32} aria-hidden="true" /></div>;
  }

  const photo = <img src={images[index]} alt={alt} loading="lazy" decoding="async" className="lux-zoom h-full w-full object-cover" />;

  return (
    <div
      className={`relative overflow-hidden bg-navy-900 ${className}`}
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (touchStart.current === null || count < 2) return;
        const distance = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(distance) > 40) go(index + (distance < 0 ? 1 : -1));
        touchStart.current = null;
      }}
    >
      {href
        ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={linkLabel} className="block h-full w-full">{photo}</a>
        : photo}
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label={t('property.previousPhoto')}
            className="absolute start-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-navy-900 shadow-md transition hover:bg-white rtl:rotate-180">
            <ChevronLeft size={18} />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label={t('property.nextPhoto')}
            className="absolute end-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-navy-900 shadow-md transition hover:bg-white rtl:rotate-180">
            <ChevronRight size={18} />
          </button>
          <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
            {images.map((image, dot) => (
              <button key={`${image}-${dot}`} type="button" onClick={() => setIndex(dot)} aria-label={t('property.photoNumber', { number: dot + 1 })} aria-pressed={dot === index}
                className={`h-2 rounded-full transition-all ${dot === index ? 'w-5 bg-gold-400' : 'w-2 bg-white/70 hover:bg-white'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ImageCarousel;
