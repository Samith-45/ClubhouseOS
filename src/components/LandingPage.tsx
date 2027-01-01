import { useState } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import {
  CLUBHOUSE_FLOORS,
  RESIDENTIAL_BLOCKS,
} from '../data/communityData';
import {
  CLUBHOUSE_PHILOSOPHY_PILLARS,
  COMMUNITY_PROFILE,
  CONFIGURABLE_TIMELINE,
  SPORTS_HISTORY,
  WELLNESS_AUDIENCES,
  WELLNESS_BENEFITS,
} from '../data/communityContent';
import { HERO_COMMUNITY_IMAGE } from '../data/amenityImages';
import { AppRoute, type Facility } from '../types/clubhouse';
import { groupFacilitiesByFloor } from '../utils/facilityLogic';
import { AmenityVisual } from './AmenityVisual';
import { OperatingHoursBlock } from './OperatingHoursBlock';

interface LandingPageProps {
  facilities: Facility[];
  onEnterWorkspace: (route?: AppRoute, facilityId?: string) => void;
}

export function LandingPage({ facilities, onEnterWorkspace }: LandingPageProps) {
  const [activeFloor, setActiveFloor] = useState<number>(1);
  const [activeAudienceId, setActiveAudienceId] = useState<'youth' | 'professionals' | 'seniors'>('professionals');
  const [activeSportId, setActiveSportId] = useState<string>(SPORTS_HISTORY[0].id);
  const [heroImgError, setHeroImgError] = useState(false);

  const floorGroups = groupFacilitiesByFloor(facilities, 'asc');
  const currentFloorMeta = CLUBHOUSE_FLOORS.find((f) => f.floor === activeFloor)!;
  const currentFloorFacilities = facilities.filter((f) => f.floor === activeFloor);
  const activeAudience = WELLNESS_AUDIENCES.find((a) => a.id === activeAudienceId)!;
  const activeSport = SPORTS_HISTORY.find((s) => s.id === activeSportId)!;
  const activeSportFacility = facilities.find((f) => f.id === activeSport.facilityId);

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F172A]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-6">
          <a
            href="#hero"
            className="font-display text-lg font-bold tracking-tight text-[#091220] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
          >
            ClubhouseOS
          </a>

          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
          >
            <a href="#community" className="hover:text-[#091220] transition-colors whitespace-nowrap shrink-0">
              Community
            </a>
            <a href="#wellness" className="hover:text-[#091220] transition-colors whitespace-nowrap shrink-0">
              Wellness
            </a>
            <a href="#sports" className="hover:text-[#091220] transition-colors whitespace-nowrap shrink-0">
              Sports
            </a>
            <a href="#clubhouse" className="hover:text-[#091220] transition-colors whitespace-nowrap shrink-0">
              Clubhouse
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onEnterWorkspace(AppRoute.Login)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#091220] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162944] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <span>Sign In</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION A: Full-Width Architectural Hero */}
        <section id="hero" className="relative bg-[#091220] text-white overflow-hidden">
          <div className="absolute inset-0">
            {!heroImgError ? (
              <img
                src={HERO_COMMUNITY_IMAGE.src}
                alt={HERO_COMMUNITY_IMAGE.alt}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-r from-[#091220]/90 via-[#091220]/65 to-[#091220]/30" />
          </div>

          <div className="relative mx-auto max-w-[1280px] px-6 py-24 sm:py-32 lg:py-36">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#93C5FD] mb-4">
                {COMMUNITY_PROFILE.name}
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)', textWrap: 'balance' }}
              >
                {COMMUNITY_PROFILE.heroHeadline}
              </h1>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#E2E8F0] max-w-[54ch]">
                {COMMUNITY_PROFILE.heroSubtitle}
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <a
                  href="#clubhouse"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Explore Our Clubhouse</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace(AppRoute.Login)}
                  className="inline-flex items-center rounded-lg border border-white/30 bg-[#091220]/45 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION B: Our Community and Its History */}
        <section id="community" className="border-b border-[#E2E8F0] bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-6 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs text-[#1D4ED8]">Our Community</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091220]">
                  {COMMUNITY_PROFILE.name}
                </h2>
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#475569]">
                  {COMMUNITY_PROFILE.clubhouseLocationNote}
                </p>
                <p className="mt-4 text-xs leading-relaxed text-[#64748B]">
                  {COMMUNITY_PROFILE.historyIntroNote}
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
                {RESIDENTIAL_BLOCKS.map((block) => (
                  <div
                    key={block.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] p-5 flex flex-col justify-between"
                  >
                    <div>
                      <p className="font-mono text-xs text-[#1D4ED8]">{block.floors} Floors</p>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-[#091220]">
                        {block.name}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                        {block.wingNote}
                      </p>
                    </div>
                  </div>
                ))}
                <div className="sm:col-span-3 rounded-xl border border-[#E2E8F0] bg-[#091220] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[#93C5FD]">Central Amenity Spine</p>
                    <h3 className="mt-1 font-display text-lg font-bold">
                      Dedicated Five-Floor Clubhouse
                    </h3>
                    <p className="mt-1 text-xs text-[#CBD5E1]">
                      Positioned after Block B and beside Block C · 15 documented community spaces
                    </p>
                  </div>
                  <a
                    href="#clubhouse"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Browse all floors</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Configurable Community Timeline */}
            <div className="pt-8 border-t border-[#E2E8F0]">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
                <h3 className="font-display text-lg font-semibold text-[#091220]">
                  Community Story & Configurable Milestones
                </h3>
                <p className="text-xs text-[#64748B]">
                  Editable timeline fields awaiting verified administrator entries
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {CONFIGURABLE_TIMELINE.map((milestone, idx) => (
                  <article
                    key={milestone.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#1D4ED8]">0{idx + 1} · {milestone.label}</span>
                      <span className="text-[#64748B]">
                        {milestone.editableStatus === 'Verified Structure' ? 'Confirmed' : 'Editable'}
                      </span>
                    </div>
                    <h4 className="font-display text-sm font-semibold text-[#091220]">
                      {milestone.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-[#475569]">
                      {milestone.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION C: The Clubhouse Philosophy */}
        <section className="mx-auto max-w-[1280px] px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs text-[#1D4ED8]">Clubhouse Philosophy</p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091220]">
                A Space Designed for a Healthier, More Connected Life.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#475569]">
                Modern residential life often drifts indoors behind separate screens. The five-floor
                clubhouse at Subhishi Polam offers an accessible shared alternative where balancing
                digital consumption with real-world movement, conversation, and leisure becomes part
                of the weekly rhythm.
              </p>
            </div>
            <div className="lg:col-span-7 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
              {CLUBHOUSE_PHILOSOPHY_PILLARS.map((pillar, i) => (
                <div key={pillar} className="px-6 py-4 flex items-center gap-4">
                  <span className="font-mono text-xs text-[#1D4ED8] tabular-nums shrink-0">
                    0{i + 1}
                  </span>
                  <p className="text-sm font-medium text-[#091220]">{pillar}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION D: Wellness & Reduced Screen Time */}
        <section id="wellness" className="bg-[#091220] text-[#F1F5F9] py-16 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-6 space-y-14">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#93C5FD]">Wellness & Offline Living</p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Less Scrolling. More Living.
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                Practical shared spaces make it easier to trade passive screen habits for movement,
                focus, quiet reflection, and everyday conversation. Recreational facilities are
                intended to support general well-being rather than replace professional medical care.
              </p>
            </div>

            {/* 7 Wellness Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#1E3352] border border-[#1E3352] rounded-xl overflow-hidden">
              {WELLNESS_BENEFITS.map((benefit, idx) => (
                <article
                  key={benefit.id}
                  className={`bg-[#0F1D32] p-6 ${idx === 0 ? 'lg:col-span-2' : ''}`}
                >
                  <p className="font-mono text-xs text-[#93C5FD]">0{idx + 1}</p>
                  <h3 className="mt-2 font-display text-base font-semibold text-white">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                    {benefit.description}
                  </p>
                </article>
              ))}
            </div>

            {/* Interactive Life-Stage Wellness Showcase */}
            <div className="rounded-xl border border-[#1E3352] bg-[#0F1D32] p-6 lg:p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1E3352] pb-5">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Designed for every generation in the community
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    Select a resident group to explore relevant offline clubhouse routines
                  </p>
                </div>
                <div
                  className="inline-flex flex-wrap gap-1 rounded-lg bg-[#091220] p-1"
                  role="group"
                  aria-label="Select resident wellness group"
                >
                  {WELLNESS_AUDIENCES.map((aud) => (
                    <button
                      key={aud.id}
                      type="button"
                      onClick={() => setActiveAudienceId(aud.id)}
                      aria-pressed={activeAudienceId === aud.id}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        activeAudienceId === aud.id
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {aud.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-3">
                  <h4 className="font-display text-xl font-bold text-white">
                    {activeAudience.headline}
                  </h4>
                  <ul className="space-y-2.5 text-sm text-[#CBD5E1]">
                    {activeAudience.points.map((point) => (
                      <li key={point} className="leading-relaxed">
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="lg:col-span-5 grid grid-cols-1 gap-3">
                  <p className="font-mono text-xs text-[#93C5FD]">Suggested clubhouse spaces</p>
                  {activeAudience.recommendedFacilities.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => onEnterWorkspace(AppRoute.FacilityDetail, rec.id)}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#233B5E] bg-[#091220] px-4 py-3 text-left text-sm text-white hover:border-[#60A5FA] transition-colors"
                    >
                      <div>
                        <p className="font-medium">{rec.name}</p>
                        <p className="font-mono text-[11px] text-[#94A3B8]">Floor {rec.floor}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#93C5FD] shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION E: Sports & Their History */}
        <section id="sports" className="border-b border-[#E2E8F0] bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-6 space-y-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-[#1D4ED8]">Heritage & Practice</p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091220]">
                Sports, games, and wellness traditions
              </h2>
              <p className="mt-2 text-sm text-[#475569]">
                Explore the origins, rules, skills, and community purpose behind all ten active and
                mindful disciplines offered at the clubhouse.
              </p>
            </div>

            {/* Horizontal scrollable selector for 10 disciplines */}
            <div
              className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-4"
              role="group"
              aria-label="Select sport or discipline"
            >
              {SPORTS_HISTORY.map((sport) => (
                <button
                  key={sport.id}
                  type="button"
                  onClick={() => setActiveSportId(sport.id)}
                  aria-pressed={activeSportId === sport.id}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeSportId === sport.id
                      ? 'bg-[#091220] text-white'
                      : 'bg-[#EFF3F8] text-[#334155] hover:bg-[#E2E8F0]'
                  }`}
                >
                  {sport.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#0F1D32]">
                {activeSportFacility ? (
                  <AmenityVisual
                    facility={activeSportFacility}
                    aspectClass="aspect-[4/3] lg:h-full lg:aspect-auto"
                  />
                ) : null}
              </div>

              <div className="lg:col-span-7 flex flex-col justify-between gap-6 rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] p-6 lg:p-8">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-2xl font-bold text-[#091220]">
                      {activeSport.name}
                    </h3>
                    <span className="font-mono text-xs text-[#1D4ED8]">
                      Clubhouse Floor {activeSport.floor}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs leading-relaxed text-[#334155]">
                    <div>
                      <h4 className="font-display text-xs font-semibold text-[#091220] mb-1">
                        Historical Background
                      </h4>
                      <p>{activeSport.historicalBackground}</p>
                    </div>
                    <div>
                      <h4 className="font-display text-xs font-semibold text-[#091220] mb-1">
                        Origins & Development
                      </h4>
                      <p>{activeSport.originsAndDevelopment}</p>
                    </div>
                    <div>
                      <h4 className="font-display text-xs font-semibold text-[#091220] mb-1">
                        How It Is Played
                      </h4>
                      <p>{activeSport.howItIsPlayed}</p>
                    </div>
                    <div>
                      <h4 className="font-display text-xs font-semibold text-[#091220] mb-1">
                        Physical or Cognitive Benefits
                      </h4>
                      <p>{activeSport.benefits}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0]">
                    <p className="text-xs font-semibold text-[#091220]">
                      Skills developed
                    </p>
                    <p className="mt-1 text-xs text-[#475569]">
                      {activeSport.skillsDeveloped.join(' · ')}
                    </p>
                  </div>

                  <p className="text-xs text-[#475569] leading-relaxed">
                    <span className="font-semibold text-[#091220]">Why it belongs here: </span>
                    {activeSport.whyClubhouseProvides}
                  </p>
                  {activeSportFacility ? (
                    <OperatingHoursBlock facility={activeSportFacility} variant="detail" showMiddayNote />
                  ) : null}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace(AppRoute.FacilityDetail, activeSport.facilityId)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#091220] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#162944] transition-colors"
                  >
                    <span>Explore {activeSport.name} Facility</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION F: Interactive 5-Floor Clubhouse Explorer */}
        <section id="clubhouse" className="mx-auto max-w-[1280px] px-6 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-xs text-[#1D4ED8]">Five-Floor Directory</p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091220]">
                Explore every floor of the clubhouse
              </h2>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Operating hours and capacity figures represent configurable demonstration values until confirmed.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorkspace(AppRoute.Facilities)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
            >
              <span>Open full explorer</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className="flex flex-wrap gap-2 mb-8"
            role="group"
            aria-label="Select clubhouse floor"
          >
            {floorGroups.map(({ floor, items }) => (
              <button
                key={floor}
                type="button"
                onClick={() => setActiveFloor(floor)}
                aria-pressed={activeFloor === floor}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeFloor === floor
                    ? 'bg-[#091220] text-white'
                    : 'border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#EFF3F8]'
                }`}
              >
                Floor {floor} ({items.length})
              </button>
            ))}
          </div>

          <div className="mb-6 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#E2E8F0] pb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#091220]">
                {currentFloorMeta.label}: {currentFloorMeta.theme}
              </h3>
              <p className="mt-1 text-sm text-[#475569]">{currentFloorMeta.summary}</p>
            </div>
            <span className="font-mono text-xs text-[#64748B] sm:text-right sm:max-w-[340px]">
              {currentFloorMeta.accessHours} (configurable)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentFloorFacilities.map((facility) => (
              <button
                key={facility.id}
                type="button"
                onClick={() => onEnterWorkspace(AppRoute.FacilityDetail, facility.id)}
                className="group text-left rounded-xl border border-[#E2E8F0] bg-white overflow-hidden flex flex-col h-full transition-colors hover:border-[#94A3B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <AmenityVisual facility={facility} aspectClass="aspect-[4/3]" />
                <div className="flex-1 flex flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono text-[#1D4ED8]">Floor {facility.floor}</span>
                    <span aria-hidden="true">·</span>
                    <span>{facility.category}</span>
                  </div>
                  <h4 className="mt-1.5 font-display text-base font-semibold text-[#091220] group-hover:text-[#1D4ED8] transition-colors">
                    {facility.name}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569] flex-1 line-clamp-2">
                    {facility.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-end justify-between gap-3 text-xs text-[#475569]">
                    <OperatingHoursBlock facility={facility} variant="card" />
                    <span className="inline-flex items-center gap-1 font-medium text-[#091220] group-hover:text-[#1D4ED8] whitespace-nowrap shrink-0">
                      <span>View details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION G: Community Call to Action */}
        <section className="bg-[#091220] text-white py-16 lg:py-20">
          <div className="mx-auto max-w-[1280px] px-6 text-center space-y-6">
            <h2
              className="font-display font-bold tracking-tight text-white mx-auto max-w-2xl"
              style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
            >
              Your Community. Your Space. Your Lifestyle.
            </h2>
            <p className="text-sm sm:text-base text-[#CBD5E1] max-w-xl mx-auto leading-relaxed">
              Step into Subhishi Polam’s shared spaces for movement, quiet focus, celebrations, and
              everyday connection across Blocks A, B, and C.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onEnterWorkspace(AppRoute.Facilities)}
                className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
              >
                Explore the Clubhouse
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace(AppRoute.Login)}
                className="rounded-lg border border-white/25 bg-transparent px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Sign In to Book
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace(AppRoute.Register)}
                className="rounded-lg border border-white/25 bg-transparent px-5 py-2.5 text-sm font-semibold text-[#E2E8F0] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Become an Active Member
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex flex-col sm:flex-row max-w-[1280px] items-start sm:items-center justify-between gap-4 px-6 py-8 text-xs text-[#64748B]">
          <div>
            <span className="font-display font-bold text-[#091220]">ClubhouseOS</span>
            <span aria-hidden="true" className="mx-2 text-[#CBD5E1]">·</span>
            <span>{COMMUNITY_PROFILE.name}</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#community" className="hover:text-[#091220] transition-colors">Community</a>
            <a href="#wellness" className="hover:text-[#091220] transition-colors">Wellness</a>
            <a href="#sports" className="hover:text-[#091220] transition-colors">Sports</a>
            <button
              type="button"
              onClick={() => onEnterWorkspace(AppRoute.Login)}
              className="hover:text-[#091220] transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
