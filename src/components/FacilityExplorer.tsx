import { useMemo, useState } from 'react';
import { ArrowRight, LayoutGrid, List, Search, X } from 'lucide-react';
import { CLUBHOUSE_FLOORS } from '../data/communityData';
import { FacilityCategory, type Facility } from '../types/clubhouse';
import { filterFacilities } from '../utils/facilityLogic';
import { AmenityVisual } from './AmenityVisual';
import { OperatingHoursBlock } from './OperatingHoursBlock';

interface FacilityExplorerProps {
  facilities: Facility[];
  initialFloorFilter?: number | 'all';
  onSelectFacility: (facilityId: string) => void;
}

const CATEGORIES = Object.values(FacilityCategory);

export function FacilityExplorer({
  facilities,
  initialFloorFilter = 'all',
  onSelectFacility,
}: FacilityExplorerProps) {
  const [floor, setFloor] = useState<number | 'all'>(initialFloorFilter);
  const [category, setCategory] = useState<FacilityCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookableOnly, setBookableOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filtered = useMemo(
    () =>
      filterFacilities(facilities, {
        floor,
        category,
        searchQuery,
        bookableOnly,
      }),
    [facilities, floor, category, searchQuery, bookableOnly],
  );

  const hasActiveFilters =
    floor !== 'all' || category !== 'all' || searchQuery.trim().length > 0 || bookableOnly;

  const resetFilters = () => {
    setFloor('all');
    setCategory('all');
    setSearchQuery('');
    setBookableOnly(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#64748B]">
            Clubhouse Inventory · 5 Floors · {facilities.length} Documented Spaces
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#091220]">
            Facility Explorer
          </h1>
        </div>
        <div
          className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white p-1 self-start sm:self-auto"
          role="group"
          aria-label="View layout"
        >
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-[#091220] text-white'
                : 'text-[#475569] hover:text-[#091220]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-[#091220] text-white'
                : 'text-[#475569] hover:text-[#091220]'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <label htmlFor="facility-search" className="sr-only">
              Search facilities
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              id="facility-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, sport, wing, or floor (e.g. Badminton, Rooftop)..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-9 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#091220]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Category Dropdown */}
          <div className="sm:w-52 shrink-0">
            <label htmlFor="facility-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="facility-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as FacilityCategory | 'all')}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Bookable Filter Toggle */}
          <label className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#334155] cursor-pointer hover:bg-[#F6F8FB] whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={bookableOnly}
              onChange={(e) => setBookableOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#94A3B8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span>Reservable only</span>
          </label>
        </div>

        {/* Segmented Floor Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFF3F8] p-1"
            role="group"
            aria-label="Filter by clubhouse floor"
          >
            <button
              type="button"
              onClick={() => setFloor('all')}
              aria-pressed={floor === 'all'}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                floor === 'all'
                  ? 'bg-white text-[#091220] shadow-xs'
                  : 'text-[#475569] hover:text-[#091220]'
              }`}
            >
              All Floors
            </button>
            {CLUBHOUSE_FLOORS.map((f) => (
              <button
                key={f.floor}
                type="button"
                onClick={() => setFloor(f.floor)}
                aria-pressed={floor === f.floor}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  floor === f.floor
                    ? 'bg-white text-[#091220] shadow-xs'
                    : 'text-[#475569] hover:text-[#091220]'
                }`}
              >
                Floor {f.floor}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#64748B]">
            <span className="tabular-nums">
              Showing {filtered.length} of {facilities.length} spaces
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Results Area */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white px-6 py-16 text-center">
          <p className="font-display text-base font-semibold text-[#091220]">
            No facilities match the selected filters
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Try clearing your search term or selecting a different clubhouse floor.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162944] transition-colors"
          >
            Reset all filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div
          data-testid="facility-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
        >
          {filtered.map((facility) => (
            <button
              key={facility.id}
              type="button"
              onClick={() => onSelectFacility(facility.id)}
              className="group text-left rounded-xl border border-[#E2E8F0] bg-white overflow-hidden flex flex-col h-full transition-colors hover:border-[#94A3B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <AmenityVisual facility={facility} aspectClass="aspect-[4/3]" />
              <div className="flex-1 flex flex-col p-5">
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <span className="font-mono text-[#1D4ED8]">Floor {facility.floor}</span>
                  <span aria-hidden="true">·</span>
                  <span>{facility.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Max {facility.capacity}</span>
                </div>
                <h2 className="mt-2 font-display text-base font-semibold text-[#091220] group-hover:text-[#1D4ED8] transition-colors">
                  {facility.name}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569] line-clamp-2 flex-1">
                  {facility.description}
                </p>
                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-end justify-between gap-3 text-xs">
                  <OperatingHoursBlock facility={facility} variant="card" />
                  <span className="inline-flex items-center gap-1 font-medium text-[#091220] group-hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0">
                    <span>{facility.isBookable ? 'View details' : 'Access info'}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[#64748B]">
                  <th className="py-3 px-5 font-medium">Facility</th>
                  <th className="py-3 px-4 font-medium">Floor & Wing</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Hours</th>
                  <th className="py-3 px-4 font-medium text-right">Capacity</th>
                  <th className="py-3 px-5 font-medium text-right">Booking Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((facility) => (
                  <tr
                    key={facility.id}
                    className="hover:bg-[#F8FAFC] transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => onSelectFacility(facility.id)}
                        className="font-semibold text-[#091220] hover:text-[#1D4ED8] text-left"
                      >
                        {facility.name}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                      Floor {facility.floor} · {facility.wing}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">
                      {facility.category}
                    </td>
                    <td className="py-3.5 px-4">
                      <OperatingHoursBlock facility={facility} variant="table" />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#334155] tabular-nums">
                      {facility.capacity}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap text-[#475569]">
                      {!facility.isBookable
                        ? 'Shared / Admin'
                        : facility.requiresApproval
                          ? 'Manager approval'
                          : 'Direct reservation'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
