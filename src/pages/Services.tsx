import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle } from 'lucide-react';
import CTABanner from '../components/home/CTABanner';
import { useTranslation } from 'react-i18next';
import { useCatalogue, viewService } from '../lib/catalogue';
import { serviceIcon } from '../lib/serviceIcons';
import { usePageImage } from '../lib/siteContent';

const Services: React.FC = () => {
  const { t } = useTranslation();
  const items = useCatalogue<Record<string, unknown>>('service').map(viewService);
  const headerImage = usePageImage('services', 'header');
  return (
    <>
      <title>{`${t('nav.services')} — Paradise Global Leisures`}</title>

      {/* Page Header */}
      <div className="relative pt-32 pb-20 bg-navy-900 overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url('${headerImage}')` }} />
        <div className="relative container-custom text-center">
          <p className="text-gold-400 text-sm font-medium uppercase tracking-widest mb-3">{t('home.servicesEyebrow')}</p>
          <h1 className="font-serif text-white text-4xl md:text-5xl font-bold mb-4">{t('nav.services')}</h1>
          <div className="gold-divider" />
          <p className="text-white/70 text-lg mt-5 max-w-2xl mx-auto">
            {t('home.servicesSubtitle')}
          </p>
        </div>
      </div>

      {/* Services Grid */}
      <section className="section-padding bg-beige-50">
        <div className="container-custom">
          <div className="grid grid-cols-1 gap-12">
            {items.map((service, idx) => {
              const Icon = serviceIcon(service.icon);
              const isEven = idx % 2 === 0;

              return (
                <div key={service.id} className="bg-white rounded-sm shadow-card border border-beige-200 overflow-hidden">
                  <div className={`grid grid-cols-1 lg:grid-cols-2 ${isEven ? '' : 'lg:flex-row-reverse'}`}>
                    {/* Image Side */}
                    <div className={`relative h-64 overflow-hidden lg:h-[420px] ${!isEven ? 'lg:order-2' : ''}`}>
                      <div className="absolute inset-0 bg-navy-900 flex items-center justify-center">
                        {service.image && <img src={service.image} alt={service.title} className="absolute inset-0 h-full w-full object-cover opacity-50" />}
                        <Icon size={80} className="relative text-gold-500/30" />
                        <div className="absolute inset-0 bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950" style={{ opacity: 0.85 }} />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <Icon size={60} className="text-gold-400 mx-auto mb-4" />
                            <p className="text-white/60 text-sm uppercase tracking-widest">{t('serviceDetail.serviceLabel')} {String(idx + 1).padStart(2, '0')}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Content Side */}
                    <div className={`p-8 lg:p-10 ${!isEven ? 'lg:order-1' : ''}`}>
                      <p className="text-gold-500 text-xs uppercase tracking-widest font-medium mb-3">
                        {t('serviceDetail.serviceLabel')} {String(idx + 1).padStart(2, '0')}
                      </p>
                      <h2 className="font-serif text-navy-900 text-2xl md:text-3xl font-bold mb-4">
                        {service.title}
                      </h2>
                      <p className="text-navy-600 leading-relaxed mb-6">
                        {service.description}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                        {service.features.map((feature) => (
                          <div key={feature} className="flex items-start gap-2.5">
                            <CheckCircle size={15} className="text-gold-500 flex-shrink-0 mt-0.5" />
                            <span className="text-navy-700 text-sm">{feature}</span>
                          </div>
                        ))}
                      </div>

                      <Link
                        to={`/services/${service.slug}`}
                        className="btn-primary inline-flex"
                      >
                        {t('common.learnMore')} <ArrowRight size={16} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CTABanner />
    </>
  );
};

export default Services;
