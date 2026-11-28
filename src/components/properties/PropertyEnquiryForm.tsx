import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getContactSiteKey, saveContactEnquiry } from '../../lib/contactApi';
import type { Property } from '../../types';
import { Turnstile } from '../ui/Turnstile';

const fieldClass = 'w-full border border-beige-300 rounded-sm px-4 py-3 text-sm focus:outline-none focus:border-gold-400 focus:ring-1 focus:ring-gold-400';

export default function PropertyEnquiryForm({ property, localizedName }: { property: Property; localizedName: string }) {
  const { t } = useTranslation();
  const [siteKey, setSiteKey] = useState<string | null>();
  const [token, setToken] = useState<string | null>(null);
  const [verificationAttempt, setVerificationAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    getContactSiteKey(request.signal).then(setSiteKey).catch(() => {
      if (!request.signal.aborted) setError(t('contact.reloadError'));
    });
    return () => request.abort();
  }, [t]);

  const verificationError = useCallback(() => {
    setToken(null);
    setError(t('contact.securityLoadError'));
  }, [t]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || siteKey === undefined || (siteKey && !token)) return;
    const fields = new FormData(event.currentTarget);
    const message = String(fields.get('message') ?? '').trim();
    if (!String(fields.get('name') ?? '').trim() || !message) {
      setError(t('contact.invalid'));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await saveContactEnquiry({
        name: String(fields.get('name') ?? ''),
        email: String(fields.get('email') ?? ''),
        phone: String(fields.get('phone') ?? ''),
        service: property.priceType === 'rent' ? 'Property Enquiry — Rent' : 'Real Estate — Buy',
        propertyLocation: property.location.slice(0, 120),
        message: `[${property.slug.slice(0, 200)}]\n\n${message}`,
      }, token);
      setSubmitted(true);
    } catch {
      setError(t('contact.submitError'));
      setVerificationAttempt((previous) => previous + 1);
    } finally {
      setToken(null);
      setSubmitting(false);
    }
  };

  if (submitted) return <p role="status" className="text-sm text-navy-700">{t('contact.successText')}</p>;

  return (
    <form className="space-y-4" onSubmit={submit}>
      <input className={fieldClass} name="name" type="text" autoComplete="name" required maxLength={150}
        aria-label={t('contact.name')} placeholder={t('property.namePlaceholder')} />
      <input className={fieldClass} name="email" type="email" autoComplete="email" required maxLength={254}
        aria-label={t('contact.email')} placeholder={t('property.emailPlaceholder')} />
      <input className={fieldClass} name="phone" type="tel" autoComplete="tel" maxLength={50}
        aria-label={t('contact.phone')} placeholder={t('property.phonePlaceholder')} />
      <textarea className={`${fieldClass} resize-none`} name="message" rows={4} required maxLength={3796}
        aria-label={t('contact.message')} placeholder={t('property.messagePlaceholder', { name: localizedName })} />
      {siteKey && <Turnstile key={verificationAttempt} siteKey={siteKey} onToken={setToken} onError={verificationError} />}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={submitting || siteKey === undefined || Boolean(siteKey && !token)}
        className="btn-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-60">
        {submitting ? t('common.loading') : t('property.sendEnquiry')} <ArrowRight size={16} />
      </button>
    </form>
  );
}
