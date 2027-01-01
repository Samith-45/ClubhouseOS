import { useState } from 'react';
import { getAmenityImage } from '../data/amenityImages';
import type { Facility } from '../types/clubhouse';

interface AmenityVisualProps {
  facility: Facility;
  className?: string;
  aspectClass?: string;
}

/**
 * Displays the facility's verified photograph from the centralized image map
 * with strict object-cover framing and zero overlaid text. Spaces without a
 * dedicated photograph yet render a clean editorial architectural placard
 * rather than substituting an unrelated photo or generic schematic diagram.
 */
export function AmenityVisual({
  facility,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: AmenityVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const mappedAsset = getAmenityImage(facility.id);
  const resolvedSrc = mappedAsset?.src ?? facility.imageUrl;
  const resolvedAlt = mappedAsset?.alt ?? facility.imageAlt ?? facility.name;

  if (resolvedSrc && !imgFailed) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#0F1D32] ${aspectClass} ${className}`}>
        <img
          src={resolvedSrc}
          alt={resolvedAlt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#0F1D32] text-[#E2E8F0] flex flex-col justify-between p-5 ${aspectClass} ${className}`}
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-[#93C5FD]">
        <span>Floor {facility.floor}</span>
        <span>{facility.category}</span>
      </div>
      <div className="space-y-1.5">
        <p className="font-display text-lg font-semibold leading-snug text-white">
          {facility.shortName}
        </p>
        <p className="text-xs text-[#94A3B8] leading-relaxed">
          {facility.wing} · Dedicated photography pending
        </p>
      </div>
    </div>
  );
}
