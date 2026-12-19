export const DEMO_USERS = {
  student: {
    id: 'usr_student_101',
    name: 'Aarav Sharma',
    email: 'aarav.mca26@campus.edu',
    role: 'student',
  },
  admin: {
    id: 'usr_admin_001',
    name: 'Dr. Meera Nair (TPO)',
    email: 'tpo.placement@campus.edu',
    role: 'admin',
  },
};

export const INITIAL_JOB_ROLES = [
  {
    _id: 'job_101',
    title: 'Full Stack MERN Developer',
    company: 'Infosys FinTech Labs',
    description:
      'Build scalable student & enterprise web applications using MongoDB, Express, React, and Node.js with REST APIs and JWT authentication.',
    requiredSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'JavaScript', 'Tailwind CSS'],
    isActive: true,
    createdBy: 'usr_admin_001',
    createdAt: '2026-12-10T09:00:00.000Z',
  },
  {
    _id: 'job_102',
    title: 'Backend Software Engineer (Node.js)',
    company: 'Razorpay Campus',
    description:
      'Design resilient microservices, payment webhook handlers, and high-throughput PostgreSQL/MongoDB APIs with automated test coverage.',
    requiredSkills: ['Node.js', 'Express', 'MongoDB', 'Redis', 'Docker', 'REST APIs'],
    isActive: true,
    createdBy: 'usr_admin_001',
    createdAt: '2026-12-12T11:30:00.000Z',
  },
  {
    _id: 'job_103',
    title: 'Frontend React Engineer',
    company: 'Zoho Corp',
    description:
      'Craft accessible, responsive enterprise dashboards using React, TypeScript/ES6+, state management, and modern CSS architectures.',
    requiredSkills: ['React', 'JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS', 'Accessibility'],
    isActive: true,
    createdBy: 'usr_admin_001',
    createdAt: '2026-12-13T08:15:00.000Z',
  },
  {
    _id: 'job_104',
    title: 'Associate Cloud & DevOps Engineer',
    company: 'TCS Digital',
    description:
      'Automate CI/CD pipelines, containerize Node.js and Python workloads, and monitor cloud deployments on AWS.',
    requiredSkills: ['Docker', 'Linux', 'AWS', 'GitHub Actions', 'Nginx', 'Bash'],
    isActive: true,
    createdBy: 'usr_admin_001',
    createdAt: '2026-12-14T14:20:00.000Z',
  },
  {
    _id: 'job_105',
    title: 'Data & Business Intelligence Analyst',
    company: 'Deloitte USI',
    description:
      'Analyze campus and enterprise datasets, author optimized SQL queries, and build executive KPI dashboards.',
    requiredSkills: ['SQL', 'Python', 'Pandas', 'Power BI', 'Excel', 'Statistics'],
    isActive: true,
    createdBy: 'usr_admin_001',
    createdAt: '2026-12-15T10:05:00.000Z',
  },
  {
    _id: 'job_106',
    title: 'Junior AI / LLM Application Engineer',
    company: 'Freshworks',
    description:
      'Integrate structured LLM outputs, prompt evaluation pipelines, and retrieval-augmented search into SaaS workflows.',
    requiredSkills: ['Python', 'Node.js', 'REST APIs', 'Prompt Engineering', 'Vector DB', 'JSON Schema'],
    isActive: true,
    createdBy: 'usr_admin_001',
    createdAt: '2026-12-16T16:45:00.000Z',
  },
  {
    _id: 'job_107',
    title: 'QA Automation Engineer',
    company: 'Cognizant GenC Next',
    description:
      'Build end-to-end API and UI test suites with Playwright/Cypress and integrate regression checks into CI.',
    requiredSkills: ['JavaScript', 'Playwright', 'Cypress', 'Postman', 'Git', 'SQL'],
    isActive: true,
    createdBy: 'usr_admin_001',
    createdAt: '2026-12-17T07:50:00.000Z',
  },
];

export const INITIAL_RESUME_SCANS = [
  {
    _id: 'scan_201',
    userId: 'usr_student_101',
    jobRoleId: 'job_101',
    jobTitle: 'Full Stack MERN Developer',
    company: 'Infosys FinTech Labs',
    fileName: 'Aarav_Sharma_MCA_Resume.pdf',
    heuristicScore: 83,
    matchedSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'JavaScript'],
    missingSkills: ['Tailwind CSS'],
    feedback:
      'Strong MERN project foundation with clear REST API ownership. Adding utility-first styling examples with Tailwind CSS will align your profile even closer to the JD.',
    createdAt: '2026-12-16T13:15:00.000Z',
  },
  {
    _id: 'scan_202',
    userId: 'usr_student_101',
    jobRoleId: 'job_102',
    jobTitle: 'Backend Software Engineer (Node.js)',
    company: 'Razorpay Campus',
    fileName: 'Aarav_Sharma_MCA_Resume.pdf',
    heuristicScore: 67,
    matchedSkills: ['Node.js', 'Express', 'MongoDB', 'REST APIs'],
    missingSkills: ['Redis', 'Docker'],
    feedback:
      'Solid backend fundamentals in Node.js and Express. Consider highlighting caching strategies (Redis) and containerization (Docker) in your academic projects.',
    createdAt: '2026-12-15T17:40:00.000Z',
  },
  {
    _id: 'scan_203',
    userId: 'usr_student_101',
    jobRoleId: 'job_103',
    jobTitle: 'Frontend React Engineer',
    company: 'Zoho Corp',
    fileName: 'Aarav_Sharma_Frontend_v2.pdf',
    heuristicScore: 75,
    matchedSkills: ['React', 'JavaScript', 'HTML5', 'CSS3'],
    missingSkills: ['Tailwind CSS', 'Accessibility'],
    feedback:
      'Good React component experience. Explicitly mention WCAG/ARIA accessibility practices and responsive Tailwind CSS layouts to strengthen your resume.',
    createdAt: '2026-12-14T10:10:00.000Z',
  },
];

export const INITIAL_BATCH_ANALYTICS = {
  totalStudents: 148,
  totalScans: 412,
  averageHeuristicScore: 72.4,
  activeJobRoles: 7,
  interviewSessionsCompleted: 236,
  topMissingSkills: [
    { skill: 'Docker', missingCount: 89, percentage: 60 },
    { skill: 'Redis', missingCount: 74, percentage: 50 },
    { skill: 'AWS', missingCount: 68, percentage: 46 },
    { skill: 'Accessibility (WCAG)', missingCount: 57, percentage: 39 },
    { skill: 'TypeScript', missingCount: 51, percentage: 34 },
  ],
};

export const MOCK_INTERVIEW_BANK = {
  default: [
    {
      question:
        'Walk me through a full-stack or academic project you built recently. How did you structure your data flow from UI to database?',
      hint: 'Mention architecture layers, state handling, validation, and error paths.',
      keywords: ['api', 'database', 'react', 'node', 'validation', 'state', 'schema'],
    },
    {
      question:
        'How do you secure authentication in a modern web application, and why are httpOnly cookies preferred over localStorage for JWTs?',
      hint: 'Compare XSS vs CSRF risks and mention SameSite / Secure flags.',
      keywords: ['httponly', 'xss', 'csrf', 'cookie', 'jwt', 'samesite', 'token'],
    },
    {
      question:
        'Suppose an API endpoint serving paginated job listings becomes slow as data grows. What indexing or query strategies would you apply?',
      hint: 'Discuss database indexes, projection, pagination limits, and caching.',
      keywords: ['index', 'pagination', 'limit', 'cache', 'query', 'mongodb', 'performance'],
    },
    {
      question:
        'Explain how you handle input validation and unexpected runtime errors in an Express/Node.js backend without leaking sensitive stack traces.',
      hint: 'Touch on schema validation (e.g., Zod), centralized error middleware, and HTTP status codes.',
      keywords: ['zod', 'middleware', 'status', 'validation', 'error', 'try', 'catch'],
    },
    {
      question:
        'If a teammate submits a PR with duplicated business logic across multiple controllers, how would you refactor it cleanly?',
      hint: 'Talk about extracting a shared service layer, single-responsibility helpers, and tests.',
      keywords: ['service', 'helper', 'refactor', 'modular', 'dry', 'test', 'reusable'],
    },
  ],
};
