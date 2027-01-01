import { ArrowRight } from 'lucide-react';
import { CLUBHOUSE_FLOORS, RESIDENTIAL_BLOCKS } from '../data/communityData';
import type { Facility } from '../types/clubhouse';
import { groupFacilitiesByFloor } from '../utils/facilityLogic';
import { OperatingHoursBlock } from './OperatingHoursBlock';

interface FloorDirectoryPageProps {
  facilities: Facility[];
  onSelectFacility: (facilityId: string) => void;
}

export function FloorDirectoryPage({ facilities, onSelectFacility }: FloorDirectoryPageProps) {
  const floorStack = groupFacilitiesByFloor(facilities, 'desc');

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-mono text-[#64748B]">
          Spatial Architecture · Vertical Cross-Section
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
          Floor Directory
        </h1>
        <p className="mt-2 text-sm text-[#475569] max-w-2xl">
          Complete layout of the five-floor central clubhouse alongside the three twelve-floor
          residential blocks (A, B, and C). Select any room to open specifications and rules.
        </p>
      </div>

      {/* Residential Blocks Context */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {RESIDENTIAL_BLOCKS.map((block) => (
          <div
            key={block.id}
            className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#091220]">
                  {block.name}
                </h2>
                <span className="font-mono text-xs text-[#1D4ED8] tabular-nums">
                  {block.floors} floors
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#475569]">{block.wingNote}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B] tabular-nums">
              <span>{block.apartmentsPerFloor} flats / floor</span>
              <span>{block.totalUnits} total units (demo)</span>
            </div>
          </div>
        ))}
      </section>

      {/* Vertical 5-Floor Clubhouse Stack */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden divide-y divide-[#E2E8F0]">
        <div className="bg-[#091220] px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold">
              Central Clubhouse Elevation Stack (Roof to Ground)
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              15 facilities across 5 dedicated levels
            </p>
          </div>
          <span className="font-mono text-xs text-[#93C5FD]">F5 → F1</span>
        </div>

        {floorStack.map(({ floor, items }) => {
          const meta = CLUBHOUSE_FLOORS.find((f) => f.floor === floor)!;
          return (
            <div
              key={floor}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 px-6 py-6 items-start"
            >
              <div className="lg:col-span-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-[#1D4ED8] font-medium">Level 0{floor}</span>
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  <span className="text-[#64748B] tabular-nums">{meta.accessHours}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#091220]">
                  {meta.theme}
                </h3>
                <p className="text-xs leading-relaxed text-[#475569]">{meta.summary}</p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {items.map((facility) => (
                  <button
                    key={facility.id}
                    type="button"
                    onClick={() => onSelectFacility(facility.id)}
                    className="group text-left rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] p-4 hover:bg-white hover:border-[#94A3B8] transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div>
                        <p className="text-[11px] font-mono text-[#64748B]">
                          {facility.category}
                        </p>
                        <p className="mt-1 font-display text-sm font-semibold text-[#091220] group-hover:text-[#1D4ED8] transition-colors">
                          {facility.name}
                        </p>
                      </div>
                      <OperatingHoursBlock facility={facility} variant="card" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums pt-2 border-t border-[#E2E8F0]">
                      <span>Max {facility.capacity}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[#94A3B8] group-hover:text-[#1D4ED8] transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
