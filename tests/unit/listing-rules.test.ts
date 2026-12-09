// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { isBookingUrl, isGoogleMapsUrl, listingProblem, mapEmbedUrl, propertyCategory } from '../../src/lib/listingRules';
import { viewHospitality } from '../../src/lib/hospitality';
import { validateUpload } from '../../functions/_lib/media';

const images = Array.from({ length: 8 }, (_, index) => `/api/media/image${index}abcdef`);
const listing = {
  category: 'Villa', district: 'Galle', address: 'Lighthouse Street, Galle Fort', shortDescription: 'A restored villa.',
  images: images.slice(0, 3), carouselImages: images.slice(0, 2), bookingUrl: 'https://www.booking.com/hotel/lk/example.html',
};

describe('listing rules', () => {
  it('accepts only real Booking.com and Google Maps links', () => {
    expect(isBookingUrl('https://www.booking.com/hotel/lk/example.html')).toBe(true);
    expect(isBookingUrl('https://booking.com.evil.test/hotel')).toBe(false);
    expect(isBookingUrl('http://www.booking.com/hotel/lk/example.html')).toBe(false);
    expect(isBookingUrl('https://www.booking.com/')).toBe(false);
    expect(isGoogleMapsUrl('https://maps.app.goo.gl/abc123')).toBe(true);
    expect(isGoogleMapsUrl('https://www.google.com/maps/place/Galle+Fort/@6.0262,80.217,15z')).toBe(true);
    expect(isGoogleMapsUrl('https://www.google.com/search?q=galle')).toBe(false);
    expect(isGoogleMapsUrl('https://maps.evil.test/maps')).toBe(false);
  });

  it('builds a Google embed from coordinates, a place or the address', () => {
    expect(mapEmbedUrl('https://www.google.com/maps/place/Galle+Fort/@6.0262,80.217,15z', '')).toBe('https://www.google.com/maps?q=6.0262%2C80.217&output=embed');
    expect(mapEmbedUrl('https://maps.app.goo.gl/abc123', 'Galle Fort')).toBe('https://www.google.com/maps?q=Galle%20Fort&output=embed');
    expect(mapEmbedUrl('', '')).toBe('');
  });

  it('limits hospitality images to 8, the carousel to 5 chosen from them, and requires booking details to publish', () => {
    expect(listingProblem('hospitality', listing, true)).toBe('');
    expect(listingProblem('hospitality', { ...listing, images: [...images, '/api/media/extra123'] }, false)).toMatch(/up to 8/);
    expect(listingProblem('hospitality', { ...listing, images, carouselImages: images.slice(0, 6) }, false)).toMatch(/up to 5/);
    expect(listingProblem('hospitality', { ...listing, carouselImages: ['/api/media/other123'] }, false)).toMatch(/chosen from the listing images/);
    expect(listingProblem('hospitality', { ...listing, bookingUrl: 'https://example.test/book' }, false)).toMatch(/Booking\.com/);
    expect(listingProblem('hospitality', { ...listing, bookingUrl: '' }, false)).toBe('');
    expect(listingProblem('hospitality', { ...listing, bookingUrl: '' }, true)).toMatch(/Booking\.com link before publishing/);
    expect(listingProblem('hospitality', { ...listing, category: 'Apartment' }, false)).toMatch(/Villa, Resort or Hotel/);
    expect(listingProblem('hospitality', { ...listing, rooms: [{ name: '' }] }, false)).toMatch(/room category needs a name/);
  });

  it('validates property listings and shows older categories under the new ones', () => {
    expect(listingProblem('property', { status: 'available', priceType: 'sale', price: 1000, images: ['https://example.test/a.jpg'] }, true)).toBe('');
    expect(listingProblem('property', { status: 'pending' }, false)).toMatch(/Availability/);
    expect(listingProblem('property', { images: Array(13).fill('/photo.jpg') }, false)).toMatch(/up to 12/);
    expect(propertyCategory('Villa')).toBe('House');
    expect(propertyCategory('Hotel')).toBe('Commercial');
    expect(propertyCategory('Land')).toBe('Land');
    expect(propertyCategory('Castle')).toBe('Other');
  });

  it('never shows an invalid Booking.com link and falls back to the first images for the carousel', () => {
    const view = viewHospitality({ id: '1', slug: 'villa', title: 'Villa', data: { ...listing, images, carouselImages: [], bookingUrl: 'https://example.test' } });
    expect(view.bookingUrl).toBe('');
    expect(view.carousel).toEqual(images.slice(0, 5));
    expect(view.images).toHaveLength(8);
  });
});

describe('image upload validation', () => {
  const webp = btoa(String.fromCharCode(...[0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0]));
  it('checks the declared type against the file signature and size', () => {
    expect(validateUpload({ filename: 'villa.webp', contentType: 'image/webp', data: webp, width: 1920, height: 1080 })).toMatchObject({ contentType: 'image/webp', size: 16 });
    expect(validateUpload({ filename: 'villa.jpg', contentType: 'image/jpeg', data: webp })).toMatch(/not a valid image/);
    expect(validateUpload({ filename: 'icon.svg', contentType: 'image/svg+xml', data: webp })).toMatch(/Only JPEG, PNG and WebP/);
    expect(validateUpload({ filename: 'huge.webp', contentType: 'image/webp', data: 'A'.repeat(2_000_000) })).toMatch(/too large/);
    expect(validateUpload({ filename: 'bad.webp', contentType: 'image/webp', data: '***' })).toMatch(/could not be read/);
  });
});
