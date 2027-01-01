import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CLUBHOUSE_FLOORS,
  DEMO_BOOKINGS,
  FACILITIES,
  OFFICIAL_SPLIT_FACILITY_IDS,
  RESIDENTIAL_BLOCKS,
} from '../data/communityData';
import { AMENITY_IMAGE_MAP } from '../data/amenityImages';
import { SPORTS_HISTORY } from '../data/communityContent';
import { FacilityCategory } from '../types/clubhouse';
import {
  filterFacilities,
  formatOperatingHoursSummary,
  formatTime12h,
  generateTimeSlots,
  getComplexTotals,
  getFacilitySessions,
  getFloorSummaries,
  getMiddayClosureLabel,
  getRelatedFacilities,
  groupFacilitiesByFloor,
  hasSplitOperatingSessions,
  validateLocalBookingProposal,
  validateOperatingScheduleUpdate,
} from './facilityLogic';

test('community layout matches exact specification (3 blocks x 12 floors, 5 clubhouse floors, 15 spaces)', () => {
  assert.equal(RESIDENTIAL_BLOCKS.length, 3);
  for (const block of RESIDENTIAL_BLOCKS) {
    assert.equal(block.floors, 12);
  }
  assert.equal(CLUBHOUSE_FLOORS.length, 5);
  assert.equal(FACILITIES.length, 15);

  const byFloor = groupFacilitiesByFloor(FACILITIES);
  assert.deepEqual(
    byFloor.map((g) => [g.floor, g.items.length]),
    [
      [1, 3], // Badminton court, Banquet hall, Squash court
      [2, 6], // Table tennis, Billiards, Foosball, Carrom, Chess, Manager cabin
      [3, 3], // Gym, Yoga room, Banquet hall
      [4, 1], // Guest changing rooms
      [5, 2], // Swimming pool, Party lawn
    ],
  );

  const totals = getComplexTotals(RESIDENTIAL_BLOCKS, FACILITIES);
  assert.equal(totals.blockCount, 3);
  assert.equal(totals.facilityCount, 15);
  assert.equal(totals.bookableCount, 13);
});

test('filterFacilities supports floor, category, bookableOnly, and search query filters', () => {
  const f5 = filterFacilities(FACILITIES, {
    floor: 5,
    category: 'all',
    searchQuery: '',
    bookableOnly: false,
  });
  assert.deepEqual(
    f5.map((f) => f.id).sort(),
    ['party-lawn', 'swimming-pool'],
  );

  const rec = filterFacilities(FACILITIES, {
    floor: 'all',
    category: FacilityCategory.Recreation,
    searchQuery: '',
    bookableOnly: true,
  });
  assert.equal(rec.length, 5);

  const searchBadminton = filterFacilities(FACILITIES, {
    floor: 'all',
    category: 'all',
    searchQuery: 'badminton',
    bookableOnly: false,
  });
  assert.equal(searchBadminton.length, 1);
  assert.equal(searchBadminton[0].floor, 1);

  const nonBookableCheck = filterFacilities(FACILITIES, {
    floor: 2,
    category: 'all',
    searchQuery: 'manager',
    bookableOnly: true,
  });
  assert.equal(nonBookableCheck.length, 0);
});

test('groupFacilitiesByFloor respects descending architectural stack order', () => {
  const groupedDesc = groupFacilitiesByFloor(FACILITIES, 'desc');
  assert.deepEqual(
    groupedDesc.map((g) => g.floor),
    [5, 4, 3, 2, 1],
  );
});

test('getRelatedFacilities prioritizes same floor and excludes target itself', () => {
  const badminton = FACILITIES.find((f) => f.id === 'badminton-court');
  assert.ok(badminton);
  const related = getRelatedFacilities(FACILITIES, badminton, 3);
  assert.equal(related.length, 3);
  assert.ok(!related.some((r) => r.id === badminton.id));
  assert.equal(related[0].floor, 1);
});

test('generateTimeSlots flags conflicting sample bookings accurately', () => {
  const badminton = FACILITIES.find((f) => f.id === 'badminton-court');
  assert.ok(badminton);
  const booking = DEMO_BOOKINGS.find((b) => b.facilityId === 'badminton-court');
  assert.ok(booking);

  const slots = generateTimeSlots(badminton, booking.date, DEMO_BOOKINGS);
  const bookedSlot = slots.find((s) => s.startTime === booking.startTime);
  assert.ok(bookedSlot);
  assert.equal(bookedSlot.status, 'booked');
  assert.equal(bookedSlot.conflictRef, booking.referenceCode);

  const openSlot = slots.find((s) => s.startTime === '09:00');
  assert.ok(openSlot);
  assert.equal(openSlot.status, 'available');
});

test('validateLocalBookingProposal rejects capacity overflow, conflicts, and non-bookable spaces', () => {
  const badminton = FACILITIES.find((f) => f.id === 'badminton-court')!;
  const managerCabin = FACILITIES.find((f) => f.id === 'manager-cabin')!;
  const booking = DEMO_BOOKINGS.find((b) => b.facilityId === 'badminton-court')!;

  const nonBookable = validateLocalBookingProposal(
    managerCabin,
    booking.date,
    '10:00',
    2,
    DEMO_BOOKINGS,
  );
  assert.equal(nonBookable.valid, false);

  const overCap = validateLocalBookingProposal(
    badminton,
    booking.date,
    '09:00',
    10,
    DEMO_BOOKINGS,
  );
  assert.equal(overCap.valid, false);

  const conflict = validateLocalBookingProposal(
    badminton,
    booking.date,
    booking.startTime,
    2,
    DEMO_BOOKINGS,
  );
  assert.equal(conflict.valid, false);
  assert.equal(conflict.conflictBooking?.id, booking.id);

  const ok = validateLocalBookingProposal(
    badminton,
    booking.date,
    '09:00',
    4,
    DEMO_BOOKINGS,
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.endTime, '10:00');
});

test('getFloorSummaries aggregates totals correctly across all 5 floors', () => {
  const summaries = getFloorSummaries(FACILITIES, CLUBHOUSE_FLOORS);
  assert.equal(summaries.length, 5);
  assert.equal(
    summaries.reduce((acc, s) => acc + s.totalSpaces, 0),
    15,
  );
  const f1 = summaries.find((s) => s.floor.floor === 1);
  assert.equal(f1?.totalSpaces, 3);
  assert.equal(f1?.bookableSpaces, 3);
});

test('AMENITY_IMAGE_MAP assigns unique photos only to valid facility IDs', () => {
  const facilityIds = new Set(FACILITIES.map((f) => f.id));
  const seenSrcs = new Set<string>();
  for (const [id, asset] of Object.entries(AMENITY_IMAGE_MAP)) {
    assert.ok(facilityIds.has(id), `Mapped facility ID "${id}" does not exist`);
    assert.ok(!seenSrcs.has(asset.src), `Duplicate image path reused: ${asset.src}`);
    seenSrcs.add(asset.src);
    assert.ok(asset.alt.length > 10, `Alt text missing or too short for ${id}`);
  }
  assert.equal(Object.keys(AMENITY_IMAGE_MAP).length, 12);
});

test('SPORTS_HISTORY covers all 10 required clubhouse sports and wellness disciplines', () => {
  assert.equal(SPORTS_HISTORY.length, 10);
  const facilityIds = new Set(FACILITIES.map((f) => f.id));
  for (const entry of SPORTS_HISTORY) {
    assert.ok(facilityIds.has(entry.facilityId), `Unknown facilityId: ${entry.facilityId}`);
    assert.ok(entry.historicalBackground.length > 20);
    assert.ok(entry.skillsDeveloped.length >= 3);
  }
});

test('official split schedule (05:00–10:00, 16:00–22:00) applies exclusively to the 9 designated facilities', () => {
  const expectedSplit = new Set<string>(OFFICIAL_SPLIT_FACILITY_IDS);
  assert.equal(expectedSplit.size, 9);

  const expectedExcluded = new Set([
    'banquet-hall-f1',
    'banquet-hall-f3',
    'party-lawn',
    'guest-changing-rooms',
    'manager-cabin',
    'yoga-room',
  ]);

  for (const facility of FACILITIES) {
    if (expectedSplit.has(facility.id)) {
      assert.equal(hasSplitOperatingSessions(facility), true, `${facility.id} must use split sessions`);
      const sessions = getFacilitySessions(facility);
      assert.deepEqual(sessions, [
        { label: 'Morning', startTime: '05:00', endTime: '10:00' },
        { label: 'Evening', startTime: '16:00', endTime: '22:00' },
      ]);
      assert.equal(getMiddayClosureLabel(facility), '10:00 AM – 04:00 PM');
      assert.equal(
        formatOperatingHoursSummary(facility),
        'Morning: 05:00 AM – 10:00 AM · Evening: 04:00 PM – 10:00 PM',
      );
    } else {
      assert.ok(expectedExcluded.has(facility.id), `Unexpected facility ${facility.id}`);
      assert.equal(
        hasSplitOperatingSessions(facility),
        false,
        `${facility.id} must remain on a separate single-session schedule`,
      );
    }
  }
});

test('split-session slot generation produces exactly 5 morning + 6 evening hourly slots and zero midday slots', () => {
  const pool = FACILITIES.find((f) => f.id === 'swimming-pool')!;
  const slots = generateTimeSlots(pool, '2027-01-15', []);
  assert.equal(slots.length, 11);

  const morning = slots.filter((s) => s.sessionLabel === 'Morning');
  const evening = slots.filter((s) => s.sessionLabel === 'Evening');
  assert.equal(morning.length, 5);
  assert.equal(evening.length, 6);
  assert.equal(morning[0].startTime, '05:00');
  assert.equal(morning[4].endTime, '10:00');
  assert.equal(evening[0].startTime, '16:00');
  assert.equal(evening[5].endTime, '22:00');

  assert.equal(
    slots.some((s) => s.startTime >= '10:00' && s.startTime < '16:00'),
    false,
  );
});

test('validateLocalBookingProposal enforces morning/evening windows, rejects midday, boundary overflows, and overlaps', () => {
  const gym = FACILITIES.find((f) => f.id === 'gym')!;
  const testDate = '2027-01-20';
  const existing = [
    {
      id: 'bk-m1',
      facilityId: 'gym',
      facilityName: 'Gym',
      floor: 3,
      residentName: 'Test A',
      unitLabel: 'Block A · 101',
      date: testDate,
      startTime: '06:00',
      endTime: '07:00',
      partySize: 1,
      status: 'Confirmed' as const,
      referenceCode: 'TEST-M1',
    },
    {
      id: 'bk-e1',
      facilityId: 'gym',
      facilityName: 'Gym',
      floor: 3,
      residentName: 'Test B',
      unitLabel: 'Block B · 202',
      date: testDate,
      startTime: '18:00',
      endTime: '19:00',
      partySize: 2,
      status: 'Confirmed' as const,
      referenceCode: 'TEST-E1',
    },
  ];

  // Valid morning & evening boundaries
  assert.equal(validateLocalBookingProposal(gym, testDate, '05:00', 1, existing).valid, true);
  assert.equal(validateLocalBookingProposal(gym, testDate, '09:00', 1, existing).valid, true);
  assert.equal(validateLocalBookingProposal(gym, testDate, '16:00', 1, existing).valid, true);
  assert.equal(validateLocalBookingProposal(gym, testDate, '21:00', 1, existing).valid, true);

  // Midday rejections (10:00 AM - 04:00 PM)
  for (const midday of ['10:00', '12:00', '14:30', '15:00', '15:30']) {
    const res = validateLocalBookingProposal(gym, testDate, midday, 1, existing);
    assert.equal(res.valid, false, `Expected midday ${midday} to be rejected`);
    assert.match(res.reason ?? '', /midday/i);
  }

  // Boundary overflows / before open / after close
  for (const bad of ['04:00', '04:30', '09:30', '21:30', '22:00']) {
    const res = validateLocalBookingProposal(gym, testDate, bad, 1, existing);
    assert.equal(res.valid, false, `Expected boundary ${bad} to be rejected`);
  }

  // Overlapping bookings inside valid sessions
  const mConflict = validateLocalBookingProposal(gym, testDate, '06:30', 1, existing);
  assert.equal(mConflict.valid, false);
  assert.equal(mConflict.conflictBooking?.id, 'bk-m1');

  const eConflict = validateLocalBookingProposal(gym, testDate, '18:00', 1, existing);
  assert.equal(eConflict.valid, false);
  assert.equal(eConflict.conflictBooking?.id, 'bk-e1');
});

test('excluded venues remain unaffected and all existing DEMO_BOOKINGS stay valid within facility hours', () => {
  const banquetF3 = FACILITIES.find((f) => f.id === 'banquet-hall-f3')!;
  const yoga = FACILITIES.find((f) => f.id === 'yoga-room')!;
  const partyLawn = FACILITIES.find((f) => f.id === 'party-lawn')!;

  assert.equal(validateLocalBookingProposal(banquetF3, '2027-02-01', '12:00', 25, []).valid, true);
  assert.equal(validateLocalBookingProposal(yoga, '2027-02-01', '10:00', 5, []).valid, true);
  assert.equal(validateLocalBookingProposal(partyLawn, '2027-02-01', '12:00', 30, []).valid, true);

  for (const b of DEMO_BOOKINGS) {
    const facility = FACILITIES.find((f) => f.id === b.facilityId)!;
    const withoutSelf = DEMO_BOOKINGS.filter((other) => other.id !== b.id);
    // Validate against facility hours using the booking's own start time (note: slots may differ in duration for multi-hour demo records)
    const sessions = getFacilitySessions(facility);
    const [bsh, bsm] = b.startTime.split(':').map(Number);
    const [beh, bem] = b.endTime.split(':').map(Number);
    const bStart = bsh * 60 + bsm;
    const bEnd = beh * 60 + bem;
    const fitsInSession = sessions.some((s) => {
      const [ssh, ssm] = s.startTime.split(':').map(Number);
      const [seh, sem] = s.endTime.split(':').map(Number);
      return bStart >= ssh * 60 + ssm && bEnd <= seh * 60 + sem;
    });
    assert.equal(fitsInSession, true, `Existing booking ${b.referenceCode} (${b.startTime}–${b.endTime}) must fit within ${facility.name} operating hours`);
    assert.ok(withoutSelf.length === DEMO_BOOKINGS.length - 1);
  }
});

test('validateOperatingScheduleUpdate and formatTime12h handle edge cases accurately', () => {
  assert.equal(formatTime12h('05:00'), '05:00 AM');
  assert.equal(formatTime12h('10:00'), '10:00 AM');
  assert.equal(formatTime12h('16:00'), '04:00 PM');
  assert.equal(formatTime12h('22:00'), '10:00 PM');
  assert.equal(formatTime12h('00:00'), '12:00 AM');
  assert.equal(formatTime12h('12:00'), '12:00 PM');

  assert.equal(validateOperatingScheduleUpdate([]).valid, false);
  assert.equal(
    validateOperatingScheduleUpdate([
      { label: 'Morning', startTime: '10:00', endTime: '05:00' },
    ]).valid,
    false,
  );
  assert.equal(
    validateOperatingScheduleUpdate([
      { label: 'Morning', startTime: '05:00', endTime: '12:00' },
      { label: 'Evening', startTime: '11:00', endTime: '22:00' },
    ]).valid,
    false,
  );
  assert.equal(
    validateOperatingScheduleUpdate([
      { label: 'Morning', startTime: '05:00', endTime: '10:00' },
      { label: 'Evening', startTime: '16:00', endTime: '22:00' },
    ]).valid,
    true,
  );
});
