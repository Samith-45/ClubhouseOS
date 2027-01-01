export interface CommunityMilestone {
  id: string;
  label: string;
  title: string;
  description: string;
  editableStatus: 'Verified Structure' | 'Pending Admin Update';
}

export interface WellnessPillar {
  id: string;
  title: string;
  description: string;
}

export interface WellnessAudience {
  id: 'youth' | 'professionals' | 'seniors';
  label: string;
  headline: string;
  points: string[];
  recommendedFacilities: Array<{ id: string; name: string; floor: number }>;
}

export interface SportHistoryEntry {
  id: string;
  facilityId: string;
  name: string;
  floor: number;
  historicalBackground: string;
  originsAndDevelopment: string;
  howItIsPlayed: string;
  skillsDeveloped: string[];
  benefits: string;
  whyClubhouseProvides: string;
}

export const COMMUNITY_PROFILE = {
  name: 'Subhishi Polam Luxury Apartments',
  shortName: 'Subhishi Polam',
  platformName: 'ClubhouseOS',
  heroHeadline: 'More Than a Residence. A Community That Moves Together.',
  heroSubtitle:
    'Discover a lifestyle where recreation, wellness, meaningful connections and intelligent community management come together.',
  clubhouseLocationNote:
    'A dedicated five-floor clubhouse positioned after Block B and beside Block C, connecting all three twelve-floor residential towers.',
  historyIntroNote:
    'Historical records such as construction milestones, inauguration dates, and committee achievements are intentionally left blank until verified and published by community administrators.',
};

export const CONFIGURABLE_TIMELINE: CommunityMilestone[] = [
  {
    id: 'ms-1',
    label: 'Architecture',
    title: 'Three Twelve-Floor Residential Towers',
    description:
      'Block A, Block B, and Block C form the residential spine of Subhishi Polam Luxury Apartments, offering shared access to common courtyards and circulation.',
    editableStatus: 'Verified Structure',
  },
  {
    id: 'ms-2',
    label: 'Clubhouse Core',
    title: 'Five-Floor Central Amenity Pavilion',
    description:
      'Located after Block B and beside Block C, the clubhouse dedicates separate levels to indoor racquet sports, recreation and management, wellness and events, guest changing suites, and a rooftop pool and lawn.',
    editableStatus: 'Verified Structure',
  },
  {
    id: 'ms-3',
    label: 'Milestone Slot',
    title: 'Community Founding & Handover Record',
    description:
      'Configurable field reserved for administrator-verified founding dates, inaugural committee notes, and resident milestones once confirmed.',
    editableStatus: 'Pending Admin Update',
  },
  {
    id: 'ms-4',
    label: 'Milestone Slot',
    title: 'Verified Community Achievements',
    description:
      'Configurable field for documented inter-block sports fixtures, sustainability efforts, and annual community gatherings.',
    editableStatus: 'Pending Admin Update',
  },
];

export const CLUBHOUSE_PHILOSOPHY_PILLARS: string[] = [
  'Physical activity built into daily residential life',
  'Face-to-face social interaction across generations',
  'Unstructured recreation and restorative leisure',
  'Personal discipline, patience, and skill development',
  'Everyday mental well-being through balanced routines',
  'Consistent, sustainable lifestyle habits close to home',
  'Active community participation across Blocks A, B, and C',
];

export const WELLNESS_BENEFITS: WellnessPillar[] = [
  {
    id: 'movement',
    title: 'Everyday Physical Movement',
    description:
      'Regular physical movement through walking, swimming, gym routines, or court play can support general physical health and stamina.',
  },
  {
    id: 'focus',
    title: 'Concentration & Discipline',
    description:
      'Racquet sports and precision games encourage sustained concentration, hand-eye coordination, discipline, and strategic thinking.',
  },
  {
    id: 'mindfulness',
    title: 'Mindfulness & Stress Balance',
    description:
      'Yoga and quiet mindfulness practices can help residents step away from busy schedules and manage everyday stress calmly.',
  },
  {
    id: 'social',
    title: 'Face-to-Face Connection',
    description:
      'Shared indoor courts and lounge tables encourage natural face-to-face conversation with neighbors across age groups.',
  },
  {
    id: 'disconnect',
    title: 'Time Away from Screens',
    description:
      'Outdoor rooftop gatherings and active group games create inviting opportunities to disconnect from unnecessary screen use.',
  },
  {
    id: 'rest',
    title: 'Restorative Routines',
    description:
      'Consistent daytime or evening exercise can support healthier sleep routines and overall feelings of well-being.',
  },
  {
    id: 'cognitive',
    title: 'Cognitive Engagement',
    description:
      'Chess, billiards, and carrom offer calm, screen-free opportunities for memory, calculation, and tactical engagement.',
  },
];

export const WELLNESS_AUDIENCES: WellnessAudience[] = [
  {
    id: 'youth',
    label: 'Children & Teenagers',
    headline: 'Active play, confidence, and healthy offline habits',
    points: [
      'Encourage outdoor recreation on the rooftop lawn and active indoor courts.',
      'Promote face-to-face friendships and peer teamwork beyond screens.',
      'Balance digital entertainment with structured sports routines.',
      'Develop patience, sportsmanship, and everyday discipline through play.',
    ],
    recommendedFacilities: [
      { id: 'badminton-court', name: 'Badminton Court', floor: 1 },
      { id: 'table-tennis', name: 'Table Tennis', floor: 2 },
      { id: 'swimming-pool', name: 'Swimming Pool', floor: 5 },
    ],
  },
  {
    id: 'professionals',
    label: 'Working Professionals',
    headline: 'A dedicated transition between work screens and personal time',
    points: [
      'Encourage convenient morning or post-work movement without commuting.',
      'Provide calm, screen-free spaces to decompress after desk-heavy days.',
      'Support friendly evening doubles matches and casual recreation.',
      'Build lasting neighborhood connections with fellow residents.',
    ],
    recommendedFacilities: [
      { id: 'squash-court', name: 'Squash Court', floor: 1 },
      { id: 'gym', name: 'Gym', floor: 3 },
      { id: 'billiards', name: 'Billiards', floor: 2 },
    ],
  },
  {
    id: 'seniors',
    label: 'Senior Residents',
    headline: 'Low-impact engagement and daily social connection',
    points: [
      'Encourage comfortable, low-impact movement suited to individual pace.',
      'Promote regular participation in community clubs and conversation.',
      'Offer calm indoor environments for chess, carrom, and mindfulness.',
      'Foster supportive neighborly ties across all three towers.',
    ],
    recommendedFacilities: [
      { id: 'chess', name: 'Chess', floor: 2 },
      { id: 'carrom', name: 'Carrom', floor: 2 },
      { id: 'yoga-room', name: 'Yoga Room', floor: 3 },
    ],
  },
];

export const SPORTS_HISTORY: SportHistoryEntry[] = [
  {
    id: 'badminton',
    facilityId: 'badminton-court',
    name: 'Badminton',
    floor: 1,
    historicalBackground:
      'Modern badminton evolved from battledore and shuttlecock games played in Europe and Asia, later formalized with standardized rules as a competitive indoor racquet sport.',
    originsAndDevelopment:
      'The modern codified version emerged in British-ruled India under the name Poona before gaining international governing rules and widespread popularity across Asia and Europe.',
    howItIsPlayed:
      'Singles or doubles players rally a feathered or synthetic shuttlecock over a central net using lightweight racquets, aiming to land it cleanly within boundary lines.',
    skillsDeveloped: ['Agility & footwork', 'Reflex speed', 'Spatial anticipation', 'Doubles communication'],
    benefits:
      'Supports cardiovascular stamina, balance, quick lateral movement, and cooperative social play.',
    whyClubhouseProvides:
      'Its indoor acoustic court gives residents an all-weather, all-ages venue for friendly doubles rallies and evening exercise.',
  },
  {
    id: 'squash',
    facilityId: 'squash-court',
    name: 'Squash',
    floor: 1,
    historicalBackground:
      'Squash developed in English public schools from rackets games played in enclosed courtyards where a softer ball produced shorter, demanding rallies.',
    originsAndDevelopment:
      'As enclosed four-walled courts became standardized, squash grew into a respected international racquet sport prized for its compact footprint and continuous tempo.',
    howItIsPlayed:
      'Two players alternate striking a small rubber ball against the front wall above the tin line, using side and rear walls tactically while keeping the ball inside court markings.',
    skillsDeveloped: ['Tactical shot placement', 'Core endurance', 'Reaction timing', 'Mental composure'],
    benefits:
      'Delivers efficient aerobic conditioning and sharp concentration within a concise session.',
    whyClubhouseProvides:
      'Ideal for working professionals and enthusiasts looking for a focused, energetic workout in under an hour.',
  },
  {
    id: 'table-tennis',
    facilityId: 'table-tennis',
    name: 'Table Tennis',
    floor: 2,
    historicalBackground:
      'Table tennis originated as an indoor parlor adaptation of lawn tennis, played on dining tables with improvised paddles before specialized equipment was manufactured.',
    originsAndDevelopment:
      'Standardized tables, rubberized paddles, and international governance turned it into one of the world’s most accessible competitive and recreational sports.',
    howItIsPlayed:
      'Singles or pairs strike a lightweight hollow ball across a compact table divided by a low net, alternating serves and reading spin angles quickly.',
    skillsDeveloped: ['Hand-eye coordination', 'Spin recognition', 'Fine motor control', 'Quick decision making'],
    benefits:
      'Low-impact aerobic activity welcoming beginners, teens, families, and seniors alike.',
    whyClubhouseProvides:
      'Easy to join for quick rallies after dinner, making Floor 2 an inviting intergenerational hub.',
  },
  {
    id: 'billiards',
    facilityId: 'billiards',
    name: 'Billiards',
    floor: 2,
    historicalBackground:
      'Cue sports descended from outdoor lawn games involving wooden sticks and balls, moving indoors onto cloth-covered tables with cushioned rails.',
    originsAndDevelopment:
      'Precision slate beds, leather-tipped cues, and geometric pocket layouts established billiards, pool, and snooker as enduring parlor and club disciplines.',
    howItIsPlayed:
      'Players use a cue stick to strike the cue ball against target object balls, applying angles, pace, and controlled spin to score or position future shots.',
    skillsDeveloped: ['Geometric visualization', 'Steady breathing', 'Patience & etiquette', 'Measured precision'],
    benefits:
      'Promotes calm focus, relaxed social conversation, and mindful posture control.',
    whyClubhouseProvides:
      'Creates a composed social lounge where neighbors gather comfortably without screens.',
  },
  {
    id: 'foosball',
    facilityId: 'foosball',
    name: 'Foosball',
    floor: 2,
    historicalBackground:
      'Table football emerged in Europe as a compact tabletop reinterpretation of association football, bringing stadium energy indoors.',
    originsAndDevelopment:
      'Durable hardwood cabinets, steel rods, and weighted player figures made foosball a staple of community lounges, campuses, and family clubs worldwide.',
    howItIsPlayed:
      'Two or four players rotate and slide mounted rows of figures on steel rods to pass, block, and shoot a small ball into the opposing goal.',
    skillsDeveloped: ['Two-hand coordination', 'Timing & rhythm', 'Partner synchronization', 'Friendly competitiveness'],
    benefits:
      'Encourages lighthearted group energy, rapid reflexes, and spontaneous ice-breaking between residents.',
    whyClubhouseProvides:
      'Provides an approachable drop-in game for teenagers and weekend family visits.',
  },
  {
    id: 'carrom',
    facilityId: 'carrom',
    name: 'Carrom',
    floor: 2,
    historicalBackground:
      'Carrom is a beloved strike-and-pocket tabletop game rooted in South Asian community culture and closely related to tabletop cue games.',
    originsAndDevelopment:
      'Polished hardwood frames, smooth plywood playing surfaces, and standardized coin counts elevated carrom from home verandas into organized club tournaments.',
    howItIsPlayed:
      'Players flick a heavier striker across the board with a finger to pocket assigned black or white wooden pieces along with the central queen.',
    skillsDeveloped: ['Finger dexterity', 'Angle calculation', 'Turn-based strategy', 'Composed patience'],
    benefits:
      'Accessible seated recreation that bridges grandparents, parents, and children around a single table.',
    whyClubhouseProvides:
      'Honors a timeless residential favorite that sparks relaxed conversation across generations.',
  },
  {
    id: 'chess',
    facilityId: 'chess',
    name: 'Chess',
    floor: 2,
    historicalBackground:
      'Chess traces its lineage to ancient Indian strategy games such as chaturanga before traveling along trade routes through Persia and into Europe.',
    originsAndDevelopment:
      'Standardized piece movement, Staunton sets, and international federations shaped modern chess into a globally shared discipline of logic and foresight.',
    howItIsPlayed:
      'Two opponents move sixteen pieces each on a checkered sixty-four-square board, seeking to protect their own king while checkmating the opponent’s.',
    skillsDeveloped: ['Long-range planning', 'Pattern recognition', 'Analytical restraint', 'Memory recall'],
    benefits:
      'Offers rich, screen-free cognitive engagement in a quiet, reflective environment.',
    whyClubhouseProvides:
      'A dedicated quiet corner supports weekly resident club games and focused mentoring.',
  },
  {
    id: 'swimming',
    facilityId: 'swimming-pool',
    name: 'Swimming',
    floor: 5,
    historicalBackground:
      'Swimming is among humanity’s oldest physical skills, evolving from practical survival and recreation into structured aquatic athletics and wellness practice.',
    originsAndDevelopment:
      'Public bathhouses, competitive strokes, and modern filtered pool engineering made safe year-round lap swimming a cornerstone of residential architecture.',
    howItIsPlayed:
      'Performed solo for rhythmic laps or socially for water recreation using freestyle, breaststroke, backstroke, or gentle aquatic mobility routines.',
    skillsDeveloped: ['Breath control', 'Full-body coordination', 'Rhythmic pacing', 'Water confidence'],
    benefits:
      'Low-impact, full-body activity supportive of joint comfort, endurance, and relaxation.',
    whyClubhouseProvides:
      'The rooftop fifth-floor pool brings open sky, fresh air, and unhurried evening unwind time right upstairs.',
  },
  {
    id: 'gym-fitness',
    facilityId: 'gym',
    name: 'Gym & Fitness',
    floor: 3,
    historicalBackground:
      'Structured strength and conditioning grew out of classical gymnasium traditions focused on balanced physical vitality and movement.',
    originsAndDevelopment:
      'Modern sports science introduced adjustable resistance equipment, cardio training zones, and functional mobility spaces suited to varied abilities.',
    howItIsPlayed:
      'Self-paced individual routines combining resistance training, cardiovascular intervals, balance drills, and gentle stretching.',
    skillsDeveloped: ['Form awareness', 'Routine consistency', 'Functional strength', 'Progressive goal setting'],
    benefits:
      'Supports muscular strength, posture, bone health, and everyday energy levels.',
    whyClubhouseProvides:
      'Removes travel friction so healthy exercise fits naturally before or after the workday.',
  },
  {
    id: 'yoga',
    facilityId: 'yoga-room',
    name: 'Yoga',
    floor: 3,
    historicalBackground:
      'Yoga originated in ancient India as a holistic discipline uniting physical posture, conscious breathing, and steady attention.',
    originsAndDevelopment:
      'Over centuries, varied lineages adapted breathwork and movement practices into accessible routines widely embraced in community wellness spaces worldwide.',
    howItIsPlayed:
      'Individual or guided group sessions flowing through mindful postures, gentle stretches, breath regulation, and quiet relaxation.',
    skillsDeveloped: ['Mobility & flexibility', 'Breath awareness', 'Postural alignment', 'Calm focus'],
    benefits:
      'Can help residents maintain joint flexibility, manage everyday stress, and unwind away from digital noise.',
    whyClubhouseProvides:
      'Provides a serene, acoustically separated timber studio overlooking natural greenery.',
  },
];
