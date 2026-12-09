import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ImageCarousel from './ImageCarousel';
import type { HospitalityView } from '../../lib/hospitality';
import { hospitalityCategoryLabel, placeName } from '../../lib/propertyLabels';

/** A Hospitality Collection card. `preview` keeps links inert for the admin preview. */
const HospitalityCard: React.FC<{ listing: HospitalityView; preview?: boolean }> = ({ listing, preview }) => {
  const { t } = useTranslation();
  const detailsPath = `/hospitality/${listing.slug}`;
  return (
    <article className="lux-card group flex h-full flex-col overflow-hidden rounded-sm border border-beige-200 bg-white shadow-card">
      {/* District, shown prominently above everything else */}
      <div className="flex items-center justify-between gap-3 bg-navy-900 px-5 py-3">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-gold-400">
          <MapPin size={15} aria-hidden="true" /> {placeName(t, listing.district) || t('hospitality.districtUnknown')}
        </p>
        <span className="rounded-sm border border-white/20 px-2.5 py-0.5 text-xs font-medium text-white/85">{hospitalityCategoryLabel(t, listing.category)}</span>
      </div>

      <div className="relative">
        <ImageCarousel
          images={listing.carousel}
          alt={listing.name}
          className="h-60"
          href={!preview && listing.bookingUrl ? listing.bookingUrl : undefined}
          linkLabel={t('hospitality.bookOnBooking', { name: listing.name })}
        />
        <span aria-hidden="true" className="lux-rule absolute inset-x-0 bottom-0 h-0.5 bg-gold-gradient" />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-xl font-semibold text-navy-900">{listing.name}</h3>
        <p className="mt-0.5 text-xs font-medium uppercase tracking-widest text-gold-600">{hospitalityCategoryLabel(t, listing.category)}</p>
        {listing.shortDescription && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-navy-600">{listing.shortDescription}</p>}

        <div className="mt-auto flex gap-2 pt-5">
          {preview
            ? <span className="btn-navy flex-1 justify-center py-2.5 text-sm">{t('hospitality.seeMore')} <ArrowRight size={14} /></span>
            : <Link to={detailsPath} className="btn-navy flex-1 justify-center py-2.5 text-sm" aria-label={`${t('hospitality.seeMore')}: ${listing.name}`}>{t('hospitality.seeMore')} <ArrowRight size={14} className="rtl:rotate-180" /></Link>}
          {listing.bookingUrl && (preview
            ? <span className="btn-primary flex-1 justify-center py-2.5 text-sm">{t('hospitality.bookNow')} <ExternalLink size={14} /></span>
            : <a href={listing.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 justify-center py-2.5 text-sm"
                aria-label={t('hospitality.bookOnBooking', { name: listing.name })}>{t('hospitality.bookNow')} <ExternalLink size={14} /></a>)}
        </div>
      </div>
    </article>
  );
};

export default HospitalityCard;
