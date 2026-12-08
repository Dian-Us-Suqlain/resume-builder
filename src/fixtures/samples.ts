/**
 * Invented sample resumes. These people do not exist: emails are @example.com, links go to
 * example.com and phone numbers are from the UK range reserved for drama (07700 900xxx).
 * Used by the "Try with a sample" button, the template gallery and the tests.
 */
import { normalizeResume, type Resume } from "@/lib/resume/schema";

/** A junior software developer: should fit on one page. */
export const juniorSample: Resume = normalizeResume({
  basics: {
    name: "Alex Morgan",
    label: "Junior Software Developer",
    email: "alex.morgan@example.com",
    phone: "+44 7700 900123",
    url: "https://example.com/alex",
    summary:
      "Junior developer with a year of professional experience building web apps in TypeScript and React. Enjoys turning vague requirements into small, well-tested features, and writing documentation people actually read.",
    location: { city: "Manchester", region: "", countryCode: "GB" },
    profiles: [{ network: "GitHub", username: "alexm", url: "https://example.com/code/alexm" }],
  },
  work: [
    {
      name: "Brightwave Studio",
      position: "Junior Developer",
      location: "Manchester",
      startDate: "2025-01",
      endDate: "Present",
      highlights: [
        "Built the booking flow for a clinic web app used by 40 clinics, cutting phone bookings by a third.",
        "Added end-to-end tests to the checkout, catching two payment bugs before release.",
        "Improved page load time from 4.1 s to 1.6 s by lazy-loading images and splitting bundles.",
      ],
    },
    {
      name: "Northside Library",
      position: "Digital Volunteer",
      startDate: "2023-06",
      endDate: "2024-12",
      highlights: [
        "Taught weekly coding sessions for teenagers; 25 learners finished their first project.",
      ],
    },
  ],
  education: [
    {
      institution: "University of Manchester",
      studyType: "BSc",
      area: "Computer Science",
      startDate: "2021",
      endDate: "2024",
      score: "First Class Honours",
      courses: ["Final project: an accessible timetable app for students with dyslexia."],
    },
  ],
  skills: [
    { name: "Languages", keywords: ["TypeScript", "JavaScript", "Python", "SQL"] },
    { name: "Tools", keywords: ["React", "Next.js", "Node.js", "PostgreSQL", "Playwright", "Git"] },
  ],
  projects: [
    {
      name: "Bus Buddy",
      description: "A small app that shows live bus times for the stop you are standing at.",
      url: "https://example.com/alex/bus-buddy",
      highlights: ["Used by 300 people a week; built with React and a public transport API."],
    },
  ],
  languages: [
    { language: "English", fluency: "Native" },
    { language: "Spanish", fluency: "Conversational" },
  ],
  meta: { layout: { order: ["summary", "work", "education", "skills", "projects", "languages"] } },
});

/** An experienced product manager: a little over one page at normal spacing. */
export const experiencedSample: Resume = normalizeResume({
  basics: {
    name: "Sara Malik",
    label: "Senior Product Manager",
    email: "sara.malik@example.com",
    phone: "+44 7700 900456",
    url: "https://example.com/sara",
    summary:
      "Product manager with nine years of experience in fintech and e-commerce. Leads cross-functional teams from discovery to launch, with a track record of growing revenue through careful experimentation and clear communication with engineering, design and leadership.",
    location: { city: "London", region: "", countryCode: "GB" },
    profiles: [{ network: "Portfolio", username: "", url: "https://example.com/sara/work" }],
  },
  work: [
    {
      name: "Ledgerly",
      position: "Senior Product Manager",
      location: "London",
      startDate: "2022-04",
      endDate: "Present",
      summary: "Payments platform for small businesses, 120,000 customers.",
      highlights: [
        "Led the redesign of onboarding, raising activation from 41% to 58% within two quarters.",
        "Launched instant payouts in four markets, adding £3.2M in annual recurring revenue.",
        "Introduced a quarterly discovery process that cut abandoned projects by half.",
        "Mentored three associate product managers, two of whom were promoted.",
        "Worked with legal and compliance teams to ship open-banking features ahead of a regulatory deadline.",
      ],
    },
    {
      name: "Cartwheel Retail",
      position: "Product Manager",
      location: "London",
      startDate: "2019-01",
      endDate: "2022-03",
      highlights: [
        "Owned search and discovery for a marketplace with 2 million monthly visitors.",
        "Ran more than 60 A/B tests; the winning changes increased conversion by 9%.",
        "Built a returns self-service flow that reduced support tickets by 22%.",
        "Defined product metrics with the data team and created the first company-wide dashboard.",
      ],
    },
    {
      name: "Brightpath Consulting",
      position: "Business Analyst",
      location: "Birmingham",
      startDate: "2016-09",
      endDate: "2018-12",
      highlights: [
        "Mapped processes for three retail banking clients and wrote requirements for their digital teams.",
        "Automated weekly reporting, saving each consultant around four hours a week.",
        "Presented findings to client leadership teams and turned them into prioritised roadmaps.",
      ],
    },
    {
      name: "Harbour Insurance",
      position: "Graduate Analyst",
      location: "Bristol",
      startDate: "2015-09",
      endDate: "2016-08",
      highlights: [
        "Rotated through pricing, claims and customer service; built a claims backlog tracker still in use.",
        "Supported the move of 30,000 policies to a new administration system.",
      ],
    },
  ],
  education: [
    {
      institution: "London School of Economics",
      studyType: "MSc",
      area: "Management and Strategy",
      startDate: "2014",
      endDate: "2015",
      courses: ["Dissertation on pricing experiments in subscription businesses."],
    },
    {
      institution: "University of Leeds",
      studyType: "BA",
      area: "Economics",
      startDate: "2011",
      endDate: "2014",
      score: "2:1",
    },
  ],
  skills: [
    {
      name: "Product",
      keywords: ["Discovery", "Roadmapping", "Experimentation", "Pricing", "Analytics"],
    },
    { name: "Tools", keywords: ["SQL", "Amplitude", "Figma", "Jira", "Looker"] },
    { name: "Leadership", keywords: ["Stakeholder management", "Mentoring", "Hiring"] },
  ],
  certificates: [
    { name: "Certified Scrum Product Owner", issuer: "Scrum Alliance", date: "2019-05" },
    { name: "Product Analytics Certification", issuer: "Example Academy", date: "2021-11" },
  ],
  languages: [
    { language: "English", fluency: "Native" },
    { language: "Urdu", fluency: "Fluent" },
    { language: "French", fluency: "Intermediate" },
  ],
  awards: [
    { title: "Product Leader of the Year", awarder: "Example Fintech Awards", date: "2024" },
  ],
  meta: {
    layout: {
      order: ["summary", "work", "education", "skills", "certificates", "languages", "awards"],
    },
  },
});

/** A designer with several free-text custom sections. */
export const customSample: Resume = normalizeResume({
  basics: {
    name: "Jordan Łukasz Ferreira",
    label: "Product Designer",
    email: "jordan@example.com",
    phone: "+44 7700 900789",
    summary:
      "Designer who cares about clear, inclusive interfaces. Five years designing mobile apps for health and education.",
    location: { city: "Leeds", region: "", countryCode: "GB" },
  },
  work: [
    {
      name: "Clearleaf Health",
      position: "Product Designer",
      startDate: "Mar 2021",
      endDate: "Present",
      highlights: [
        "Designed a medication reminder app rated 4.8 stars by 50,000 users.",
        "Ran accessibility reviews with screen-reader users before every release.",
      ],
    },
  ],
  education: [
    {
      institution: "Leeds Arts University",
      studyType: "BA",
      area: "Graphic Design",
      startDate: "2016",
      endDate: "2019",
    },
  ],
  meta: {
    customSections: [
      {
        id: "talks",
        title: "Talks",
        content:
          "- **Designing for tired people**, Example Design Conference 2024\n- _Plain language in health apps_, Leeds UX Meetup 2023",
      },
      {
        id: "interests",
        title: "Interests",
        content:
          "Bouldering, risograph printing and community gardening. Portfolio at www.example.com/jordan.",
      },
    ],
    layout: { order: ["summary", "work", "custom:talks", "education", "custom:interests"] },
  },
});

export const SAMPLES = {
  junior: juniorSample,
  experienced: experiencedSample,
  custom: customSample,
};
