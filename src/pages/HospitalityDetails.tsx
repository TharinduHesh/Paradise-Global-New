import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import HospitalityDetailsView from '../components/hospitality/HospitalityDetailsView';
import { getPublishedCollection, type PublishedItem } from '../lib/publishedContent';
import { viewHospitality } from '../lib/hospitality';

const HospitalityDetails: React.FC = () => {
  const { t } = useTranslation();
  const { slug } = useParams<{ slug: string }>();
  const [listings, setListings] = useState<PublishedItem<Record<string, unknown>>[] | null>(null);
  useEffect(() => {
    let active = true;
    getPublishedCollection<Record<string, unknown>>('hospitality')
      .then(({ items }) => { if (active) setListings(items); })
      .catch(() => { if (active) setListings([]); });
    return () => { active = false; };
  }, []);
  const record = listings?.find((entry) => entry.slug === slug);
  const listing = record && viewHospitality(record);

  if (!listings) return <div className="min-h-screen bg-beige-50" role="status" aria-label={t('hospitalityPage.loading')} />;
  if (!listing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-beige-50 px-4">
        <div className="text-center">
          <h1 className="mb-4 font-serif text-3xl text-navy-900">{t('hospitalityPage.notFoundTitle')}</h1>
          <p className="mb-6 text-navy-500">{t('hospitalityPage.notFoundText')}</p>
          <Link to="/hospitality" className="btn-primary">{t('hospitalityPage.back')}</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <title>{`${listing.name} — Paradise Global Leisures`}</title>
      <meta name="description" content={listing.shortDescription} />
      <div className="h-20 bg-navy-900" />
      <section className="bg-beige-50 py-6 pb-16">
        <div className="container-custom">
          <nav aria-label={t('hospitalityPage.breadcrumb')} className="mb-6 flex items-center gap-2 text-sm text-navy-400">
            <Link to="/" className="hover:text-gold-600">{t('nav.home')}</Link>
            <span aria-hidden="true">/</span>
            <Link to="/hospitality" className="hover:text-gold-600">{t('hospitalityPage.title')}</Link>
            <span aria-hidden="true">/</span>
            <span className="line-clamp-1 font-medium text-navy-700">{listing.name}</span>
          </nav>
          <HospitalityDetailsView listing={listing} />
        </div>
      </section>
    </>
  );
};

export default HospitalityDetails;
