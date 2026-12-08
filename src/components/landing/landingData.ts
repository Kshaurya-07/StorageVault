export interface OrbitCardItem {
  title: string;
  badge: string;
  description: string;
  highlight?: boolean;
}

export interface ShowcaseRowItem {
  href: string;
  title: string;
  tags: [string, string];
  description: string;
  ctaLabel: string;
  previewTitle: string;
  previewSubtitle: string;
  serifHeading?: boolean;
  canvasMode: number;
}

export interface StepCardItem {
  stepLabel: string;
  title: string;
  description: string;
  bullets: string[];
  ctaLabel: string;
  ctaHref: string;
  featured?: boolean;
  requiredBadge?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const MARQUEE_ITEMS: readonly string[] = [
  "Documents",
  "Images",
  "Videos",
  "Audio",
  "Archives",
  "Favorites",
  "Tags",
  "Analytics",
];

export const ORBIT_CARDS: readonly OrbitCardItem[] = [
  {
    title: "Documents",
    badge: "Docs",
    description: "Notes, PDFs and invoices in one place.",
  },
  {
    title: "Images",
    badge: "Photos",
    description: "Previewed instantly in the browser.",
  },
  {
    title: "Videos",
    badge: "Media",
    description: "Streamed from Saved Messages.",
  },
  {
    title: "Audio",
    badge: "Sound",
    description: "Play it without downloading.",
    highlight: true,
  },
  {
    title: "Archives",
    badge: "Zip",
    description: "Up to 50 GB with split uploads.",
  },
  {
    title: "Favorites",
    badge: "Starred",
    description: "Pin the files you reach for most.",
  },
  {
    title: "Tags",
    badge: "Labels",
    description: "Searchable custom metadata.",
  },
  {
    title: "Analytics",
    badge: "Usage",
    description: "Size, category and recent uploads.",
  },
];

export const SERVICE_NAV_ITEMS: readonly { num: string; label: string }[] = [
  { num: "01", label: "Upload" },
  { num: "02", label: "AI search" },
  { num: "03", label: "Organise" },
  { num: "04", label: "Preview" },
];

export const SHOWCASE_ROWS: readonly ShowcaseRowItem[] = [
  {
    href: "/register",
    title: "AI search",
    tags: ["Search", "Filters"],
    description:
      "Find files by describing them. No training on your files or queries.",
    ctaLabel: "Try it ↗",
    previewTitle: "Find PDFs from last week.",
    previewSubtitle: "Any language → search filters",
    serifHeading: true,
    canvasMode: 0,
  },
  {
    href: "/register",
    title: "Instant previews",
    tags: ["Preview", "Stream"],
    description:
      "Text, code, images and audio open in a modal, streamed on demand.",
    ctaLabel: "Open a file ↗",
    previewTitle: "See it before you save it.",
    previewSubtitle: "No local download",
    serifHeading: false,
    canvasMode: 3,
  },
  {
    href: "/privacy",
    title: "Isolated accounts",
    tags: ["Security", "Sessions"],
    description:
      "Salted password hashes, secure cookies and queries scoped to your user ID.",
    ctaLabel: "Read our privacy & security ↗",
    previewTitle: "Yours, and only yours.",
    previewSubtitle: "Per-user isolation",
    serifHeading: true,
    canvasMode: 2,
  },
];

export const STEP_CARDS: readonly StepCardItem[] = [
  {
    stepLabel: "Step one",
    title: "Account",
    description: "Sign up with your email and a password.",
    bullets: [
      "Salted password hashing",
      "Isolated user partition",
      "Secure session cookies",
    ],
    ctaLabel: "Create account",
    ctaHref: "/register",
  },
  {
    stepLabel: "Step two",
    title: "Connect",
    description: "Link your personal Telegram account.",
    bullets: [
      "Official MTProto session",
      "Stored in your Saved Messages",
      "Session encrypted at rest",
    ],
    ctaLabel: "Sign in & connect",
    ctaHref: "/login",
    featured: true,
    requiredBadge: "Required",
  },
  {
    stepLabel: "Step three",
    title: "Upload",
    description: "Drop files in, then search them.",
    bullets: [
      "Up to 50 GB per file",
      "Tags, stars and categories",
      "Preview in the browser",
    ],
    ctaLabel: "How we handle your files ↗",
    ctaHref: "/privacy",
  },
];

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Where are my files stored?",
    answer:
      "In your own Telegram Saved Messages. StorageVault keeps names, sizes, tags and message IDs so it can search and sort.",
  },
  {
    question: "Is there a size limit?",
    answer:
      "Up to 2 GB directly, or up to 50 GB via resumable split uploads. Telegram’s own limits and policies still apply to your account.",
  },
  {
    question: "Can you read my files?",
    answer:
      "Files pass through server memory between your browser and Telegram and are not saved to disk. They are not end-to-end encrypted.",
  },
  {
    question: "Can I delete my account?",
    answer:
      "Yes, from Settings. Your records and sessions are wiped; files stay in Telegram.",
  },
];
