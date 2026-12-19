import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from './config/db.js';
import User from './models/User.js';
import JobRole from './models/JobRole.js';

const SAMPLE_JOBS = [
  {
    title: 'Full Stack MERN Developer',
    company: 'Infosys FinTech Labs',
    description:
      'Build scalable student and enterprise web applications using MongoDB, Express, React, and Node.js with REST APIs and JWT authentication.',
    requiredSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'JavaScript', 'Tailwind CSS'],
    isActive: true,
  },
  {
    title: 'Backend Software Engineer (Node.js)',
    company: 'Razorpay Campus',
    description:
      'Design resilient microservices, payment webhook handlers, and high-throughput MongoDB/Redis APIs with automated test coverage.',
    requiredSkills: ['Node.js', 'Express', 'MongoDB', 'Redis', 'Docker', 'REST APIs'],
    isActive: true,
  },
  {
    title: 'Frontend React Engineer',
    company: 'Zoho Corp',
    description:
      'Craft accessible, responsive enterprise dashboards using React, ES6+, state management, and modern CSS architectures.',
    requiredSkills: ['React', 'JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS', 'Accessibility'],
    isActive: true,
  },
  {
    title: 'Associate Cloud & DevOps Engineer',
    company: 'TCS Digital',
    description:
      'Automate CI/CD pipelines, containerize Node.js and Python workloads, and monitor cloud deployments on AWS.',
    requiredSkills: ['Docker', 'Linux', 'AWS', 'GitHub Actions', 'Nginx', 'Bash'],
    isActive: true,
  },
  {
    title: 'Junior AI / LLM Application Engineer',
    company: 'Freshworks',
    description:
      'Integrate structured LLM outputs, prompt evaluation pipelines, and retrieval-augmented search into SaaS workflows.',
    requiredSkills: ['Python', 'Node.js', 'REST APIs', 'Prompt Engineering', 'Vector DB', 'JSON Schema'],
    isActive: true,
  },
];

async function seedDatabase() {
  await connectDB();

  let adminUser = await User.findOne({ role: 'admin' });
  if (!adminUser) {
    const adminEmail =
      (process.env.ADMIN_EMAILS || '').split(',')[0]?.trim().toLowerCase() ||
      'tpo.placement@campus.edu';
    const existingByEmail = await User.findOne({ email: adminEmail });
    if (existingByEmail) {
      existingByEmail.role = 'admin';
      adminUser = await existingByEmail.save();
    } else {
      const passwordHash = await bcrypt.hash('Admin@1234', 10);
      adminUser = await User.create({
        name: 'TPO Placement Officer',
        email: adminEmail,
        passwordHash,
        authProvider: 'local',
        role: 'admin',
      });
    }
  }

  const existingJobsCount = await JobRole.countDocuments();
  if (existingJobsCount === 0) {
    await JobRole.insertMany(
      SAMPLE_JOBS.map((job) => ({
        ...job,
        createdBy: adminUser._id,
      }))
    );
    console.log(`Seeded ${SAMPLE_JOBS.length} sample JobRole listings.`);
  } else {
    console.log(`JobRole collection already has ${existingJobsCount} documents.`);
  }

  await mongoose.disconnect();
}

seedDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
