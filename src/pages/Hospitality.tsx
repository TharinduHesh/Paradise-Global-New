import React, { useState } from 'react';
import { Hotel } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import HospitalityCard from '../components/hospitality/HospitalityCard';
import { hospitalityCategoryLabel } from '../lib/propertyLabels';
import { usePublishedList, type PublishedItem } from '../lib/publishedContent';
import { viewHospitality } from '../lib/hospitality';
import { hospitalityCategories } from '../lib/listingRules';
import { usePageImage } from '../lib/siteContent';

/** Our own villas, resorts and hotels. Everything shown comes from the Hospitality Collection in the admin dashboard. */
const Hospitality: React.FC = () => {
  const { t } = useTranslation();
  const headerImage = usePageImage('hospitality', 'header');
  // Mapped on every render so switching language re-localises the listings.
  const listings = usePublishedList<Record<string, unknown>, PublishedItem<Record<string, unknown>>>('hospitality', [], (item) => item).map(viewHospitality);
  const [category, setCategory] = useState('');
  const visible = listings.filter((listing) => !category || listing.category === category);
  const categories = hospitalityCategories.filter((value) => listings.some((listing) => listing.category === value));

  return (
    <>
      <title>{`${t('hospitalityPage.title')} — Paradise Global Leisures`}</title>
      <div data-page-header className="relative overflow-hidden bg-navy-900 pb-20 pt-32">
        {headerImage && <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: `url('${headerImage}')` }} />}
        <div className="container-custom relative text-center">
          <p className="mb-3 text-sm font-medium uppercase tracking-widest text-gold-400">{t('hospitalityPage.eyebrow')}</p>
          <h1 className="mb-4 font-serif text-4xl font-bold text-white md:text-5xl">{t('hospitalityPage.title')}</h1>
          <div className="gold-divider" />
          <p className="mx-auto mt-5 max-w-2xl text-lg text-white/70">{t('hospitalityPage.subtitle')}</p>
        </div>
      </div>

      <section className="section-padding bg-beige-50">
        <div className="container-custom">
          {categories.length > 1 && (
            <div className="mb-10 flex flex-wrap justify-center gap-2" role="group" aria-label={t('hospitalityPage.filterLabel')}>
              {['', ...categories].map((value) => (
                <button key={value || 'all'} type="button" onClick={() => setCategory(value)} aria-pressed={category === value}
                  className={`rounded-sm border px-4 py-2 text-sm font-semibold transition ${category === value ? 'border-navy-900 bg-navy-900 text-white' : 'border-beige-300 bg-white text-navy-700 hover:border-gold-400'}`}>
                  {value ? hospitalityCategoryLabel(t, value) : t('hospitalityPage.all')}
                </button>
              ))}
            </div>
          )}

          {visible.length > 0 ? (
            <div className="grid grid-cols-1 gap-16">
              {visible.map((listing, index) => <HospitalityCard key={listing.id} listing={listing} reverse={index % 2 === 1} />)}
            </div>
          ) : (
            <div className="py-20 text-center">
              <Hotel size={48} className="mx-auto mb-4 text-beige-400" aria-hidden="true" />
              <h2 className="mb-2 font-serif text-xl text-navy-700">{t('hospitalityPage.emptyTitle')}</h2>
              <p className="text-sm text-navy-500">{t('hospitalityPage.emptyText')}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Hospitality;
