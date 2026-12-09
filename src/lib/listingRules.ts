/**
 * Rules shared by the admin dashboard and the API for the two listing modules: the Hospitality Collection (our own
 * villas, resorts and hotels) and Property Listings (real estate for sale or rent). The API enforces them on save.
 */

export const HOSPITALITY_MAX_IMAGES = 8;
export const HOSPITALITY_MAX_CAROUSEL = 5;
export const HOSPITALITY_MAX_ROOMS = 30;
export const PROPERTY_MAX_IMAGES = 12;
export const SHORT_DESCRIPTION_MAX = 240;

export const hospitalityCategories = ['Villa', 'Resort', 'Hotel'] as const;
export type HospitalityCategory = typeof hospitalityCategories[number];

export const propertyCategories = ['Land', 'House', 'Apartment', 'Commercial', 'Other'] as const;
export type PropertyCategory = typeof propertyCategories[number];

export const propertyStatuses = ['available', 'sold', 'rented'] as const;

export const sriLankaDistricts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara',
  'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu',
  'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
] as const;

/** Listings saved before the categories changed keep their stored type; this is how they are shown and filtered. */
export const propertyCategory = (type: unknown): PropertyCategory => {
  if (type === 'Villa') return 'House';
  if (type === 'Hotel') return 'Commercial';
  return (propertyCategories as readonly unknown[]).includes(type) ? type as PropertyCategory : 'Other';
};

const parseUrl = (value: string) => { try { return new URL(value); } catch { return null; } };
const hostIs = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** A Booking.com property page, e.g. https://www.booking.com/hotel/lk/example.html. */
export const isBookingUrl = (value: string) => {
  const url = parseUrl(value.trim());
  return Boolean(url && url.protocol === 'https:' && hostIs(url.hostname.toLowerCase(), 'booking.com') && url.pathname.length > 1);
};

/** A Google Maps link: a google.com/maps page or a maps.app.goo.gl / goo.gl/maps share link. */
export const isGoogleMapsUrl = (value: string) => {
  const url = parseUrl(value.trim());
  if (!url || url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase();
  if (host === 'maps.app.goo.gl' || host === 'maps.google.com') return true;
  if (host === 'goo.gl') return url.pathname.startsWith('/maps');
  return /^(www\.)?google\.[a-z.]+$/.test(host) && url.pathname.startsWith('/maps');
};

/** Images are uploaded files (/api/media/…), site files (/photo.jpg) or https links. */
export const isImageUrl = (value: unknown) => typeof value === 'string' && /^(https:\/\/\S+|\/(?!\/)\S*)$/.test(value.trim());

/**
 * The map shown on a details page. Google only allows embedding its own embed URLs, so a share link is turned into a
 * search for the coordinates or place it names; otherwise the address is used.
 */
export const mapEmbedUrl = (mapUrl: string, address: string) => {
  const url = parseUrl(mapUrl.trim());
  let query = '';
  if (url && isGoogleMapsUrl(mapUrl)) {
    const coordinates = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(url.pathname) ?? /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(url.href);
    const place = /\/maps\/place\/([^/]+)/.exec(url.pathname)?.[1];
    query = coordinates ? `${coordinates[1]},${coordinates[2]}` : url.searchParams.get('q') ?? url.searchParams.get('query') ?? (place ? decodeURIComponent(place.replace(/\+/g, ' ')) : '');
  }
  query ||= address.trim();
  return query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` : '';
};

export interface Room {
  name: string;
  description?: string;
  guests?: number;
  beds?: string;
  size?: string;
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const strings = (value: unknown) => (Array.isArray(value) ? value : []);

/**
 * Returns the first problem with a listing, or '' if it may be saved. `publishing` adds the checks a listing must pass
 * before visitors can see it.
 */
export const listingProblem = (type: string, data: Record<string, unknown>, publishing: boolean): string => {
  if (type === 'hospitality') {
    if (!(hospitalityCategories as readonly unknown[]).includes(data.category)) return 'Choose a category: Villa, Resort or Hotel.';
    const images = strings(data.images);
    const carousel = strings(data.carouselImages);
    if (images.length > HOSPITALITY_MAX_IMAGES) return `A hospitality listing can have up to ${HOSPITALITY_MAX_IMAGES} images.`;
    if (images.some((image) => !isImageUrl(image))) return 'One of the images is not a valid image address.';
    if (carousel.length > HOSPITALITY_MAX_CAROUSEL) return `Choose up to ${HOSPITALITY_MAX_CAROUSEL} images for the listing carousel.`;
    if (carousel.some((image) => !images.includes(image))) return 'Carousel images must be chosen from the listing images.';
    if (text(data.bookingUrl) && !isBookingUrl(text(data.bookingUrl))) return 'The Booking.com link must be a https://www.booking.com/… property page.';
    if (text(data.mapUrl) && !isGoogleMapsUrl(text(data.mapUrl))) return 'The Google Maps link must be a https://maps.app.goo.gl/… or https://www.google.com/maps/… link.';
    if (text(data.shortDescription).length > SHORT_DESCRIPTION_MAX) return `Keep the short description under ${SHORT_DESCRIPTION_MAX} characters.`;
    const rooms = strings(data.rooms);
    if (rooms.length > HOSPITALITY_MAX_ROOMS) return `A listing can have up to ${HOSPITALITY_MAX_ROOMS} room categories.`;
    if (rooms.some((room) => !room || typeof room !== 'object' || !text((room as Room).name))) return 'Every room category needs a name.';
    if (publishing) {
      if (!text(data.district)) return 'Choose a district before publishing.';
      if (!text(data.address)) return 'Enter the complete address before publishing.';
      if (!text(data.shortDescription)) return 'Add a short description before publishing.';
      if (!images.length) return 'Add at least one image before publishing.';
      if (!text(data.bookingUrl)) return 'Add the Booking.com link before publishing.';
    }
    return '';
  }
  if (type === 'property') {
    const images = strings(data.images);
    if (images.length > PROPERTY_MAX_IMAGES) return `A property can have up to ${PROPERTY_MAX_IMAGES} images.`;
    if (images.some((image) => !isImageUrl(image))) return 'One of the images is not a valid image address.';
    if (data.status !== undefined && !(propertyStatuses as readonly unknown[]).includes(data.status)) return 'Availability must be Available, Sold or Rented.';
    if (data.priceType !== undefined && data.priceType !== 'sale' && data.priceType !== 'rent') return 'Listing type must be For Sale or For Rent.';
    if (data.price !== undefined && (typeof data.price !== 'number' || data.price < 0)) return 'Enter a valid price.';
    if (text(data.mapUrl) && !isGoogleMapsUrl(text(data.mapUrl))) return 'The Google Maps link must be a https://maps.app.goo.gl/… or https://www.google.com/maps/… link.';
    if (text(data.shortDescription).length > SHORT_DESCRIPTION_MAX) return `Keep the short description under ${SHORT_DESCRIPTION_MAX} characters.`;
    if (publishing && !images.length && !isImageUrl(data.image)) return 'Add at least one image before publishing.';
    return '';
  }
  return '';
};
