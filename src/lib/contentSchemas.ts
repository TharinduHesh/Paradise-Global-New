import { serviceIcons } from './serviceIcons';
import { HOSPITALITY_MAX_CAROUSEL, HOSPITALITY_MAX_IMAGES, PROPERTY_MAX_IMAGES, SHORT_DESCRIPTION_MAX, hospitalityCategories, propertyCategories, sriLankaDistricts } from './listingRules';

/** How each record type is edited in Website Management. Fields not listed here are kept untouched when saving. */
export type FieldKind = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'list' | 'image' | 'images' | 'json' | 'gallery' | 'rooms' | 'url';

export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  options?: readonly string[];
  hebrew?: boolean;
  help?: string;
  optional?: boolean;
  /** Form section heading; fields with the same section are grouped together. */
  section?: string;
  /** Most characters (text) or images (gallery). */
  max?: number;
  /** Gallery only: the data key holding the images chosen for the listing carousel, and how many may be chosen. */
  carouselKey?: string;
  carouselMax?: number;
  placeholder?: string;
}

export interface TypeSchema {
  label: string;
  singular: string;
  titleLabel: string;
  /** The data field the website reads the record's name from. */
  titleField: 'name' | 'title';
  publishLabels: [string, string, string, string];
  fields: FieldDef[];
  /** Public page a published record is shown on, e.g. /hospitality/<slug>. */
  publicPath?: string;
  /** Shows a "Preview" button in the editor. */
  preview?: boolean;
}

const visibility: TypeSchema['publishLabels'] = ['Published', 'Draft', 'Publish', 'Unpublish'];

export const contentSchemas: Record<string, TypeSchema> = {
  property: {
    label: 'Properties', singular: 'property', titleLabel: 'Property name', titleField: 'name', publishLabels: visibility,
    publicPath: '/properties', preview: true,
    fields: [
      { key: 'name_he', label: 'Property name (Hebrew)', kind: 'text', hebrew: true },
      { key: 'propertyType', label: 'Category', kind: 'select', options: propertyCategories, section: 'Basic details' },
      { key: 'priceType', label: 'Listing type', kind: 'select', options: ['sale', 'rent'], section: 'Basic details', help: 'sale = For Sale, rent = For Rent.' },
      { key: 'status', label: 'Availability', kind: 'select', options: ['available', 'sold', 'rented'], section: 'Basic details' },
      { key: 'isFeatured', label: 'Feature on homepage', kind: 'checkbox', section: 'Basic details' },
      { key: 'district', label: 'District', kind: 'select', options: sriLankaDistricts, section: 'Location' },
      { key: 'location', label: 'Town / area', kind: 'text', section: 'Location', help: 'e.g. Unawatuna or Galle Fort.' },
      { key: 'mapUrl', label: 'Google Maps link', kind: 'url', optional: true, section: 'Location', placeholder: 'https://maps.app.goo.gl/…', help: 'Optional. In Google Maps choose Share → Copy link. Leave blank to keep the exact location private.' },
      { key: 'isBeachfront', label: 'Beachfront', kind: 'checkbox', section: 'Location' },
      { key: 'price', label: 'Price', kind: 'number', section: 'Price' },
      { key: 'priceUnit', label: 'Currency', kind: 'select', options: ['USD', 'LKR'], section: 'Price' },
      { key: 'rentPeriod', label: 'Rent period', kind: 'select', options: ['', 'night', 'week', 'month'], optional: true, section: 'Price', help: 'Only for properties for rent.' },
      { key: 'images', label: 'Property images', kind: 'gallery', max: PROPERTY_MAX_IMAGES, section: 'Images', help: 'The first image is the cover shown on listing cards.' },
      { key: 'shortDescription', label: 'Short description (listing card)', kind: 'textarea', max: SHORT_DESCRIPTION_MAX, optional: true, section: 'Descriptions' },
      { key: 'shortDescription_he', label: 'Short description (Hebrew)', kind: 'textarea', hebrew: true, optional: true },
      { key: 'description', label: 'Full description', kind: 'textarea', section: 'Descriptions' },
      { key: 'description_he', label: 'Description (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'bedrooms', label: 'Bedrooms', kind: 'number', section: 'Specifications' },
      { key: 'bathrooms', label: 'Bathrooms', kind: 'number', section: 'Specifications' },
      { key: 'landSize', label: 'Land size', kind: 'number', section: 'Specifications' },
      { key: 'landUnit', label: 'Land unit', kind: 'select', options: ['perches', 'acres', 'sq ft'], section: 'Specifications' },
      { key: 'buildingSize', label: 'Building size (sq ft)', kind: 'number', optional: true, section: 'Specifications' },
      { key: 'yearBuilt', label: 'Year built', kind: 'number', optional: true, section: 'Specifications' },
      { key: 'features', label: 'Facilities & features', kind: 'list', section: 'Facilities' },
      { key: 'features_he', label: 'Features (Hebrew)', kind: 'list', hebrew: true },
    ],
  },
  hospitality: {
    label: 'Hospitality Collection', singular: 'listing', titleLabel: 'Villa, resort or hotel name', titleField: 'name', publishLabels: visibility,
    publicPath: '/hospitality', preview: true,
    fields: [
      { key: 'name_he', label: 'Name (Hebrew)', kind: 'text', hebrew: true },
      { key: 'category', label: 'Category', kind: 'select', options: hospitalityCategories, section: 'Basic details' },
      { key: 'district', label: 'District', kind: 'select', options: ['', ...sriLankaDistricts], section: 'Location' },
      { key: 'address', label: 'Complete address', kind: 'textarea', section: 'Location' },
      { key: 'address_he', label: 'Address (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'mapUrl', label: 'Google Maps link', kind: 'url', optional: true, section: 'Location', placeholder: 'https://maps.app.goo.gl/…', help: 'In Google Maps choose Share → Copy link. The map on the details page uses this link, or the address if it is blank.' },
      { key: 'shortDescription', label: 'Short description (listing card)', kind: 'textarea', max: SHORT_DESCRIPTION_MAX, section: 'Descriptions' },
      { key: 'shortDescription_he', label: 'Short description (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'description', label: 'Full description (details page)', kind: 'textarea', section: 'Descriptions', help: 'Leave a blank line between paragraphs.' },
      { key: 'description_he', label: 'Full description (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'images', label: 'Images', kind: 'gallery', max: HOSPITALITY_MAX_IMAGES, carouselKey: 'carouselImages', carouselMax: HOSPITALITY_MAX_CAROUSEL, section: 'Images',
        help: `Up to ${HOSPITALITY_MAX_IMAGES} images for the details page. The first is the cover. Tick up to ${HOSPITALITY_MAX_CAROUSEL} to show in the listing card carousel.` },
      { key: 'rooms', label: 'Room categories', kind: 'rooms', optional: true, section: 'Rooms' },
      { key: 'rooms_he', label: 'Room categories (Hebrew)', kind: 'rooms', hebrew: true, optional: true },
      { key: 'amenities', label: 'Facilities & amenities', kind: 'list', section: 'Facilities & amenities' },
      { key: 'amenities_he', label: 'Facilities & amenities (Hebrew)', kind: 'list', hebrew: true },
      { key: 'bookingUrl', label: 'Booking.com link', kind: 'url', section: 'Booking', placeholder: 'https://www.booking.com/hotel/lk/…', help: 'The listing\'s own Booking.com page. "Book Now" opens it in a new tab. Required before publishing.' },
      { key: 'phone', label: 'Phone', kind: 'text', optional: true, section: 'Contact', help: 'Leave the contact fields blank to show the company phone, WhatsApp and email.' },
      { key: 'whatsapp', label: 'WhatsApp number', kind: 'text', optional: true, section: 'Contact' },
      { key: 'email', label: 'Email', kind: 'text', optional: true, section: 'Contact' },
    ],
  },
  service: {
    label: 'Services', singular: 'service', titleLabel: 'Service / division name', titleField: 'title',
    publishLabels: ['Active', 'Inactive', 'Activate', 'Deactivate'],
    fields: [
      { key: 'title_he', label: 'Name (Hebrew)', kind: 'text', hebrew: true },
      { key: 'icon', label: 'Icon', kind: 'select', options: Object.keys(serviceIcons) },
      { key: 'image', label: 'Image', kind: 'image', optional: true },
      { key: 'link', label: 'Homepage link', kind: 'text', optional: true, help: 'Optional. Where the homepage cards link to, e.g. /properties. Leave blank to use the service page.' },
      { key: 'short', label: 'Short tagline (homepage strip)', kind: 'text' },
      { key: 'short_he', label: 'Short tagline (Hebrew)', kind: 'text', hebrew: true },
      { key: 'summary', label: 'Summary (homepage card)', kind: 'textarea' },
      { key: 'summary_he', label: 'Summary (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'highlights', label: 'Homepage bullet points', kind: 'list' },
      { key: 'highlights_he', label: 'Homepage bullet points (Hebrew)', kind: 'list', hebrew: true },
      { key: 'description', label: 'Full description (service pages)', kind: 'textarea' },
      { key: 'description_he', label: 'Full description (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'features', label: 'Features (service pages)', kind: 'list' },
      { key: 'features_he', label: 'Features (Hebrew)', kind: 'list', hebrew: true },
      { key: 'details', label: 'Detailed page content (service pages)', kind: 'textarea', optional: true, help: 'Shown on the service page. Start a part with "# Title", a section with "## Heading"; leave a blank line between paragraphs. The last section of each part is shown as the call to action.' },
      { key: 'details_he', label: 'Detailed page content (Hebrew)', kind: 'textarea', optional: true, hebrew: true },
      { key: 'process', label: 'Process steps', kind: 'json', optional: true, help: 'List of steps: [{ "step": 1, "title": "", "description": "", "icon": "MessageSquare" }].' },
    ],
  },
  destination: {
    label: 'Destinations', singular: 'destination', titleLabel: 'Destination name', titleField: 'name', publishLabels: visibility,
    fields: [
      { key: 'name_he', label: 'Name (Hebrew)', kind: 'text', hebrew: true },
      { key: 'district', label: 'District', kind: 'text' },
      { key: 'district_he', label: 'District (Hebrew)', kind: 'text', hebrew: true },
      { key: 'propertyCount', label: 'Number of properties shown', kind: 'number' },
      { key: 'image', label: 'Image', kind: 'image' },
      { key: 'description', label: 'Description', kind: 'textarea' },
      { key: 'description_he', label: 'Description (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'highlights', label: 'Highlights', kind: 'list' },
      { key: 'highlights_he', label: 'Highlights (Hebrew)', kind: 'list', hebrew: true },
    ],
  },
  project: {
    label: 'Projects', singular: 'project', titleLabel: 'Project title', titleField: 'title', publishLabels: visibility,
    fields: [
      { key: 'title_he', label: 'Title (Hebrew)', kind: 'text', hebrew: true },
      { key: 'location', label: 'Location', kind: 'text' },
      { key: 'type', label: 'Project type', kind: 'text' },
      { key: 'status', label: 'Status', kind: 'select', options: ['completed', 'ongoing', 'upcoming'] },
      { key: 'year', label: 'Year', kind: 'number' },
      { key: 'client', label: 'Client', kind: 'text', optional: true },
      { key: 'area', label: 'Area', kind: 'text', optional: true },
      { key: 'image', label: 'Image', kind: 'image' },
      { key: 'description', label: 'Description', kind: 'textarea' },
      { key: 'description_he', label: 'Description (Hebrew)', kind: 'textarea', hebrew: true },
    ],
  },
  testimonial: {
    label: 'Testimonials', singular: 'testimonial', titleLabel: 'Client name', titleField: 'name', publishLabels: visibility,
    fields: [
      { key: 'role', label: 'Client detail (e.g. "Villa owner, Galle")', kind: 'text', optional: true },
      { key: 'role_he', label: 'Client detail (Hebrew)', kind: 'text', hebrew: true, optional: true },
      { key: 'quote', label: 'Testimonial', kind: 'textarea' },
      { key: 'quote_he', label: 'Testimonial (Hebrew)', kind: 'textarea', hebrew: true },
      { key: 'rating', label: 'Star rating (0–5)', kind: 'number' },
      { key: 'image', label: 'Client photo', kind: 'image', optional: true },
    ],
  },
  media: {
    label: 'Media library', singular: 'image', titleLabel: 'Image name', titleField: 'name', publishLabels: visibility,
    fields: [
      { key: 'url', label: 'Image', kind: 'image' },
      { key: 'alt', label: 'Alt text (describes the image)', kind: 'text', optional: true },
      { key: 'usedIn', label: 'Where it is used / notes', kind: 'text', optional: true },
    ],
  },
};

export const blankValue = (field: FieldDef): unknown => {
  switch (field.kind) {
    case 'number': return field.optional ? undefined : 0;
    case 'checkbox': return false;
    case 'list': case 'images': case 'gallery': case 'rooms': return [];
    case 'select': return field.optional ? '' : field.options?.[0] ?? '';
    case 'json': return field.optional ? undefined : [];
    default: return '';
  }
};

export const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
