const User = require('../models/User');
const Event = require('../models/Event');

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  return d;
}

/**
 * Idempotently seeds an Administrator account, a demo Student account,
 * and a rich set of upcoming campus events so the app is immediately demonstrable.
 */
async function seedDatabase({ quiet = false } = {}) {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@college.edu').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminName = process.env.ADMIN_NAME || 'Campus Administrator';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      interests: [],
    });
    if (!quiet) console.log(`[Seed] Created admin account: ${adminEmail}`);
  }

  // Create a demo student account for quick academic evaluation if not present
  const demoStudentEmail = 'student@college.edu';
  const existingStudent = await User.findOne({ email: demoStudentEmail });
  if (!existingStudent) {
    await User.create({
      name: 'Aarav Sharma',
      email: demoStudentEmail,
      password: 'Student@123',
      role: 'student',
      interests: [
        'Artificial Intelligence',
        'Machine Learning',
        'Web Development',
        'Hackathons',
      ],
    });
    if (!quiet) console.log(`[Seed] Created demo student account: ${demoStudentEmail}`);
  }

  const eventCount = await Event.countDocuments();
  if (eventCount === 0) {
    const sampleEvents = [
      {
        title: 'Campus AI & GenAI Summit 2026',
        description:
          'Hands-on keynote and technical labs covering neural architectures, responsible AI deployment, and student-built ML prototypes.',
        category: 'Technical',
        interestTags: ['Artificial Intelligence', 'Machine Learning', 'Workshops'],
        date: daysFromNow(12),
        time: '10:00 AM',
        venue: 'Main Auditorium, Block A',
        capacity: 60,
        registrationDeadline: daysFromNow(10),
        image:
          'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1000&q=80',
        createdBy: admin._id,
      },
      {
        title: 'HackCampus 24-Hour Buildathon',
        description:
          'Collaborate in teams of 2-4 to build full-stack solutions for campus sustainability, FinTech, or EdTech with live mentoring.',
        category: 'Hackathon',
        interestTags: ['Hackathons', 'Coding', 'Web Development'],
        date: daysFromNow(18),
        time: '09:00 AM',
        venue: 'Innovation Hub & Lab 302',
        capacity: 40,
        registrationDeadline: daysFromNow(16),
        image:
          'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1000&q=80',
        createdBy: admin._id,
      },
      {
        title: 'Full-Stack React & Docker Bootcamp',
        description:
          'Beginner-friendly intensive workshop on building React interfaces, Express APIs, and shipping containers with Docker Compose.',
        category: 'Workshop',
        interestTags: ['Web Development', 'Coding', 'Workshops'],
        date: daysFromNow(8),
        time: '02:00 PM',
        venue: 'CS Seminar Hall 2',
        capacity: 30,
        registrationDeadline: daysFromNow(6),
        image:
          'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1000&q=80',
        createdBy: admin._id,
      },
      {
        title: 'Autonomous Robotics & IoT Expo',
        description:
          'Live line-follower, drone navigation, and ROS sensor fusion demos presented by the College Robotics Society.',
        category: 'Technical',
        interestTags: ['Robotics', 'Artificial Intelligence', 'Workshops'],
        date: daysFromNow(22),
        time: '11:00 AM',
        venue: 'Mechanical Engineering Courtyard',
        capacity: 50,
        registrationDeadline: daysFromNow(20),
        image:
          'https://images.unsplash.com/photo-1561557944-6e7860d1a7eb?auto=format&fit=crop&w=1000&q=80',
        createdBy: admin._id,
      },
      {
        title: 'Founders Pitch & Startup Garage',
        description:
          'Pitch your early-stage campus startup ideas to alumni founders and angel mentors. Seed micro-grants available for top teams.',
        category: 'Entrepreneurship',
        interestTags: ['Entrepreneurship', 'Workshops'],
        date: daysFromNow(15),
        time: '04:00 PM',
        venue: 'E-Cell Conference Room',
        capacity: 35,
        registrationDeadline: daysFromNow(13),
        image:
          'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1000&q=80',
        createdBy: admin._id,
      },
      {
        title: 'Inter-Department Cultural Night & Band Fest',
        description:
          'An unforgettable evening celebrating college music bands, classical fusion dance, theater skits, and photography exhibits.',
        category: 'Cultural',
        interestTags: ['Cultural Activities'],
        date: daysFromNow(25),
        time: '06:00 PM',
        venue: 'Open Air Amphitheater',
        capacity: 150,
        registrationDeadline: daysFromNow(23),
        image:
          'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80',
        createdBy: admin._id,
      },
      {
        title: 'Annual Campus Champions Sports Meet',
        description:
          'Track, badminton, basketball 3v3, and relay tournaments across all engineering and degree departments.',
        category: 'Sports',
        interestTags: ['Sports'],
        date: daysFromNow(20),
        time: '07:30 AM',
        venue: 'University Sports Complex',
        capacity: 100,
        registrationDeadline: daysFromNow(18),
        image:
          'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=80',
        createdBy: admin._id,
      },
    ];

    await Event.insertMany(sampleEvents);
    if (!quiet) console.log(`[Seed] Inserted ${sampleEvents.length} sample college events.`);
  }
}

module.exports = { seedDatabase };
