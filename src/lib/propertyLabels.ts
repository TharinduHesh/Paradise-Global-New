import type { TFunction } from 'i18next';
import { propertyCategory } from './listingRules';

/**
 * Display labels for property values that are stored in English (they also drive filters), translated for the current
 * language. Unknown values are shown as stored.
 */
export const placeName = (t: TFunction, name: string | undefined) => (name ? t(`destinationNames.${name}`, { defaultValue: name }) : '');

/** "Mirissa, Matara"; the district is left out when it is the same as the location. */
export const placeLine = (t: TFunction, location: string, district: string) =>
  district && district !== location ? `${placeName(t, location)}, ${placeName(t, district)}` : placeName(t, location);

/** The category label; older Villa/Hotel listings are shown under their new category. */
export const propertyTypeLabel = (t: TFunction, type: string) => { const category = propertyCategory(type); return t(`filters.propertyTypes.${category}`, { defaultValue: category }); };

export const hospitalityCategoryLabel = (t: TFunction, category: string) => t(`hospitality.categories.${category}`, { defaultValue: category });

/** The cover photo: the first gallery image, or the older separate main image. */
export const propertyCover = (property: { image?: string; images?: string[] }) => property.images?.find((image) => image?.trim()) || property.image || '';

/** The listing-card summary: the short description, or the start of the full description. */
export const shortSummary = (short: string, full: string) => short.trim() || (full.length > 160 ? `${full.slice(0, 157).trimEnd()}…` : full);

const unitKey = (unit: string) => unit.toLowerCase().replace(/[^a-z]/g, '');
export const landUnitLabel = (t: TFunction, unit: string | undefined) => (unit ? t(`property.landUnits.${unitKey(unit)}`, { defaultValue: unit }) : '');

export const rentPeriodLabel = (t: TFunction, period: string | undefined) => (period ? t(`property.rentPeriods.${period}`, { defaultValue: period }) : '');
