import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ImageCarousel from './ImageCarousel';
import type { HospitalityView } from '../../lib/hospitality';
import { hospitalityCategoryLabel, placeName } from '../../lib/propertyLabels';

const HIGHLIGHTS = 6;

/**
 * A Hospitality Collection listing, laid out like the destination rows: photos on one side, details on the other,
 * alternating sides with `reverse`. `preview` keeps links inert for the admin preview.
 */
const HospitalityCard: React.FC<{ listing: HospitalityView; reverse?: boolean; preview?: boolean }> = ({ listing, reverse, preview }) => {
  const { t } = useTranslation();
  const detailsPath = `/hospitality/${listing.slug}`;
  const district = placeName(t, listing.district);
  const highlights = listing.amenities.slice(0, HIGHLIGHTS);
  return (
    <article className="overflow-hidden rounded-sm border border-beige-200 bg-white shadow-card">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* Photos (up to 5); the photo opens the Booking.com page */}
        <div className={`relative h-64 sm:h-72 lg:h-auto lg:min-h-[420px] ${reverse ? 'lg:order-2' : ''}`}>
          <div className="absolute inset-0">
          <ImageCarousel
            images={listing.carousel}
            alt={listing.name}
            className="h-full"
            href={!preview && listing.bookingUrl ? listing.bookingUrl : undefined}
            linkLabel={t('hospitality.bookOnBooking', { name: listing.name })}
          />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-900/50 to-transparent" />
          <div className="absolute left-4 top-4 z-10 rounded-sm bg-gold-500/90 px-3 py-1.5 text-sm font-bold text-white">
            {hospitalityCategoryLabel(t, listing.category)}
          </div>
        </div>

        {/* Details */}
        <div className={`p-8 lg:p-10 ${reverse ? 'lg:order-1' : ''}`}>
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-gold-500">
            <MapPin size={12} aria-hidden="true" />
            {district ? `${district} ${t('destinationsPage.district')}` : t('hospitality.districtUnknown')}
          </div>
          <h2 className="mb-1 font-serif text-3xl font-bold text-navy-900">{listing.name}</h2>
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-navy-400">{hospitalityCategoryLabel(t, listing.category)}</p>
          {listing.shortDescription && <p className="mb-6 leading-relaxed text-navy-600">{listing.shortDescription}</p>}

          {highlights.length > 0 && (
            <div className="mb-6">
              <p className="mb-3 text-sm font-semibold text-navy-800">{t('hospitality.highlights')}</p>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {highlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gold-500" aria-hidden="true" />
                    <span className="text-sm text-navy-600">{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {listing.bookingUrl && (preview
              ? <span className="btn-primary inline-flex">{t('hospitality.bookNow')} <ExternalLink size={15} /></span>
              : <a href={listing.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex"
                  aria-label={t('hospitality.bookOnBooking', { name: listing.name })}>{t('hospitality.bookNow')} <ExternalLink size={15} /></a>)}
            {preview
              ? <span className="btn-navy inline-flex">{t('hospitality.seeMore')} <ArrowRight size={15} /></span>
              : <Link to={detailsPath} className="btn-navy inline-flex" aria-label={`${t('hospitality.seeMore')}: ${listing.name}`}>{t('hospitality.seeMore')} <ArrowRight size={15} className="rtl:rotate-180" /></Link>}
          </div>
        </div>
      </div>
    </article>
  );
};

export default HospitalityCard;
