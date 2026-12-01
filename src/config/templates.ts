import { Workflow } from "@/lib/services/db";

export const WORKFLOW_TEMPLATES: Workflow[] = [
  {
    id: "template-viral-content",
    name: "🚀 Viral Content Pipeline",
    description: "Chain agents together to turn raw topics into retentive scripts and social media posts.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    steps: [
      {
        id: "step-viral-1",
        agentId: "prompt-engineer",
        name: "Topic Refinement & Angles",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.7,
        maxTokens: 2000,
        input: "How AI automation pipelines work for modern developers",
        status: "idle"
      },
      {
        id: "step-viral-2",
        agentId: "youtube-script-writer",
        name: "Retentive Script Drafting",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.7,
        maxTokens: 2000,
        input: "",
        status: "idle"
      },
      {
        id: "step-viral-3",
        agentId: "marketing-strategist",
        name: "Social Media Campaign Post",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.7,
        maxTokens: 2000,
        input: "",
        status: "idle"
      }
    ]
  },
  {
    id: "template-seo-blog",
    name: "✍️ Blog & SEO Master Pipeline",
    description: "Generate high-ranking articles with research, outline, full draft, and keyword optimization.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    steps: [
      {
        id: "step-seo-1",
        agentId: "blog-writer",
        name: "Comprehensive Outline",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.6,
        maxTokens: 2000,
        input: "Top 10 Web Development Trends in 2026",
        status: "idle"
      },
      {
        id: "step-seo-2",
        agentId: "blog-writer",
        name: "Full Article Content Writer",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.7,
        maxTokens: 3000,
        input: "",
        status: "idle"
      },
      {
        id: "step-seo-3",
        agentId: "prompt-engineer",
        name: "SEO & Meta Description Enhancer",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.5,
        maxTokens: 1000,
        input: "",
        status: "idle"
      }
    ]
  },
  {
    id: "template-code-audit",
    name: "💻 Code Audit & Refactor",
    description: "Analyze code for performance bottlenecks, security vulnerabilities, and produce clean refactored code.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    steps: [
      {
        id: "step-code-1",
        agentId: "react-expert",
        name: "Architecture & Performance Audit",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.3,
        maxTokens: 2000,
        input: `function fetchData() { fetch('/api/data').then(res => res.json()).then(data => console.log(data)); }`,
        status: "idle"
      },
      {
        id: "step-code-2",
        agentId: "python-expert",
        name: "Security & Optimization Refactor",
        provider: "openai",
        model: "gpt-4o-mini",
        temperature: 0.2,
        maxTokens: 2500,
        input: "",
        status: "idle"
      }
    ]
  }
];
