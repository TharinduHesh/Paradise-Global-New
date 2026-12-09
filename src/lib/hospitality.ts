import { getLocalizedList, getLocalizedText } from './localizedContent';
import { HOSPITALITY_MAX_CAROUSEL, HOSPITALITY_MAX_IMAGES, isBookingUrl, isImageUrl, type Room } from './listingRules';

/** A Hospitality Collection listing as the website shows it, in the current language. */
export interface HospitalityView {
  id: string;
  slug: string;
  name: string;
  category: string;
  district: string;
  address: string;
  shortDescription: string;
  description: string;
  /** Up to 8 images; the first is the cover. */
  images: string[];
  /** Up to 5 images for the listing card carousel. */
  carousel: string[];
  rooms: Room[];
  amenities: string[];
  mapUrl: string;
  /** '' unless a valid Booking.com page was saved; never a placeholder. */
  bookingUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && Boolean(entry.trim())) : []);

const rooms = (value: unknown): Room[] => (Array.isArray(value) ? value : [])
  .filter((room): room is Record<string, unknown> => Boolean(room) && typeof room === 'object' && Boolean(text((room as Record<string, unknown>).name)))
  .map((room) => ({
    name: text(room.name),
    description: text(room.description),
    beds: text(room.beds),
    size: text(room.size),
    guests: typeof room.guests === 'number' && room.guests > 0 ? room.guests : undefined,
  }));

/** Hebrew room details are kept per room, in the same order as the English rooms. */
const localizedRooms = (english: Room[], hebrew: Room[]) => english.map((room, index) => {
  const translated = hebrew[index];
  return translated ? {
    ...room,
    name: getLocalizedText(room.name, translated.name),
    description: getLocalizedText(room.description ?? '', translated.description),
    beds: getLocalizedText(room.beds ?? '', translated.beds),
  } : room;
});

export const viewHospitality = (item: { id: string; slug: string; title: string; data: Record<string, unknown> }): HospitalityView => {
  const data = item.data;
  const images = strings(data.images).filter(isImageUrl).slice(0, HOSPITALITY_MAX_IMAGES);
  const chosen = strings(data.carouselImages).filter((image) => images.includes(image));
  const bookingUrl = text(data.bookingUrl);
  return {
    id: item.id,
    slug: item.slug,
    name: getLocalizedText(item.title, text(data.name_he)),
    category: text(data.category),
    district: text(data.district),
    address: getLocalizedText(text(data.address), text(data.address_he)),
    shortDescription: getLocalizedText(text(data.shortDescription), text(data.shortDescription_he)),
    description: getLocalizedText(text(data.description), text(data.description_he)),
    images,
    carousel: (chosen.length ? chosen : images).slice(0, HOSPITALITY_MAX_CAROUSEL),
    rooms: localizedRooms(rooms(data.rooms), rooms(data.rooms_he)),
    amenities: getLocalizedList(strings(data.amenities), strings(data.amenities_he)),
    mapUrl: text(data.mapUrl),
    bookingUrl: isBookingUrl(bookingUrl) ? bookingUrl : '',
    phone: text(data.phone),
    whatsapp: text(data.whatsapp),
    email: text(data.email),
  };
};
