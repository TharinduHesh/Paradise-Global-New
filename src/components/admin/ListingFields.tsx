import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Images, Link2, Loader2, Plus, Star, Trash2, X } from 'lucide-react';
import { api } from '../../lib/adminApi';
import { inputClass } from './fields';
import { useDialogFocus } from '../../lib/useDialogFocus';
import type { Room } from '../../lib/listingRules';

/* ------------------------------------------------------------------ Image optimisation */

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const MAX_EDGE = 1920;
/** Must match MAX_MEDIA_BYTES in functions/_lib/media.ts. */
const MAX_UPLOAD_BYTES = 1_400_000;

interface Optimised { data: string; contentType: string; width: number; height: number }

const loadImage = (file: File) => new Promise<HTMLImageElement>((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
  image.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`${file.name} could not be opened as an image.`)); };
  image.src = url;
});

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

const base64 = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
};

/** Checks a chosen file, resizes it to at most 1920px on its longest side and compresses it to WebP (JPEG if unsupported). */
const optimiseImage = async (file: File): Promise<Optimised> => {
  if (!ACCEPTED.includes(file.type)) throw new Error(`${file.name}: only JPEG, PNG and WebP images can be uploaded.`);
  if (file.size > MAX_SOURCE_BYTES) throw new Error(`${file.name} is larger than 20 MB.`);
  const image = await loadImage(file);
  if (image.naturalWidth < 400 || image.naturalHeight < 300) throw new Error(`${file.name} is too small (at least 400 × 300 pixels).`);
  let edge = MAX_EDGE;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const quality = 0.82 - attempt * 0.07;
    let blob = await toBlob(canvas, 'image/webp', quality);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality);
    if (blob && blob.size <= MAX_UPLOAD_BYTES) return { data: await base64(blob), contentType: blob.type, width: canvas.width, height: canvas.height };
    edge = Math.round(edge * 0.85);
  }
  throw new Error(`${file.name} could not be made small enough. Try a different image.`);
};

/* ------------------------------------------------------------------ Media gallery picker */

interface MediaFile { id: string; url: string; filename: string; width: number; height: number; size: number }

const MediaPicker: React.FC<{ remaining: number; chosen: string[]; onPick: (urls: string[]) => void; onClose: () => void }> = ({ remaining, chosen, onPick, onClose }) => {
  const dialog = useRef<HTMLDivElement>(null);
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [library, setLibrary] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  useDialogFocus(dialog, true, onClose);
  useEffect(() => {
    api<{ items: MediaFile[] }>('media').then((result) => setFiles(result.items)).catch((reason: Error) => { setFiles([]); setError(reason.message); });
    // Images catalogued in the Media library (links) can be picked too.
    api<{ items: { data_json: string }[] }>('content?type=media')
      .then((result) => setLibrary(result.items.map((item) => { try { return String((JSON.parse(item.data_json) as { url?: string }).url ?? ''); } catch { return ''; } }).filter(Boolean)))
      .catch(() => undefined);
  }, []);
  const options = [...(files ?? []).map((file) => file.url), ...library.filter((url) => !(files ?? []).some((file) => file.url === url))].filter((url) => !chosen.includes(url));
  const toggle = (url: string) => setSelected((current) => current.includes(url) ? current.filter((entry) => entry !== url) : current.length < remaining ? [...current, url] : current);
  const remove = async (file: MediaFile) => {
    if (!window.confirm(`Delete ${file.filename} from the Media Gallery? Listings that use it will show a missing image.`)) return;
    try { await api(`media/${file.id}`, { method: 'DELETE' }); setFiles((current) => (current ?? []).filter((entry) => entry.id !== file.id)); setSelected((current) => current.filter((url) => url !== file.url)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to delete.'); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="media-picker-title" className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-xl outline-none">
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <h2 id="media-picker-title" className="font-serif text-lg font-bold text-[#0a1628]">Media Gallery</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {!files && <p className="p-6 text-center text-sm text-slate-400">Loading…</p>}
          {files && !options.length && <p className="p-6 text-center text-sm text-slate-400">No other images yet. Use “Upload images” to add some.</p>}
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {options.map((url) => {
              const file = files?.find((entry) => entry.url === url);
              const isSelected = selected.includes(url);
              return (
                <div key={url} className={`group relative overflow-hidden rounded-lg border-2 ${isSelected ? 'border-[#c9a84c]' : 'border-transparent'}`}>
                  <button type="button" onClick={() => toggle(url)} aria-pressed={isSelected} aria-label={`Select ${file?.filename ?? url}`} className="block w-full">
                    <img src={url} alt="" loading="lazy" className="h-24 w-full bg-slate-100 object-cover" />
                  </button>
                  {isSelected && <span className="absolute left-1 top-1 rounded-full bg-[#c9a84c] px-2 text-xs font-bold text-white">{selected.indexOf(url) + 1}</span>}
                  {file && <button type="button" onClick={() => void remove(file)} aria-label={`Delete ${file.filename}`} className="absolute right-1 top-1 rounded bg-white/90 p-1 text-red-600 opacity-0 transition group-hover:opacity-100 focus:opacity-100"><Trash2 size={13} /></button>}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 p-4">
          <span className="text-sm text-slate-500">{selected.length} selected · {remaining} more allowed</span>
          <button type="button" disabled={!selected.length} onClick={() => { onPick(selected); onClose(); }} className="rounded-lg bg-[#c9a84c] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Add selected</button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ Gallery field */

interface GalleryFieldProps {
  label: string;
  help?: string;
  images: string[];
  max: number;
  onChange: (images: string[]) => void;
  /** When given, each image can be ticked for the listing carousel. */
  carousel?: { selected: string[]; max: number; onChange: (selected: string[]) => void };
}

/** Upload, pick, reorder and remove images. The first image is the cover. */
export const GalleryField: React.FC<GalleryFieldProps> = ({ label, help, images, max, onChange, carousel }) => {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [uploading, setUploading] = useState('');
  const [problem, setProblem] = useState('');
  const [picking, setPicking] = useState(false);
  const [link, setLink] = useState('');
  const remaining = max - images.length;

  const setImages = (next: string[]) => {
    onChange(next);
    if (carousel) carousel.onChange(carousel.selected.filter((url) => next.includes(url)));
  };
  const add = (urls: string[]) => setImages([...images, ...urls.filter((url) => !images.includes(url))].slice(0, max));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const makeCover = (index: number) => onChange([images[index], ...images.filter((_, position) => position !== index)]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setProblem('');
    const chosen = Array.from(files);
    if (chosen.length > remaining) setProblem(`Only ${remaining} more image${remaining === 1 ? '' : 's'} can be added (maximum ${max}). The first ${remaining} were uploaded.`);
    const uploaded: string[] = [];
    for (const [index, file] of chosen.slice(0, Math.max(0, remaining)).entries()) {
      setUploading(`Optimising and uploading ${index + 1} of ${Math.min(chosen.length, remaining)}…`);
      try {
        const image = await optimiseImage(file);
        const result = await api<{ url: string }>('media', { method: 'POST', body: JSON.stringify({ filename: file.name, ...image }) });
        uploaded.push(result.url);
      } catch (reason) {
        setProblem(reason instanceof Error ? reason.message : `${file.name} could not be uploaded.`);
      }
    }
    setUploading('');
    if (uploaded.length) add(uploaded);
    if (input.current) input.current.value = '';
  };

  const addLink = () => {
    const url = link.trim();
    if (!/^https:\/\/\S+$/.test(url)) { setProblem('Image links must start with https://'); return; }
    setProblem('');
    add([url]);
    setLink('');
  };

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className={`text-xs font-semibold ${remaining ? 'text-slate-500' : 'text-amber-700'}`}>{images.length} / {max}{carousel ? ` · carousel ${carousel.selected.length} / ${carousel.max}` : ''}</span>
      </div>
      {help && <p className="mb-2 text-xs text-slate-400">{help}</p>}
      {images.length > 0 && (
        <ol className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {images.map((url, index) => {
            const inCarousel = carousel?.selected.includes(url) ?? false;
            const carouselFull = carousel ? carousel.selected.length >= carousel.max : false;
            return (
              <li key={url} className={`overflow-hidden rounded-lg border bg-white ${index === 0 ? 'border-[#c9a84c] ring-2 ring-[#c9a84c]/20' : 'border-slate-200'}`}>
                <div className="relative">
                  <img src={url} alt="" loading="lazy" className="h-24 w-full bg-slate-100 object-cover" onError={(event) => { event.currentTarget.style.opacity = '0.2'; }} />
                  {index === 0 && <span className="absolute left-1 top-1 flex items-center gap-1 rounded bg-[#c9a84c] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white"><Star size={10} /> Cover</span>}
                </div>
                <div className="flex items-center justify-between gap-1 p-1.5">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move image ${index + 1} earlier`} className="rounded bg-slate-100 p-1 text-slate-600 disabled:opacity-30"><ArrowLeft size={13} /></button>
                    <button type="button" onClick={() => move(index, 1)} disabled={index === images.length - 1} aria-label={`Move image ${index + 1} later`} className="rounded bg-slate-100 p-1 text-slate-600 disabled:opacity-30"><ArrowRight size={13} /></button>
                    {index > 0 && <button type="button" onClick={() => makeCover(index)} aria-label={`Make image ${index + 1} the cover`} title="Make cover" className="rounded bg-slate-100 p-1 text-slate-600"><Star size={13} /></button>}
                  </div>
                  <button type="button" onClick={() => setImages(images.filter((entry) => entry !== url))} aria-label={`Remove image ${index + 1}`} className="rounded bg-red-50 p-1 text-red-600"><Trash2 size={13} /></button>
                </div>
                {carousel && (
                  <label className={`flex items-center gap-1.5 border-t border-slate-100 px-2 py-1.5 text-[11px] ${!inCarousel && carouselFull ? 'text-slate-300' : 'text-slate-600'}`}>
                    <input type="checkbox" checked={inCarousel} disabled={!inCarousel && carouselFull}
                      onChange={(event) => carousel.onChange(event.target.checked ? images.filter((entry) => entry === url || carousel.selected.includes(entry)) : carousel.selected.filter((entry) => entry !== url))} />
                    Show in carousel
                  </label>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {carousel && images.length > 0 && !carousel.selected.length && <p className="mb-2 text-xs text-slate-400">No carousel images ticked: the card shows the first {Math.min(carousel.max, images.length)} images.</p>}
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept={ACCEPTED.join(',')} multiple className="sr-only" id={inputId} onChange={(event) => void upload(event.target.files)} disabled={!remaining || Boolean(uploading)} />
        <label htmlFor={inputId} className={`flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0a1628] px-3 py-2 text-xs font-semibold text-white ${!remaining || uploading ? 'pointer-events-none opacity-50' : ''}`}>
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Upload images
        </label>
        <button type="button" onClick={() => setPicking(true)} disabled={!remaining} className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"><Images size={14} /> Choose from Media Gallery</button>
      </div>
      <div className="mt-2 flex gap-2">
        <input className={`${inputClass} py-2 text-xs`} value={link} placeholder="Or paste an image link (https://…)" aria-label="Image link" disabled={!remaining}
          onChange={(event) => setLink(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addLink(); } }} />
        <button type="button" onClick={addLink} disabled={!remaining || !link.trim()} className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 disabled:opacity-50"><Link2 size={13} /> Add</button>
      </div>
      <p className="mt-1 text-[11px] text-slate-400">JPEG, PNG or WebP, at least 400 × 300 pixels. Images are resized and compressed automatically before upload.</p>
      {uploading && <p role="status" className="mt-2 text-xs text-slate-500">{uploading}</p>}
      {problem && <p role="alert" className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{problem}</p>}
      {picking && <MediaPicker remaining={remaining} chosen={images} onPick={add} onClose={() => setPicking(false)} />}
    </div>
  );
};

/* ------------------------------------------------------------------ Rooms field */

export const RoomsField: React.FC<{ label: string; rooms: Room[]; max: number; onChange: (rooms: Room[]) => void }> = ({ label, rooms, max, onChange }) => {
  const update = (index: number, patch: Partial<Room>) => onChange(rooms.map((room, position) => position === index ? { ...room, ...patch } : room));
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rooms.length) return;
    const next = [...rooms];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  return (
    <div>
      <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <div className="space-y-3">
        {rooms.map((room, index) => (
          <div key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Room category {index + 1}</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move room ${index + 1} up`} className="rounded bg-white p-1 text-slate-600 disabled:opacity-30"><ArrowLeft size={13} className="rotate-90" /></button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === rooms.length - 1} aria-label={`Move room ${index + 1} down`} className="rounded bg-white p-1 text-slate-600 disabled:opacity-30"><ArrowRight size={13} className="rotate-90" /></button>
                <button type="button" onClick={() => onChange(rooms.filter((_, position) => position !== index))} aria-label={`Remove room ${index + 1}`} className="rounded bg-red-50 p-1 text-red-600"><Trash2 size={13} /></button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input className={`${inputClass} sm:col-span-2`} placeholder="Room name, e.g. Deluxe Ocean View" aria-label={`Room ${index + 1} name`} value={room.name} onChange={(event) => update(index, { name: event.target.value })} />
              <input className={inputClass} placeholder="Beds, e.g. 1 king bed" aria-label={`Room ${index + 1} beds`} value={room.beds ?? ''} onChange={(event) => update(index, { beds: event.target.value })} />
              <input className={inputClass} type="number" min={1} placeholder="Max guests" aria-label={`Room ${index + 1} maximum guests`} value={room.guests ?? ''} onChange={(event) => update(index, { guests: event.target.value ? Number(event.target.value) : undefined })} />
              <input className={`${inputClass} sm:col-span-2`} placeholder="Size, e.g. 35 m²" aria-label={`Room ${index + 1} size`} value={room.size ?? ''} onChange={(event) => update(index, { size: event.target.value })} />
              <textarea className={`${inputClass} min-h-20 sm:col-span-2`} placeholder="Room details and in-room amenities" aria-label={`Room ${index + 1} details`} value={room.description ?? ''} onChange={(event) => update(index, { description: event.target.value })} />
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...rooms, { name: '' }])} disabled={rooms.length >= max} className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"><Plus size={14} /> Add room category</button>
    </div>
  );
};
