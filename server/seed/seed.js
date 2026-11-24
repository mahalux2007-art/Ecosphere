import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { default: User } = await import('../src/models/User.js');
const { default: Report } = await import('../src/models/Report.js');
const { default: Listing } = await import('../src/models/Listing.js');
const { default: Initiative } = await import('../src/models/Initiative.js');
const { default: Activity } = await import('../src/models/Activity.js');

const STUDENT_EMAIL = (process.env.SEED_STUDENT_EMAIL || 'asha.patel@stateu.edu').toLowerCase();
const STUDENT_PASSWORD = process.env.SEED_STUDENT_PASSWORD || 'Student123!';
const MODERATOR_EMAIL = (process.env.SEED_MODERATOR_EMAIL || 'moderator@stateu.edu').toLowerCase();
const MODERATOR_PASSWORD = process.env.SEED_MODERATOR_PASSWORD || 'Moderator123!';

const SEED_MARKER = 'ecosphere-demo-seed-v1';

async function destroy() {
  await connectDB();
  console.log('[seed] Removing previously seeded demo data...');

  const student = await User.findOne({ email: STUDENT_EMAIL });
  const moderator = await User.findOne({ email: MODERATOR_EMAIL });
  const authorIds = [student?._id, moderator?._id].filter(Boolean);

  await Promise.all([
    Report.deleteMany({ createdBy: { $in: authorIds } }),
    Listing.deleteMany({ owner: { $in: authorIds } }),
    Initiative.deleteMany({ createdBy: { $in: authorIds } }),
    Activity.deleteMany({ user: { $in: authorIds } }),
  ]);
  await User.deleteMany({ email: { $in: [STUDENT_EMAIL, MODERATOR_EMAIL] } });

  console.log('[seed] Demo data removed.');
  await disconnectDB();
  process.exit(0);
}

async function seed() {
  await connectDB();

  const existingStudent = await User.findOne({ email: STUDENT_EMAIL });
  if (existingStudent) {
    console.log(`[seed] Demo data already present (found ${STUDENT_EMAIL}) — skipping to avoid duplicates.`);
    console.log('[seed] Run "npm run seed:destroy" first if you want to reseed from scratch.');
    await disconnectDB();
    process.exit(0);
  }

  console.log('[seed] Creating demo users...');
  const student = await User.create({
    name: 'Asha Patel',
    email: STUDENT_EMAIL,
    password: STUDENT_PASSWORD,
    role: 'student',
    department: 'Environmental Science',
  });

  const moderator = await User.create({
    name: 'Jordan Reyes',
    email: MODERATOR_EMAIL,
    password: MODERATOR_PASSWORD,
    role: 'moderator',
    department: 'Campus Facilities',
  });

  console.log('[seed] Creating demo reports...');
  const reports = await Report.insertMany([
    {
      title: 'Leaking faucet in Bellweather Hall restroom',
      description: 'The sink closest to the stairwell has been dripping continuously for about a week.',
      category: 'Water',
      location: 'Bellweather Hall, 2nd Floor',
      createdBy: student._id,
      status: 'In Progress',
    },
    {
      title: 'Overflowing recycling bins outside the library',
      description: 'Both recycling bins by the entrance have been overflowing since Monday.',
      category: 'Waste',
      location: 'Main Library, North Entrance',
      createdBy: student._id,
      status: 'Resolved',
      resolvedAt: new Date(),
      moderatorNotes: 'Facilities added a second bin and increased pickup frequency.',
    },
    {
      title: 'Lights left on in empty lecture hall overnight',
      description: 'Noticed the lights and projector running overnight for at least three nights this week.',
      category: 'Energy',
      location: 'Hartwell Science Center, Room 114',
      createdBy: student._id,
      status: 'Under Review',
    },
  ]);

  console.log('[seed] Creating demo listings...');
  await Listing.insertMany([
    {
      title: 'Intro to Environmental Science textbook (3rd ed.)',
      description: 'Gently used, no highlighting. Happy to hand off for free.',
      category: 'Books',
      condition: 'Good',
      listingType: 'Free',
      owner: student._id,
      status: 'Available',
    },
    {
      title: 'Desk lamp with LED bulb',
      description: 'Works perfectly, moving out of the dorm and don’t need it anymore.',
      category: 'Electronics',
      condition: 'Like New',
      listingType: 'Free',
      owner: student._id,
      status: 'Available',
    },
  ]);

  console.log('[seed] Creating demo initiative...');
  const eventDate = new Date();
  eventDate.setDate(eventDate.getDate() + 10);
  const initiative = await Initiative.create({
    title: 'Riverside Trail Clean-Up',
    description: 'Join us for a morning clearing litter and debris along the riverside walking trail.',
    category: 'Clean-up',
    location: 'Riverside Trailhead',
    eventDate,
    createdBy: moderator._id,
    maxParticipants: 60,
    status: 'Upcoming',
  });

  console.log('[seed] Recording demo activity...');
  await Activity.insertMany([
    {
      user: student._id,
      type: 'report_submitted',
      description: `Submitted a report: "${reports[0].title}"`,
      pointsAwarded: 5,
      relatedEntity: { kind: 'Report', item: reports[0]._id },
      dedupeKey: `report_submitted:${reports[0]._id}`,
    },
  ]);
  await User.updateOne({ _id: student._id }, { $inc: { ecoPoints: 5 } });

  console.log('[seed] Done.');
  console.log('----------------------------------------------------');
  console.log(' Demo credentials');
  console.log(` Student:   ${STUDENT_EMAIL} / ${STUDENT_PASSWORD}`);
  console.log(` Moderator: ${MODERATOR_EMAIL} / ${MODERATOR_PASSWORD}`);
  console.log('----------------------------------------------------');
  console.log(`[seed] marker=${SEED_MARKER} initiative=${initiative._id}`);

  await disconnectDB();
  process.exit(0);
}

const shouldDestroy = process.argv.includes('--destroy');

(shouldDestroy ? destroy() : seed()).catch(async (err) => {
  console.error('[seed] Failed:', err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore
  }
  process.exit(1);
});
