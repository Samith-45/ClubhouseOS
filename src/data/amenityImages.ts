export interface AmenityImageAsset {
  src: string;
  alt: string;
}

export const HERO_COMMUNITY_IMAGE: AmenityImageAsset = {
  src: '/src/assets/images/hero_clubhouse_exterior_1798727663336.jpg',
  alt: 'Five-floor residential clubhouse framed by landscaped courtyard and contemporary towers at twilight',
};

/**
 * Centralized single source of truth mapping each facility ID strictly to its own
 * verified photograph. Secondary spaces awaiting dedicated photography in the next
 * batch are intentionally omitted here so no unrelated image is ever reused.
 */
export const AMENITY_IMAGE_MAP: Readonly<Record<string, AmenityImageAsset>> = {
  'badminton-court': {
    src: '/src/assets/images/amenity_badminton_court_1798727665531.jpg',
    alt: 'Indoor maple hardwood badminton court on Floor 1 with acoustic timber ceiling',
  },
  'banquet-hall-f1': {
    src: '/src/assets/images/amenity_banquet_hall_1798727666705.jpg',
    alt: 'Walnut-paneled Grand Banquet Hall on Floor 1 with round dining tables and navy chairs',
  },
  'squash-court': {
    src: '/src/assets/images/amenity_squash_court_1798728592846.jpg',
    alt: 'Glass-backed indoor squash court on Floor 1 with maple flooring and crisp court lines',
  },
  'table-tennis': {
    src: '/src/assets/images/amenity_table_tennis_1798728591532.jpg',
    alt: 'Dedicated indoor table tennis room on Floor 2 with navy table and fluted glass partition',
  },
  billiards: {
    src: '/src/assets/images/amenity_recreation_lounge_1798727666805.jpg',
    alt: 'Slate-bed billiards table inside the Floor 2 recreation lounge with navy acoustic walls',
  },
  foosball: {
    src: '/assets/aistudio/image_05acd2bd.png',
    alt: 'Walnut foosball table inside the sunlit Floor 2 games alcove overlooking courtyard greenery',
  },
  carrom: {
    src: '/src/assets/images/amenity_carrom_board_1798728593505.jpg',
    alt: 'Polished wooden carrom board inside the Floor 2 board games nook',
  },
  chess: {
    src: '/src/assets/images/amenity_chess_lounge_1798728593278.jpg',
    alt: 'Quiet inlaid walnut chess table with Staunton pieces and navy armchairs on Floor 2',
  },
  gym: {
    src: '/src/assets/images/amenity_gym_wellness_1798727665635.jpg',
    alt: 'Daylit Floor 3 residential gym with strength equipment, cardio machines, and turf strip',
  },
  'yoga-room': {
    src: '/src/assets/images/amenity_yoga_studio_1798728592183.jpg',
    alt: 'Minimalist Floor 3 yoga room with oak timber flooring, rolled mats, and natural daylight',
  },
  'swimming-pool': {
    src: '/src/assets/images/amenity_swimming_pool_1798727665602.jpg',
    alt: 'Fifth-floor rooftop infinity swimming pool overlooking the skyline at golden hour',
  },
  'party-lawn': {
    src: '/src/assets/images/amenity_party_lawn_1798728592138.jpg',
    alt: 'Landscaped rooftop party lawn terrace on Floor 5 with stone walkways and warm bollard lighting',
  },
};

export function getAmenityImage(facilityId: string): AmenityImageAsset | undefined {
  return AMENITY_IMAGE_MAP[facilityId];
}
