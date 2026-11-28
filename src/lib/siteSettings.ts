import type { CompanyInfo } from './companyInfo';

export type MaintenanceSettings = { enabled: boolean; design?: string; message: string; reopeningAt?: string };

interface SiteSettings {
  maintenance?: MaintenanceSettings;
  company?: Partial<CompanyInfo>;
  seo?: { title?: string; description?: string };
}

let pending: Promise<SiteSettings> | undefined;

/** Share only an active request. Later navigation still reads current settings. */
export function loadSiteSettings(): Promise<SiteSettings> {
  pending ??= fetch('/api/settings', { cache: 'no-store' })
    .then(async (response) => {
      if (!response.ok) throw new Error('Site settings unavailable');
      const { settings } = await response.json() as { settings: SiteSettings };
      return settings;
    })
    .finally(() => { pending = undefined; });
  return pending;
}
