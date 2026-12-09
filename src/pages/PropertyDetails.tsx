import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin, Bed, Bath, Square, ArrowLeft, ArrowRight,
  CheckCircle, MessageCircle, Phone, Waves,
  Home, Calendar, ExternalLink
} from 'lucide-react';
import { properties as staticProperties } from '../data/properties';
import { phoneHref, phoneNumbers, useCompany, whatsappHref } from '../lib/siteContent';
import { usePublishedList } from '../lib/publishedContent';
import type { Property } from '../types';
import { AnimatePresence, motion } from 'motion/react';
import Badge from '../components/ui/Badge';
import PropertyEnquiryForm from '../components/properties/PropertyEnquiryForm';
import { EASE_INOUT, EASE_LUXE } from '../lib/motion';
import { useTranslation } from 'react-i18next';
import { getLocalizedList, getLocalizedText } from '../lib/localizedContent';
import { fillHebrew } from '../lib/hebrewFallback';
import { landUnitLabel, placeName, propertyCover, propertyTypeLabel, rentPeriodLabel } from '../lib/propertyLabels';
import { mapEmbedUrl } from '../lib/listingRules';

const PropertyDetails: React.FC = () => {
  const { t } = useTranslation();
  const company = useCompany();
  const { slug } = useParams<{ slug: string }>();
  // Listings still carrying the original English get the original Hebrew where theirs is missing.
  const properties = usePublishedList<Property>('property', staticProperties.map((p) => fillHebrew('property', p.slug, p)), (item) => fillHebrew('property', item.data.slug, item.data));
  const property = properties.find((p) => p.slug === slug);
  const [activeImage, setActiveImage] = useState(0);

  if (!property) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-beige-50">
        <div className="text-center">
          <h2 className="font-serif text-3xl text-navy-900 mb-4">{t('property.notFoundTitle')}</h2>
          <p className="text-navy-500 mb-6">{t('property.notFoundText')}</p>
          <Link to="/properties" className="btn-primary">{t('property.back')}</Link>
        </div>
      </div>
    );
  }

  const localizedName = getLocalizedText(property.name, property.name_he);
  const localizedDescription = getLocalizedText(property.description, property.description_he);
  const localizedFeatures = getLocalizedList(property.features, property.features_he);

  const gallery = (property.images ?? []).filter((image) => image?.trim());
  const allImages = gallery.length > 0 ? gallery : [propertyCover(property)].filter(Boolean);
  const mapEmbed = property.mapUrl ? mapEmbedUrl(property.mapUrl, `${property.location}, ${property.district}, Sri Lanka`) : '';
  const statusLabel = property.status === 'sold' ? t('property.sold') : property.status === 'rented' ? t('property.rented') : t('property.available');

  const formatPrice = (): string => {
    if (property.priceUnit === 'USD') {
      return property.priceType === 'rent'
        ? `$${property.price.toLocaleString()} / ${rentPeriodLabel(t, property.rentPeriod)}`
        : `$${property.price.toLocaleString()}`;
    }
    if (property.priceUnit === 'LKR') {
      if (property.price >= 1000000) {
        return `LKR ${(property.price / 1000000).toFixed(1)} ${t('property.million')}`;
      }
      return `LKR ${property.price.toLocaleString()}`;
    }
    return `${property.price}`;
  };

  const relatedProperties = properties
    .filter((p) => p.district === property.district && p.id !== property.id)
    .slice(0, 3);

  return (
    <>
      <title>{`${localizedName} — Paradise Global Leisures`}</title>

      {/* Spacer for fixed navbar */}
      <div className="h-20 bg-navy-900" />

      <section className="bg-beige-50 py-4">
        <div className="container-custom">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-navy-400 mb-6">
            <Link to="/" className="hover:text-gold-600">{t('nav.home')}</Link>
            <span>/</span>
            <Link to="/properties" className="hover:text-gold-600">{t('nav.properties')}</Link>
            <span>/</span>
            <span className="text-navy-700 font-medium line-clamp-1">{localizedName}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left: Images + Details */}
            <div className="lg:col-span-2">
              {/* Main Image */}
              {/* Opens with an architectural wipe; photos crossfade with a gentle settle as you browse */}
              <motion.div
                data-motion="manual"
                className="relative overflow-hidden rounded-sm shadow-card mb-3 h-72 md:h-[420px] bg-navy-900"
                initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
                animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
                transition={{ duration: 1.2, ease: EASE_INOUT, delay: 0.35 }}
              >
                <AnimatePresence initial={false}>
                  <motion.img
                    key={allImages[activeImage]}
                    src={allImages[activeImage]}
                    alt={localizedName}
                    className="absolute inset-0 w-full h-full object-cover"
                    initial={{ opacity: 0, scale: 1.08 }}
                    animate={{ opacity: 1, scale: 1, transition: { duration: 1.1, ease: EASE_LUXE } }}
                    exit={{ opacity: 0, transition: { duration: 0.6, ease: EASE_INOUT } }}
                  />
                </AnimatePresence>
                {/* Badges */}
                <div className="absolute top-4 left-4 z-10 flex gap-2">
                  <Badge variant={property.priceType === 'sale' ? 'navy' : 'gold'} size="md">
                    {property.priceType === 'sale' ? t('property.forSale') : t('property.forRent')}
                  </Badge>
                  {property.isBeachfront && (
                    <Badge variant="green" size="md">
                      <Waves size={12} className="mr-1" /> {t('property.beachfront')}
                    </Badge>
                  )}
                </div>
                {/* Nav arrows */}
                {allImages.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImage(Math.max(0, activeImage - 1))}
                      aria-label={t('property.previousPhoto')}
                      className="absolute left-3 top-1/2 z-10 -translate-y-1/2 bg-white/80 rounded-full p-2 hover:bg-white shadow-md transition-all duration-300 hover:scale-110"
                    >
                      <ArrowLeft size={18} />
                    </button>
                    <button
                      onClick={() => setActiveImage(Math.min(allImages.length - 1, activeImage + 1))}
                      aria-label={t('property.nextPhoto')}
                      className="absolute right-3 top-1/2 z-10 -translate-y-1/2 bg-white/80 rounded-full p-2 hover:bg-white shadow-md transition-all duration-300 hover:scale-110"
                    >
                      <ArrowRight size={18} />
                    </button>
                  </>
                )}
              </motion.div>

              {/* Thumbnail Strip */}
              {allImages.length > 1 && (
                <div className="flex gap-2 mb-6 overflow-x-auto">
                  {allImages.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={t('property.photoNumber', { number: i + 1 })}
                      aria-pressed={i === activeImage}
                      onClick={() => setActiveImage(i)}
                      className={`flex-shrink-0 w-20 h-16 rounded-sm overflow-hidden border-2 transition-all duration-500 ease-luxe ${i === activeImage ? 'border-gold-500 opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Property Info */}
              <div className="bg-white rounded-sm shadow-card p-6 mb-6">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div>
                    <h1 className="font-serif text-navy-900 text-2xl md:text-3xl font-bold mb-1">{localizedName}</h1>
                    <div className="flex items-center gap-1.5 text-navy-500">
                      <MapPin size={14} className="text-gold-500" />
                      {placeName(t, property.location)}, {placeName(t, property.district)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                    <p className="font-serif text-gold-600 text-2xl md:text-3xl font-bold">{formatPrice()}</p>
                    <div className="flex gap-2">
                      <Badge variant="beige">{propertyTypeLabel(t, property.propertyType)}</Badge>
                      <Badge variant={property.status === 'available' ? 'green' : 'red'}>{statusLabel}</Badge>
                    </div>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-beige-200 mb-6">
                  {property.bedrooms > 0 && (
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <Bed size={22} className="text-gold-500" />
                      <p className="font-semibold text-navy-900">{property.bedrooms}</p>
                      <p className="text-navy-500 text-xs">{t('property.bedrooms')}</p>
                    </div>
                  )}
                  {property.bathrooms > 0 && (
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <Bath size={22} className="text-gold-500" />
                      <p className="font-semibold text-navy-900">{property.bathrooms}</p>
                      <p className="text-navy-500 text-xs">{t('property.bathrooms')}</p>
                    </div>
                  )}
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <Square size={22} className="text-gold-500" />
                    <p className="font-semibold text-navy-900">{property.landSize} {landUnitLabel(t, property.landUnit)}</p>
                    <p className="text-navy-500 text-xs">{t('property.landSize')}</p>
                  </div>
                  {property.buildingSize && (
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <Home size={22} className="text-gold-500" />
                      <p className="font-semibold text-navy-900">{property.buildingSize.toLocaleString()} {landUnitLabel(t, 'sq ft')}</p>
                      <p className="text-navy-500 text-xs">{t('property.buildSize')}</p>
                    </div>
                  )}
                  {property.yearBuilt && (
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <Calendar size={22} className="text-gold-500" />
                      <p className="font-semibold text-navy-900">{property.yearBuilt}</p>
                      <p className="text-navy-500 text-xs">{t('property.yearBuilt')}</p>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div className="mb-6">
                  <h2 className="font-serif font-semibold text-navy-900 text-xl mb-3">{t('property.about')}</h2>
                  <p className="text-navy-600 leading-relaxed">{localizedDescription}</p>
                </div>

                {/* Features */}
                <div>
                  <h2 className="font-serif font-semibold text-navy-900 text-xl mb-4">{t('property.keyFeatures')}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {localizedFeatures.map((feature) => (
                      <div key={feature} className="flex items-center gap-2.5">
                        <CheckCircle size={16} className="text-gold-500 flex-shrink-0" />
                        <span className="text-navy-700 text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Map Placeholder */}
              <div className="bg-white rounded-sm shadow-card p-6 mb-6">
                <h2 className="font-serif font-semibold text-navy-900 text-xl mb-4">{t('property.location')}</h2>
                {mapEmbed ? (
                  <>
                    <iframe title={t('hospitality.mapTitle', { name: localizedName })} src={mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-64 w-full rounded-sm border border-beige-200" />
                    <a href={property.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 hover:text-gold-800">{t('hospitality.openMap')} <ExternalLink size={14} /></a>
                  </>
                ) : (
                <div className="h-64 bg-beige-100 rounded-sm flex items-center justify-center border border-beige-200">
                  <div className="text-center">
                    <MapPin size={40} className="text-gold-400 mx-auto mb-3" />
                    <p className="text-navy-600 font-medium">{placeName(t, property.location)}, {placeName(t, property.district)}</p>
                    <p className="text-navy-400 text-sm mt-1">{t('property.exactLocation')}</p>
                  </div>
                </div>
                )}
              </div>
            </div>

            {/* Right: Enquiry Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-sm shadow-card p-6 sticky top-24">
                <h3 className="font-serif font-semibold text-navy-900 text-xl mb-2">{t('property.enquireTitle')}</h3>
                <p className="text-gold-600 font-bold text-xl mb-5">{formatPrice()}</p>

                <PropertyEnquiryForm key={property.slug} property={property} localizedName={localizedName} />

                <div className="flex gap-3 mt-4">
                  <a
                    href={whatsappHref(company.whatsapp, `I'm interested in ${localizedName}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-500 text-white text-sm font-semibold rounded-md hover:bg-green-600 transition-colors"
                  >
                    <MessageCircle size={15} /> WhatsApp
                  </a>
                  <a
                    href={phoneHref(phoneNumbers(company.phone)[0] || company.phone)}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-navy-900 text-white text-sm font-semibold rounded-md hover:bg-navy-800 transition-colors"
                  >
                    <Phone size={15} /> {t('property.call')}
                  </a>
                </div>

                <div className="mt-6 pt-5 border-t border-beige-200">
                  <p className="text-navy-500 text-xs text-center">
                    {t('property.listedBy')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Related Properties */}
          {relatedProperties.length > 0 && (
            <div className="mt-16">
              <h2 className="font-serif text-navy-900 text-2xl font-bold mb-6">
                {t('property.moreIn', { district: t(`destinationNames.${property.district}`, { defaultValue: property.district }) })}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedProperties.map((p) => (
                  <div key={p.id} className="lux-card group bg-white rounded-sm shadow-card overflow-hidden border border-beige-200">
                    <div className="relative h-44 overflow-hidden">
                      <img src={propertyCover(p)} alt={getLocalizedText(p.name, p.name_he)} loading="lazy" className="lux-zoom w-full h-full object-cover" />
                      <span aria-hidden="true" className="lux-rule absolute inset-x-0 bottom-0 h-0.5 bg-gold-gradient" />
                    </div>
                    <div className="p-4">
                      <h3 className="font-serif font-semibold text-navy-900 mb-1 line-clamp-1">{getLocalizedText(p.name, p.name_he)}</h3>
                      <p className="text-gold-600 font-bold text-lg mb-3">
                        {p.priceUnit === 'USD' ? '$' : 'LKR '}{p.price.toLocaleString()}
                      </p>
                      <Link to={`/properties/${p.slug}`} className="btn-navy text-sm py-2 w-full justify-center">
                        {t('property.viewDetails')}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default PropertyDetails;
