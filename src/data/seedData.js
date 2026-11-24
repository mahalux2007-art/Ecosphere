// Fictional demo/sample data for the EcoSphere frontend.
// None of this reflects verified real-world environmental measurements —
// it exists purely to make the UI feel alive for a project demonstration.

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000).toISOString();

export const CURRENT_USER = {
  id: 'u_me',
  name: 'Asha Patel',
  email: 'asha.patel@stateu.edu',
  major: 'Environmental Science',
  year: 'Junior',
  avatarInitials: 'AP',
  bio: 'Trying to get the East Quad composting bins back up and running. Always down to swap textbooks.',
  reportsSubmitted: 9,
  issuesResolved: 6,
  joinedInitiatives: ['init_2', 'init_4'],
  achievements: [
    { id: 'a1', label: 'First Report', description: 'Submitted your first environmental report', earned: true },
    { id: 'a2', label: 'Category Explorer', description: 'Reported issues across 3+ categories', earned: true },
    { id: 'a3', label: 'Streak Keeper', description: 'Active for 4 weeks in a row', earned: true },
    { id: 'a4', label: 'Community Builder', description: 'Joined 5 initiatives', earned: false },
    { id: 'a5', label: 'Water Guardian', description: 'Resolved 5 water-related reports', earned: false },
  ],
};

export const SEED_REPORTS = [
  {
    id: 'rep_1',
    title: 'Leaking faucet in Bellweather Hall restroom',
    category: 'Water',
    location: 'Bellweather Hall, 2nd Floor',
    description:
      'The sink closest to the stairwell has been dripping continuously for about a week. Sounds like a worn washer — wasting a noticeable amount of water overnight.',
    status: 'In Progress',
    date: daysAgo(2),
    reporterName: 'Asha Patel',
    imageUrl: null,
  },
  {
    id: 'rep_2',
    title: 'Overflowing recycling bins outside the library',
    category: 'Waste',
    location: 'Main Library, North Entrance',
    description:
      'Both recycling bins by the entrance have been overflowing since Monday. Cardboard and bottles are spilling onto the walkway.',
    status: 'Resolved',
    date: daysAgo(6),
    reporterName: 'Marcus Webb',
    imageUrl: null,
  },
  {
    id: 'rep_3',
    title: 'Lights left on in empty lecture hall overnight',
    category: 'Energy',
    location: 'Hartwell Science Center, Room 114',
    description:
      'Noticed the lights and projector have been running overnight for at least three nights this week with no classes scheduled.',
    status: 'Under Review',
    date: daysAgo(1),
    reporterName: 'Priya Raman',
    imageUrl: null,
  },
  {
    id: 'rep_4',
    title: 'Broken compost bin lid in dining hall',
    category: 'Waste',
    location: 'Founders Dining Hall',
    description: 'The compost bin lid near the tray return is cracked and won\'t close, attracting fruit flies.',
    status: 'Submitted',
    date: daysAgo(0.3),
    reporterName: 'Asha Patel',
    imageUrl: null,
  },
  {
    id: 'rep_5',
    title: 'Sprinklers running during rainstorm',
    category: 'Water',
    location: 'Quad Lawn, near the fountain',
    description: 'Irrigation system turned on for a full cycle while it was actively raining yesterday evening.',
    status: 'Resolved',
    date: daysAgo(10),
    reporterName: 'Diego Fuentes',
    imageUrl: null,
  },
  {
    id: 'rep_6',
    title: 'HVAC running at full blast with windows open',
    category: 'Energy',
    location: 'Carrow Hall, 3rd floor lounge',
    description: 'Heating has been on high for days while several windows are propped open in the same room.',
    status: 'In Progress',
    date: daysAgo(3),
    reporterName: 'Lena Osei',
    imageUrl: null,
  },
  {
    id: 'rep_7',
    title: 'Illegal dumping behind the maintenance shed',
    category: 'Other',
    location: 'Service Road, behind Facilities',
    description: 'Someone left several bags of construction debris and old furniture behind the shed over the weekend.',
    status: 'Under Review',
    date: daysAgo(4),
    reporterName: 'Marcus Webb',
    imageUrl: null,
  },
  {
    id: 'rep_8',
    title: 'No recycling bins in the new engineering wing',
    category: 'Waste',
    location: 'Engineering Annex, all floors',
    description: 'The new wing opened last month and still only has general waste bins — no recycling anywhere.',
    status: 'Submitted',
    date: daysAgo(1.5),
    reporterName: 'Priya Raman',
    imageUrl: null,
  },
  {
    id: 'rep_9',
    title: 'Water fountain stuck running continuously',
    category: 'Water',
    location: 'Gymnasium, East hallway',
    description: 'The bottle-filling station won\'t shut off — it\'s been running non-stop since this morning.',
    status: 'Resolved',
    date: daysAgo(14),
    reporterName: 'Diego Fuentes',
    imageUrl: null,
  },
];

export const SEED_INITIATIVES = [
  {
    id: 'init_1',
    title: 'Riverside Trail Clean-Up',
    type: 'Clean-up',
    description: 'Join us for a morning clearing litter and debris along the riverside walking trail behind campus.',
    date: daysFromNow(4),
    location: 'Riverside Trailhead',
    participantCount: 38,
    goalCount: 60,
    status: 'Upcoming',
  },
  {
    id: 'init_2',
    title: 'Dorm Recycling Challenge',
    type: 'Recycling',
    description: 'A month-long competition between residence halls to see who can recycle the most correctly-sorted material.',
    date: daysFromNow(1),
    location: 'All Residence Halls',
    participantCount: 212,
    goalCount: 300,
    status: 'Ongoing',
  },
  {
    id: 'init_3',
    title: 'Native Sapling Planting Day',
    type: 'Tree Planting',
    description: 'Help plant native saplings along the north campus border with the campus grounds crew.',
    date: daysFromNow(11),
    location: 'North Campus Border',
    participantCount: 54,
    goalCount: 80,
    status: 'Upcoming',
  },
  {
    id: 'init_4',
    title: 'Zero-Waste Dining Week',
    type: 'Waste Reduction',
    description: 'A week-long push to cut single-use packaging in the dining halls with reusable container stations.',
    date: daysAgo(2),
    location: 'Founders Dining Hall',
    participantCount: 164,
    goalCount: 200,
    status: 'Ongoing',
  },
  {
    id: 'init_5',
    title: 'E-Waste Collection Drive',
    type: 'Recycling',
    description: 'Drop off old electronics, cables, and batteries for responsible recycling — no questions asked.',
    date: daysAgo(20),
    location: 'Student Union Plaza',
    participantCount: 97,
    goalCount: 100,
    status: 'Completed',
  },
  {
    id: 'init_6',
    title: 'Campus Pollinator Garden Build',
    type: 'Tree Planting',
    description: 'Build out a new pollinator-friendly garden bed with native flowering plants near the greenhouse.',
    date: daysFromNow(18),
    location: 'Greenhouse Courtyard',
    participantCount: 21,
    goalCount: 40,
    status: 'Upcoming',
  },
];

export const SEED_ACTIVITY_FEED = [
  { id: 'act_1', type: 'report', actor: 'Marcus Webb', detail: 'reported an issue: Overflowing recycling bins outside the library', date: daysAgo(6) },
  { id: 'act_2', type: 'resolved', actor: 'Facilities Team', detail: 'marked "Sprinklers running during rainstorm" as Resolved', date: daysAgo(9) },
  { id: 'act_3', type: 'report', actor: 'Priya Raman', detail: 'reported an issue: No recycling bins in the new engineering wing', date: daysAgo(3) },
  { id: 'act_4', type: 'initiative', actor: 'Lena Osei', detail: 'joined the Dorm Recycling Challenge', date: daysAgo(1) },
  { id: 'act_5', type: 'achievement', actor: 'Asha Patel', detail: 'earned the "Streak Keeper" achievement', date: daysAgo(2) },
  { id: 'act_6', type: 'initiative', actor: 'Diego Fuentes', detail: 'joined the Riverside Trail Clean-Up', date: daysAgo(1.2) },
  { id: 'act_7', type: 'resolved', actor: 'Facilities Team', detail: 'marked "Water fountain stuck running continuously" as Resolved', date: daysAgo(1) },
];

export const SEED_CHALLENGES = [
  { id: 'chal_1', title: 'Report 2 issues this week', progress: 1, goal: 2 },
  { id: 'chal_2', title: 'Attend an initiative event', progress: 0, goal: 1 },
  { id: 'chal_3', title: 'Comment on a community report', progress: 1, goal: 1 },
];

export const WEEKLY_ACTIVITY = [
  { day: 'Mon', reports: 2 },
  { day: 'Tue', reports: 1 },
  { day: 'Wed', reports: 3 },
  { day: 'Thu', reports: 0 },
  { day: 'Fri', reports: 2 },
  { day: 'Sat', reports: 1 },
  { day: 'Sun', reports: 0 },
];

export const MONTHLY_REPORTS = [
  { month: 'May', reports: 42 },
  { month: 'Jun', reports: 38 },
  { month: 'Jul', reports: 29 },
  { month: 'Aug', reports: 51 },
  { month: 'Sep', reports: 63 },
  { month: 'Oct', reports: 57 },
];

export const RESOLUTION_TRENDS = [
  { month: 'May', resolved: 30, submitted: 42 },
  { month: 'Jun', resolved: 33, submitted: 38 },
  { month: 'Jul', resolved: 25, submitted: 29 },
  { month: 'Aug', resolved: 40, submitted: 51 },
  { month: 'Sep', resolved: 48, submitted: 63 },
  { month: 'Oct', resolved: 46, submitted: 57 },
];

export const REPORT_CATEGORY_BREAKDOWN = [
  { name: 'Water', value: 28 },
  { name: 'Waste', value: 34 },
  { name: 'Energy', value: 22 },
  { name: 'Other', value: 16 },
];

export const SUSTAINABILITY_TIPS = [
  'Unplugging chargers when not in use can reduce phantom energy draw in dorm rooms.',
  'A reusable water bottle can offset hundreds of single-use bottles over an academic year.',
  'Reporting a leak early often means a faster fix and less water wasted overall.',
  'Donating or exchanging items extends their life instead of sending them to a landfill.',
  'Taking the stairs for a floor or two can shave a little off building energy use at peak times.',
];
