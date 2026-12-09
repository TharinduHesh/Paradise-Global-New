import React, { useState } from 'react';
import { BedDouble, CheckCircle, ExternalLink, Mail, MapPin, MessageCircle, Phone, Ruler, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { HospitalityView } from '../../lib/hospitality';
import { mapEmbedUrl } from '../../lib/listingRules';
import { hospitalityCategoryLabel, placeName } from '../../lib/propertyLabels';
import { phoneHref, phoneNumbers, useCompany, whatsappHref } from '../../lib/siteContent';

/** The body of a hospitality details page; also used by the admin preview (`preview` skips the live map). */
const HospitalityDetailsView: React.FC<{ listing: HospitalityView; preview?: boolean }> = ({ listing, preview }) => {
  const { t } = useTranslation();
  const company = useCompany();
  const [active, setActive] = useState(0);
  const phone = listing.phone || phoneNumbers(company.phone)[0] || company.phone;
  const whatsapp = listing.whatsapp || company.whatsapp;
  const email = listing.email || company.email;
  const embed = mapEmbedUrl(listing.mapUrl, listing.address);
  const paragraphs = listing.description.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const current = listing.images[Math.min(active, listing.images.length - 1)];

  const bookButton = listing.bookingUrl && (
    <a href={preview ? undefined : listing.bookingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary w-full justify-center py-3"
      aria-label={t('hospitality.bookOnBooking', { name: listing.name })}>
      {t('hospitality.reserve')} <ExternalLink size={15} />
    </a>
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {/* Gallery: up to 8 images */}
        <div>
          <div className="relative h-72 overflow-hidden rounded-sm bg-navy-900 shadow-card md:h-[460px]">
            {current && <img src={current} alt={listing.name} className="h-full w-full object-cover" />}
          </div>
          {listing.images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {listing.images.map((image, index) => (
                <button key={`${image}-${index}`} type="button" onClick={() => setActive(index)} aria-pressed={index === active}
                  aria-label={t('property.photoNumber', { number: index + 1 })}
                  className={`h-16 overflow-hidden rounded-sm border-2 transition ${index === active ? 'border-gold-500' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                  <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <section className="rounded-sm bg-white p-6 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">{hospitalityCategoryLabel(t, listing.category)}</p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-navy-900 md:text-3xl">{listing.name}</h1>
          <p className="mt-2 flex items-start gap-1.5 text-navy-500">
            <MapPin size={16} className="mt-0.5 flex-shrink-0 text-gold-500" aria-hidden="true" />
            <span>
              {listing.district && <strong className="font-semibold text-navy-800">{placeName(t, listing.district)}</strong>}
              {listing.district && listing.address && ' · '}
              {listing.address}
            </span>
          </p>
          {paragraphs.length > 0 && (
            <div className="mt-6 border-t border-beige-200 pt-6">
              <h2 className="mb-3 font-serif text-xl font-semibold text-navy-900">{t('hospitality.about')}</h2>
              <div className="space-y-4 leading-relaxed text-navy-600">{paragraphs.map((paragraph) => <p key={paragraph} className="whitespace-pre-line">{paragraph}</p>)}</div>
            </div>
          )}
        </section>

        {listing.rooms.length > 0 && (
          <section className="rounded-sm bg-white p-6 shadow-card">
            <h2 className="mb-4 font-serif text-xl font-semibold text-navy-900">{t('hospitality.rooms')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {listing.rooms.map((room) => (
                <div key={room.name} className="rounded-sm border border-beige-200 bg-beige-50 p-4">
                  <h3 className="font-serif text-lg font-semibold text-navy-900">{room.name}</h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-navy-600">
                    {room.guests && <span className="flex items-center gap-1.5"><Users size={14} className="text-gold-500" aria-hidden="true" />{t('hospitality.guests', { count: room.guests })}</span>}
                    {room.beds && <span className="flex items-center gap-1.5"><BedDouble size={14} className="text-gold-500" aria-hidden="true" />{room.beds}</span>}
                    {room.size && <span className="flex items-center gap-1.5"><Ruler size={14} className="text-gold-500" aria-hidden="true" />{room.size}</span>}
                  </div>
                  {room.description && <p className="mt-2 text-sm leading-relaxed text-navy-600">{room.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {listing.amenities.length > 0 && (
          <section className="rounded-sm bg-white p-6 shadow-card">
            <h2 className="mb-4 font-serif text-xl font-semibold text-navy-900">{t('hospitality.amenities')}</h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {listing.amenities.map((amenity) => (
                <li key={amenity} className="flex items-center gap-2.5 text-sm text-navy-700"><CheckCircle size={16} className="flex-shrink-0 text-gold-500" aria-hidden="true" />{amenity}</li>
              ))}
            </ul>
          </section>
        )}

        {(embed || listing.mapUrl) && (
          <section className="rounded-sm bg-white p-6 shadow-card">
            <h2 className="mb-4 font-serif text-xl font-semibold text-navy-900">{t('hospitality.location')}</h2>
            {embed && !preview && (
              <iframe title={t('hospitality.mapTitle', { name: listing.name })} src={embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                className="h-72 w-full rounded-sm border border-beige-200" />
            )}
            {preview && <div className="flex h-40 items-center justify-center rounded-sm border border-dashed border-beige-300 text-sm text-navy-400">{t('hospitality.mapPreview')}</div>}
            {listing.mapUrl && (
              <a href={preview ? undefined : listing.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 hover:text-gold-800">
                {t('hospitality.openMap')} <ExternalLink size={14} />
              </a>
            )}
          </section>
        )}
      </div>

      <aside className="lg:col-span-1">
        <div className="sticky top-24 space-y-5 rounded-sm bg-white p-6 shadow-card">
          <h2 className="font-serif text-xl font-semibold text-navy-900">{t('hospitality.reserveTitle')}</h2>
          <p className="text-sm text-navy-500">{t('hospitality.reserveText')}</p>
          {bookButton}
          <div className="space-y-2 border-t border-beige-200 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-navy-500">{t('hospitality.contact')}</h3>
            {phone && <a href={preview ? undefined : phoneHref(phone)} className="flex items-center gap-2 text-sm text-navy-700 hover:text-gold-700"><Phone size={15} className="text-gold-500" aria-hidden="true" /><span dir="ltr">{phone}</span></a>}
            {whatsapp && <a href={preview ? undefined : whatsappHref(whatsapp, `Hello, I'd like to ask about ${listing.name}.`)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-navy-700 hover:text-gold-700"><MessageCircle size={15} className="text-gold-500" aria-hidden="true" />WhatsApp</a>}
            {email && <a href={preview ? undefined : `mailto:${email}`} className="flex items-center gap-2 break-all text-sm text-navy-700 hover:text-gold-700"><Mail size={15} className="flex-shrink-0 text-gold-500" aria-hidden="true" />{email}</a>}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default HospitalityDetailsView;
