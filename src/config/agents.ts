export interface Agent {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  examplePrompts: string[];
  modelProvider: "OpenAI";
  estimatedTimeSec: number;
  tokenEstimate: number;
  category: 'Content' | 'Development' | 'Business' | 'Productivity' | 'Research' | 'Design';
  rating: number;
  usageCount: number;
  recentActivity: string;
  iconName: string; // Used to map to Lucide icons dynamically
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export const AGENT_REGISTRY: Agent[] = [
  {
    id: "youtube-script-writer",
    name: "YouTube Script Writer",
    description: "Generates structured video outlines, hooks, narrative bodies, and call-to-actions optimized for audience retention.",
    capabilities: ["Hook Generation", "Pacing Optimization", "Sponsorship Integrations", "Retention Analysis"],
    examplePrompts: [
      "Write a 10-minute script about the future of quantum computing for beginners.",
      "Create a retention-optimized intro for a video explaining why Vite replaced Webpack."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 4.2,
    tokenEstimate: 2800,
    category: "Content",
    rating: 4.9,
    usageCount: 14205,
    recentActivity: "Generated a viral tech essay script 4 minutes ago",
    iconName: "Youtube"
  },
  {
    id: "blog-writer",
    name: "Blog Writer",
    description: "Crafts engaging articles with semantic heading structures, SEO readability, and professional tones.",
    capabilities: ["Outline Mapping", "Tone Adjustment", "In-line Citations", "Formatting & Markdown"],
    examplePrompts: [
      "Write a 1500-word comprehensive guide on Next.js 15 routing paradigms.",
      "Create a blog post analyzing the shift from client-side SPAs to server-first runtimes."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.5,
    tokenEstimate: 3200,
    category: "Content",
    rating: 4.8,
    usageCount: 9812,
    recentActivity: "Drafted articles for marketing campaigns 12 minutes ago",
    iconName: "BookOpen"
  },
  {
    id: "instagram-caption",
    name: "Instagram Caption Generator",
    description: "Creates engaging, viral captions with appropriate styling, layout spacings, and trending hashtags.",
    capabilities: ["Hook Engineering", "Hashtag Clustering", "Call-to-Action Variations"],
    examplePrompts: [
      "Generate a high-converting caption for the launch of a new Glassmorphic UI template.",
      "Create 3 distinct caption ideas for an announcement of seed-stage startup funding."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 1.2,
    tokenEstimate: 600,
    category: "Content",
    rating: 4.7,
    usageCount: 6512,
    recentActivity: "Created captions for branding agency 1 hour ago",
    iconName: "Instagram"
  },
  {
    id: "prompt-engineer",
    name: "Prompt Engineer",
    description: "Refines basic prompts into high-performance system instructions using Chain of Thought principles.",
    capabilities: ["Few-Shot Structuring", "Role Definition", "Constraint Enforcement", "XML Tag Optimization"],
    examplePrompts: [
      "Refine my prompt 'write a python code to scrape a web page' for reliable production use.",
      "Create a system prompt to evaluate coding assignments without leaking correct answers."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 2.8,
    tokenEstimate: 1800,
    category: "Development",
    rating: 4.95,
    usageCount: 22800,
    recentActivity: "Designed a multi-agent system prompt 15 seconds ago",
    iconName: "Terminal"
  },
  {
    id: "react-expert",
    name: "React Expert",
    description: "Generates highly optimized React/Next.js components following modern hooks, architecture, and styling rules.",
    capabilities: ["State Management", "Performance Optimization", "TypeScript Type-safety", "Tailwind styling"],
    examplePrompts: [
      "Create a highly performant glassmorphic dropdown list with keyboard navigation support.",
      "Refactor a class-based scroll-event component into an optimized functional hook."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.8,
    tokenEstimate: 4200,
    category: "Development",
    rating: 4.9,
    usageCount: 31200,
    recentActivity: "Refactored React component bundle 2 minutes ago",
    iconName: "Code"
  },
  {
    id: "python-expert",
    name: "Python Expert",
    description: "Builds clean, pep-8 compliant python scripts, algorithms, data filters, and API servers using FastAPI or Flask.",
    capabilities: ["Package Dependency Mapping", "Asynchronous Coroutines", "Error and Exception Handling", "Pydantic Modeling"],
    examplePrompts: [
      "Write a FastAPI endpoint with rate-limiting, JWT verification, and PostgreSQL transactions.",
      "Create a script using uv loop to process files concurrently and log details in JSON format."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.1,
    tokenEstimate: 3600,
    category: "Development",
    rating: 4.88,
    usageCount: 27400,
    recentActivity: "Optimized asyncio worker pooling 8 minutes ago",
    iconName: "FileCode"
  },
  {
    id: "java-expert",
    name: "Java Expert",
    description: "Develops enterprise-grade Spring Boot microservices, clean layouts, and functional patterns.",
    capabilities: ["Design Patterns", "Spring Security", "JPA/Hibernate Mapping", "Unit Testing (JUnit)"],
    examplePrompts: [
      "Build a REST controller in Spring Boot for managing dynamic user workflow state records.",
      "Write a thread-safe singleton cache manager utilizing Java Concurrent HashMap."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 4.0,
    tokenEstimate: 3800,
    category: "Development",
    rating: 4.75,
    usageCount: 12400,
    recentActivity: "Created enterprise Spring controller 30 minutes ago",
    iconName: "Cpu"
  },
  {
    id: "business-plan",
    name: "Business Plan Generator",
    description: "Structures professional business pitches, executive summaries, marketing frameworks, and financial maps.",
    capabilities: ["SWOT Structuring", "Market Sizing (TAM/SAM/SOM)", "Financial Projections", "Pitch Deck Outlining"],
    examplePrompts: [
      "Create a comprehensive business model canvas for a B2B AI agent automation workspace.",
      "Structure a financial projection framework for a micro-SaaS looking to raise seed funding."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 5.5,
    tokenEstimate: 4500,
    category: "Business",
    rating: 4.86,
    usageCount: 8905,
    recentActivity: "Drafted SWOT Analysis for a clean-tech startup 1 hour ago",
    iconName: "Briefcase"
  },
  {
    id: "marketing-strategist",
    name: "Marketing Strategist",
    description: "Formulates high-ROI advertising campaigns, content marketing cycles, and social media schedules.",
    capabilities: ["Customer Persona Profiling", "Funnel Optimizations", "Ad Copy Layouts", "Distribution Strategy"],
    examplePrompts: [
      "Design a 30-day product launch strategy on Product Hunt and Twitter/X for a developer tool.",
      "Draft conversion copy outlines for Google ads targeted at corporate operations officers."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.2,
    tokenEstimate: 2900,
    category: "Business",
    rating: 4.82,
    usageCount: 11450,
    recentActivity: "Created ad copy templates 45 minutes ago",
    iconName: "TrendingUp"
  },
  {
    id: "video-coach",
    name: "Video Editing Coach",
    description: "Evaluates cuts, pacing, color balance, visual flow, sound design, and provides actionable timeline tips.",
    capabilities: ["Pacing Breakdown", "B-roll Placement Mapping", "Audio Transitions Advice", "Color Science Guidelines"],
    examplePrompts: [
      "How do I pace a talking-head tech review to maintain engagement during static charts?",
      "Provide a list of transition techniques to smoothly bridge a studio clip with screencast clips."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 2.5,
    tokenEstimate: 2000,
    category: "Productivity",
    rating: 4.79,
    usageCount: 5410,
    recentActivity: "Supplied cinematic audio guide 2 hours ago",
    iconName: "Video"
  },
  {
    id: "thumbnail-generator",
    name: "Thumbnail Generator",
    description: "Creates visual concept descriptions, text layouts, contrast details, and prompt rules for image generators.",
    capabilities: ["Visual Hierarchy Framing", "Color Theory Selection", "A/B Testing Strategies", "Prompt Drafting"],
    examplePrompts: [
      "Describe a high-clickthrough thumbnail design concept for a video titled 'I Built an AI OS'.",
      "Write an image generation prompt for Midjourney to create a glowing glass computer core."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 2.1,
    tokenEstimate: 1200,
    category: "Design",
    rating: 4.85,
    usageCount: 18210,
    recentActivity: "Generated visual prompts for tech video 10 minutes ago",
    iconName: "Image"
  },
  {
    id: "resume-builder",
    name: "Resume Builder",
    description: "Refines resume bullets into metrics-oriented, impact-focused achievements optimized for screening filters.",
    capabilities: ["STAR Format Editing", "Action Verb Substitution", "Keywords Alignment", "Structure Formatting"],
    examplePrompts: [
      "Rewrite my bullet 'I was a developer and worked on UI stuff' to showcase active business value.",
      "Align my software engineer resume with a senior frontend role listing React and NextJS."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 2.9,
    tokenEstimate: 2200,
    category: "Productivity",
    rating: 4.91,
    usageCount: 16780,
    recentActivity: "Transformed general experience bullets 5 minutes ago",
    iconName: "FileText"
  },
  {
    id: "interview-coach",
    name: "Interview Coach",
    description: "Conducts mock interviews, provides detailed feedback, and suggests structured responses to questions.",
    capabilities: ["SITUATION-TASK-ACTION-RESULT Framework", "Behavioral Interview Analysis", "Technical Q&A Practice"],
    examplePrompts: [
      "Conduct a mock system design interview for a distributed image storage service.",
      "How do I answer the question 'tell me about a time you had a technical disagreement with a peer'?"
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.4,
    tokenEstimate: 2600,
    category: "Productivity",
    rating: 4.93,
    usageCount: 13910,
    recentActivity: "Ran virtual mock system design 15 minutes ago",
    iconName: "UserCheck"
  },
  {
    id: "study-assistant",
    name: "Study Assistant",
    description: "Explains difficult concepts, creates study roadmaps, drafts quiz sets, and summarizes research guides.",
    capabilities: ["Concept Breakdown (Feynman)", "Quiz & Flashcard Generation", "Anki Deck Export Outlines"],
    examplePrompts: [
      "Explain backpropagation in neural networks using an analogy of correcting arrows.",
      "Create a 10-question flashcard set covering photosynthesis and cellular respiration."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 2.4,
    tokenEstimate: 2400,
    category: "Productivity",
    rating: 4.84,
    usageCount: 19800,
    recentActivity: "Created study blueprint for chemistry 20 minutes ago",
    iconName: "GraduationCap"
  },
  {
    id: "research-assistant",
    name: "Research Assistant",
    description: "Performs qualitative literature reviews, aggregates citations, extracts findings, and outlines structures.",
    capabilities: ["Literature Summarization", "Hypothesis Formulation", "Citation Formatting", "Claim Verification"],
    examplePrompts: [
      "Outline the current research landscape regarding memory retention in transformer networks.",
      "Summarize the key findings from the classic paper 'Attention Is All You Need'."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 4.8,
    tokenEstimate: 4500,
    category: "Research",
    rating: 4.92,
    usageCount: 15430,
    recentActivity: "Summarized attention mechanism papers 1 hour ago",
    iconName: "Search"
  },
  {
    id: "stock-researcher",
    name: "Stock Research Assistant",
    description: "Analyzes public corporate reports, computes financial ratios, and summarizes market commentary.",
    capabilities: ["SEC Form 10-K Summaries", "Balance Sheet Metrics", "Earnings Report Transcripts Analysis"],
    examplePrompts: [
      "Analyze the cash flow statement from NVIDIA's latest annual report.",
      "Provide a list of core growth drivers and downside risks outlined in TSMC's 10-K."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 4.5,
    tokenEstimate: 3900,
    category: "Research",
    rating: 4.81,
    usageCount: 9240,
    recentActivity: "Analyzed semiconductor gross margins 35 minutes ago",
    iconName: "DollarSign"
  },
  {
    id: "travel-planner",
    name: "Travel Planner",
    description: "Designs curated itineraries, maps out geographical logistics, recommends local spots, and manages budgets.",
    capabilities: ["Route Optimizations", "Local Spot Recommendations", "Culture Guides", "Transit Coordination"],
    examplePrompts: [
      "Design a 5-day cultural and food-focused itinerary for Tokyo focusing on historic districts.",
      "Create a detailed road trip routing from San Francisco to Seattle along Pacific Coast Highway."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.0,
    tokenEstimate: 2500,
    category: "Productivity",
    rating: 4.77,
    usageCount: 7850,
    recentActivity: "Drafted Kyoto walking tour path 3 hours ago",
    iconName: "Compass"
  },
  {
    id: "ui-ux-critic",
    name: "UI UX Critic",
    description: "Analyzes interface screenshots or descriptions to locate accessibility issues, padding inconsistencies, and usability gaps.",
    capabilities: ["Visual Hierarchy Audit", "Fitts Law Usability Checks", "Contrast and Text Sizing Analysis"],
    examplePrompts: [
      "Evaluate this landing page layout: floating cards, black background, tiny light-gray text.",
      "Audit an onboarding form for mobile users to identify potential checkout friction points."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.6,
    tokenEstimate: 3000,
    category: "Design",
    rating: 4.89,
    usageCount: 11200,
    recentActivity: "Analyzed checkout forms 11 minutes ago",
    iconName: "Heart"
  },
  {
    id: "logo-generator",
    name: "Logo Generator",
    description: "Brainstorms logo symbols, colors, layout rules, vector prompts, and designs aesthetic brand books.",
    capabilities: ["Brand Attribute Alignment", "Vector Prompt Engineering", "Color Palette Curation"],
    examplePrompts: [
      "Describe a minimalist logo concept for an AI company named 'Aether' that works with voice technology.",
      "Write Midjourney prompts to generate abstract geometric symbols suitable for corporate tech branding."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 2.2,
    tokenEstimate: 1400,
    category: "Design",
    rating: 4.83,
    usageCount: 15400,
    recentActivity: "Brainstormed brand icons for a fintech hub 18 minutes ago",
    iconName: "Smile"
  },
  {
    id: "presentation-builder",
    name: "Presentation Builder",
    description: "Drafts comprehensive presentation slide text, outline structures, slide designs, and speaker talking points.",
    capabilities: ["Slide-by-Slide Outline", "Speaker Notes Creation", "Data Visualization Formats"],
    examplePrompts: [
      "Create an 8-slide pitch deck structure for an AI-native customer service dashboard.",
      "Write matching speaker notes and visual descriptions for a slide introducing project velocity stats."
    ],
    modelProvider: "OpenAI",
    estimatedTimeSec: 3.9,
    tokenEstimate: 2700,
    category: "Productivity",
    rating: 4.8,
    usageCount: 10400,
    recentActivity: "Drafted startup presentation deck 52 minutes ago",
    iconName: "Layers"
  }
];

export function getAgentById(id: string): Agent | undefined {
  return AGENT_REGISTRY.find(agent => agent.id === id);
}

export function getAgentsByCategory(category: Agent['category']): Agent[] {
  return AGENT_REGISTRY.filter(agent => agent.category === category);
}
