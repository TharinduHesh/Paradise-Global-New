import React, { useRef } from 'react';
import { X } from 'lucide-react';
import HospitalityCard from '../hospitality/HospitalityCard';
import HospitalityDetailsView from '../hospitality/HospitalityDetailsView';
import PropertyCard from '../properties/PropertyCard';
import { viewHospitality } from '../../lib/hospitality';
import { useDialogFocus } from '../../lib/useDialogFocus';
import type { Property } from '../../types';

/** Shows an unsaved listing the way visitors will see it: the listing card and, for hospitality, the details page. */
const ListingPreview: React.FC<{ type: string; title: string; slug: string; data: Record<string, unknown>; onClose: () => void }> = ({ type, title, slug, data, onClose }) => {
  const dialog = useRef<HTMLDivElement>(null);
  useDialogFocus(dialog, true, onClose);
  const hospitality = type === 'hospitality' ? viewHospitality({ id: 'preview', slug, title, data }) : null;
  const property = type === 'property' ? { ...data, id: 'preview', slug, name: title } as unknown as Property : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="listing-preview-title" className="mx-auto max-w-6xl rounded-xl bg-beige-50 shadow-xl outline-none">
        <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-xl border-b border-slate-200 bg-white p-4">
          <div>
            <h2 id="listing-preview-title" className="font-serif text-lg font-bold text-[#0a1628]">Preview</h2>
            <p className="text-xs text-slate-500">How this listing will look on the website. Links are disabled in the preview. Nothing has been saved yet.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close preview" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="space-y-10 p-6">
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">Listing card</h3>
            <div className={hospitality ? '' : 'max-w-sm'}>
              {hospitality && <HospitalityCard listing={hospitality} preview />}
              {property && <div className="pointer-events-none"><PropertyCard property={property} /></div>}
            </div>
          </section>
          {hospitality && (
            <section>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">Details page</h3>
              <HospitalityDetailsView listing={hospitality} preview />
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListingPreview;
