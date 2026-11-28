import { useEffect, useState, type ReactNode } from 'react';
import i18n from '../../i18n';
import { defaultCompany, SiteContentContext, type SiteContent } from '../../lib/siteContent';
import { loadSiteSettings } from '../../lib/siteSettings';
import { getPublishedContent } from '../../lib/publishedContent';
import { unflatten, type TextOverrides } from '../../lib/textOverrides';

/** Loads admin-edited page text, page images and business info, and applies them over the website's original content. */
export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>({ images: {}, company: defaultCompany });
  useEffect(() => {
    let active = true;
    Promise.all([getPublishedContent<TextOverrides>('page'), getPublishedContent<TextOverrides>('translation')])
      .then(([pages, translations]) => {
        if (!active) return;
        const images: SiteContent['images'] = {};
        [...pages, ...translations].forEach((record) => {
          (['en', 'he'] as const).forEach((language) => {
            const text = record.data[language];
            if (text && Object.keys(text).length) i18n.addResourceBundle(language, 'translation', unflatten(text), true, true);
          });
          if (record.data.images) images[record.slug] = record.data.images;
        });
        setContent((current) => ({ ...current, images }));
      })
      .catch(() => undefined);
    loadSiteSettings().then((settings) => {
        if (!active) return;
        const saved = Object.fromEntries(Object.entries(settings.company ?? {}).filter(([, value]) => typeof value === 'string' && value.trim()));
        setContent((current) => ({ ...current, company: { ...defaultCompany, ...saved } }));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  return <SiteContentContext.Provider value={content}>{children}</SiteContentContext.Provider>;
}
