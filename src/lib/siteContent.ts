import { createContext, useContext } from 'react';
import { pageImageDefaults } from './pageImages';

import { defaultCompany, type CompanyInfo } from './companyInfo';

export { defaultCompany, type CompanyInfo };

export interface SiteContent { images: Record<string, Record<string, string>>; company: CompanyInfo }
export const SiteContentContext = createContext<SiteContent>({ images: {}, company: defaultCompany });

/** A page image: the admin's replacement if there is one, otherwise the original. */
export const usePageImage = (page: string, key: string) => {
  const { images } = useContext(SiteContentContext);
  return images[page]?.[key]?.trim() || pageImageDefaults[page]?.[key]?.url || '';
};

export const useCompany = () => useContext(SiteContentContext).company;

/** Address and hours split into display lines (address on commas, hours on semicolons). */
export const companyLines = (company: CompanyInfo, field: 'address' | 'hours') => {
  return company[field].split(field === 'address' ? /\s*[,\n]\s*/ : /\s*[;\n]\s*/).filter(Boolean);
};

/** Splits the phone setting into separate numbers, e.g. "Uvindu - 077… / Chandika - 077…" gives two entries. */
export const phoneNumbers = (phone: string) => phone.split(/\s*[/;\n]\s*/).map((entry) => entry.replace(/\s+/g, ' ').trim()).filter(Boolean);

export const phoneHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '').replace(/^0/, '+94')}`;
export const whatsappHref = (number: string, text?: string) =>
  `https://wa.me/${number.replace(/\D/g, '').replace(/^0/, '94')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
