// Mock data for the UI concept. Not connected to the API or database.
// Source titles and passages are illustrative placeholders, not verified quotes.

import type { Job } from "./types";

const ragEval: Job = {
  id: "rag-evaluation",
  query: "What are the most effective methods for evaluating RAG systems?",
  depth: "standard",
  status: "completed",
  created: "Today, 09:12",
  createdShort: "09:12",
  elapsedSec: 252,
  plan: [
    { question: "Which metrics measure retrieval quality in RAG pipelines?", evidence: 9, state: "covered" },
    { question: "How is the faithfulness of generated answers measured?", evidence: 11, state: "covered" },
    { question: "How reliable are LLM-as-a-judge evaluations?", evidence: 6, state: "covered" },
    { question: "Which benchmarks and frameworks are used in practice?", evidence: 8, state: "covered" },
    { question: "What are the known weaknesses of current evaluation methods?", evidence: 5, state: "covered" },
  ],
  metrics: { candidates: 47, read: 14, skipped: 2, llmCalls: 63, cost: 0.41 },
  events: [
    { time: "09:12:04", stage: "system", tone: "info", message: "Job picked up by a worker" },
    { time: "09:12:15", stage: "planning", tone: "success", message: "Planned 5 sub-questions" },
    { time: "09:12:21", stage: "searching", tone: "info", message: "Searching", detail: "“RAG evaluation metrics faithfulness context relevance”" },
    { time: "09:12:26", stage: "searching", tone: "info", message: "Searching", detail: "“LLM as a judge reliability agreement with humans”" },
    { time: "09:12:33", stage: "searching", tone: "info", message: "Searching", detail: "“retrieval augmented generation benchmark”" },
    { time: "09:12:58", stage: "searching", tone: "success", message: "Found 47 candidates, selected 16", detail: "6 duplicates merged" },
    { time: "09:13:40", stage: "reading", tone: "warning", message: "Skipped 2 sources", detail: "1 paywalled, 1 low credibility" },
    { time: "09:14:22", stage: "reading", tone: "success", message: "Read 14 sources", detail: "212 chunks, 39 marked as evidence" },
    { time: "09:15:02", stage: "analyzing", tone: "warning", message: "1 conflict found", detail: "Whether LLM judges can replace human review" },
    { time: "09:15:39", stage: "writing", tone: "info", message: "Writing report" },
    { time: "09:16:14", stage: "verifying", tone: "success", message: "Verified 31 claims", detail: "2 rewritten, 1 removed" },
    { time: "09:16:16", stage: "system", tone: "success", message: "Completed" },
  ],
  sources: [
    {
      id: "s1", n: 1, title: "RAGAS: Automated Evaluation of Retrieval Augmented Generation",
      domain: "arxiv.org", publisher: "arXiv", year: "2023", kind: "paper", status: "read", chunks: 18, evidence: 7,
      passage: "We propose a reference-free framework that scores a RAG pipeline along three dimensions: faithfulness of the answer to the retrieved context, relevance of the answer to the question, and relevance of the retrieved context itself.",
    },
    {
      id: "s2", n: 2, title: "ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems",
      domain: "arxiv.org", publisher: "arXiv", year: "2023", kind: "paper", status: "read", chunks: 22, evidence: 5,
      passage: "Lightweight judges fine-tuned on synthetic data, combined with a small set of human-annotated points for prediction-powered inference, produce confidence intervals on context relevance, answer faithfulness and answer relevance.",
    },
    {
      id: "s3", n: 3, title: "Benchmarking Large Language Models in Retrieval-Augmented Generation",
      domain: "arxiv.org", publisher: "arXiv", year: "2023", kind: "paper", status: "read", chunks: 16, evidence: 4,
      passage: "The benchmark tests four abilities: noise robustness, negative rejection, information integration and counterfactual robustness. Models struggled most with rejecting questions when no retrieved document contained the answer.",
    },
    {
      id: "s4", n: 4, title: "Evaluating Retrieval Quality in Retrieval-Augmented Generation",
      domain: "arxiv.org", publisher: "arXiv", year: "2024", kind: "paper", status: "read", chunks: 14, evidence: 5,
      passage: "Traditional relevance judgments correlate weakly with downstream RAG performance. Scoring each retrieved document by whether the generator answers correctly when given that document alone correlates more strongly with end-to-end results.",
    },
    {
      id: "s5", n: 5, title: "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena",
      domain: "arxiv.org", publisher: "arXiv", year: "2023", kind: "paper", status: "read", chunks: 20, evidence: 4,
      passage: "Strong LLM judges reached agreement with human preferences comparable to the agreement between humans, though they showed position bias, verbosity bias and a tendency to favor their own outputs.",
    },
    {
      id: "s6", n: 6, title: "Seven Failure Points When Engineering a Retrieval Augmented Generation System",
      domain: "arxiv.org", publisher: "arXiv", year: "2024", kind: "paper", status: "read", chunks: 12, evidence: 4,
      passage: "Validation of a RAG system is only feasible during operation; robustness evolves rather than being designed in at the start, and many failures only appear with real user queries.",
    },
    {
      id: "s7", n: 7, title: "RAG Evaluation: building a synthetic test set and an LLM judge",
      domain: "huggingface.co", publisher: "Hugging Face", year: "2024", kind: "docs", status: "read", chunks: 15, evidence: 3,
      passage: "Generate question–answer pairs from your own documents, filter them with critique agents, then grade system outputs with a judge using a rubric with explicit score descriptions.",
    },
    {
      id: "s8", n: 8, title: "Evaluating a RAG pipeline: retrieval and response evaluation",
      domain: "docs.llamaindex.ai", publisher: "LlamaIndex", year: "2025", kind: "docs", status: "read", chunks: 11, evidence: 3,
      passage: "Evaluate retrieval and generation separately: hit rate and MRR for retrieved nodes against a labeled set, and faithfulness and relevancy for responses.",
    },
    { id: "s9", title: "A survey of evaluation of retrieval-augmented generation", domain: "arxiv.org", publisher: "arXiv", year: "2024", kind: "paper", status: "read", chunks: 26, evidence: 2 },
    { id: "s10", title: "Measuring hallucination in grounded generation", domain: "research.google", publisher: "Google Research", year: "2024", kind: "article", status: "read", chunks: 9, evidence: 1 },
    { id: "s11", title: "Your RAG evals are lying to you", domain: "medium.com", publisher: "Medium", year: "2024", kind: "blog", status: "skipped", skipReason: "Paywalled" },
    { id: "s12", title: "Top 10 RAG evaluation tools ranked", domain: "aitoolsdigest.net", publisher: "AI Tools Digest", year: "2025", kind: "blog", status: "skipped", skipReason: "Low credibility" },
  ],
  report: {
    title: "Evaluating retrieval-augmented generation systems",
    summary:
      "The most effective approach evaluates retrieval and generation separately and then end to end. For retrieval, rank-based metrics on a labeled set remain standard, though document-level utility scores track final answer quality more closely [4][8]. For generation, faithfulness to the retrieved context is the central metric, increasingly scored by LLM judges [1][2]. These judges agree with humans about as well as humans agree with each other, but carry known biases, so a small human-labeled set is still recommended for calibration [2][5].",
    findings: [
      {
        heading: "Retrieval quality",
        paragraphs: [
          "Hit rate and mean reciprocal rank against a labeled question set are the common starting point for measuring whether the right passages are retrieved [8].",
          "Classic relevance labels correlate only weakly with end-to-end performance. Scoring each document by whether the generator answers correctly with that document alone tracks final quality more closely [4].",
        ],
      },
      {
        heading: "Faithfulness and answer relevance",
        paragraphs: [
          "Reference-free frameworks score three properties: whether the answer is supported by the retrieved context, whether it addresses the question, and whether the retrieved context is focused [1].",
          "Fine-tuned lightweight judges combined with a few hundred human annotations can produce confidence intervals rather than single scores [2].",
        ],
      },
      {
        heading: "LLM-as-a-judge",
        paragraphs: [
          "Strong LLM judges matched human preferences at rates comparable to inter-human agreement, but showed position bias, verbosity bias and self-preference [5].",
          { inference: "Taken together, this suggests LLM judges are suitable for regression testing at scale, while periodic human review remains necessary to catch drift in the judge itself." },
        ],
      },
      {
        heading: "Benchmarks and test sets",
        paragraphs: [
          "Public benchmarks probe specific abilities: noise robustness, negative rejection, information integration and counterfactual robustness. Negative rejection was the weakest across models tested [3].",
          "Practitioner guides recommend generating a synthetic test set from your own documents and filtering it with critique steps before use [7].",
        ],
      },
      {
        heading: "Known weaknesses",
        paragraphs: [
          "Many failures appear only with real user queries, so offline evaluation needs to be paired with monitoring in production [6].",
        ],
      },
    ],
    disagreements: [
      {
        topic: "Can LLM judges replace human evaluation?",
        sides: [
          { position: "Largely, yes", text: "Agreement with human preferences reaches inter-annotator levels on open-ended tasks [5]." },
          { position: "Not without calibration", text: "Judge scores need a human-labeled set to produce trustworthy confidence intervals [2]." },
        ],
      },
    ],
    gaps: [
      "Few sources compare evaluation methods on the same pipeline, so relative effectiveness is inferred rather than measured directly.",
      "Most evidence comes from preprints. Peer-reviewed replications were not found.",
      "Evaluation of multilingual and multimodal RAG was out of scope for the sources read.",
    ],
    verification: { claims: 31, rewritten: 2, removed: 1 },
  },
};

const remoteWork: Job = {
  id: "remote-work",
  query: "Is remote work good for productivity?",
  depth: "deep",
  status: "reading",
  created: "Today, 09:41",
  createdShort: "09:41",
  elapsedSec: 148,
  plan: [
    { question: "What do large studies find about remote work and productivity?", evidence: 6, state: "active" },
    { question: "Does the effect differ by type of work?", evidence: 3, state: "active" },
    { question: "How does hybrid compare with fully remote?", evidence: 4, state: "active" },
    { question: "What do companies report after switching to remote or hybrid?", evidence: 1, state: "active" },
    { question: "How is productivity measured in these studies?", state: "pending" },
    { question: "What are the main criticisms of these studies?", state: "pending" },
  ],
  metrics: { candidates: 61, read: 7, skipped: 1, llmCalls: 24, cost: 0.18 },
  events: [
    { time: "09:41:02", stage: "system", tone: "info", message: "Job queued" },
    { time: "09:41:04", stage: "system", tone: "info", message: "Picked up by a worker" },
    { time: "09:41:19", stage: "planning", tone: "success", message: "Planned 6 sub-questions" },
    { time: "09:41:27", stage: "searching", tone: "info", message: "Searching", detail: "“remote work productivity meta-analysis”" },
    { time: "09:41:33", stage: "searching", tone: "info", message: "Searching", detail: "“hybrid work randomized controlled trial”" },
    { time: "09:41:40", stage: "searching", tone: "info", message: "Searching", detail: "“remote work productivity by task type”" },
    { time: "09:41:52", stage: "searching", tone: "info", message: "Searching", detail: "“return to office productivity company data”" },
    { time: "09:42:10", stage: "searching", tone: "success", message: "Found 61 candidates, selected 28", detail: "9 duplicates merged" },
    { time: "09:42:31", stage: "reading", tone: "success", message: "Read: Hybrid working from home improves retention…", detail: "nature.com · 4 evidence" },
    { time: "09:42:44", stage: "reading", tone: "success", message: "Read: Does working from home work?", detail: "nber.org · 5 evidence" },
    { time: "09:42:58", stage: "reading", tone: "warning", message: "Skipped: The hidden cost of remote work", detail: "wsj.com · paywalled" },
    { time: "09:43:09", stage: "reading", tone: "success", message: "Read: Work from home and productivity: personnel data", detail: "nber.org · 3 evidence" },
  ],
  upcoming: [
    { time: "09:43:22", stage: "reading", tone: "success", message: "Read: Remote work across industries and occupations", detail: "bls.gov · 3 evidence", readSource: "r5" },
    { time: "09:43:35", stage: "reading", tone: "success", message: "Read: The evolution of working from home", detail: "stanford.edu · 4 evidence", readSource: "r6" },
    { time: "09:43:49", stage: "reading", tone: "success", message: "Read: Hybrid work: making it fit with your diversity goals", detail: "hbr.org · 1 evidence", readSource: "r7" },
    { time: "09:44:02", stage: "reading", tone: "success", message: "Read 26 of 28 sources", detail: "2 skipped", readTotal: 26 },
    { time: "09:44:05", stage: "analyzing", tone: "info", message: "Analyzing evidence for 6 sub-questions", status: "analyzing" },
    { time: "09:44:31", stage: "analyzing", tone: "warning", message: "Conflict found", detail: "Fully remote output in call-centre vs. data-entry studies" },
    { time: "09:44:52", stage: "writing", tone: "info", message: "Writing report", status: "writing" },
  ],
  sources: [
    { id: "r1", title: "Hybrid working from home improves retention without damaging performance", domain: "nature.com", publisher: "Nature", year: "2024", kind: "paper", status: "read", chunks: 19, evidence: 4 },
    { id: "r2", title: "Does working from home work? Evidence from a Chinese experiment", domain: "nber.org", publisher: "NBER", year: "2015", kind: "paper", status: "read", chunks: 24, evidence: 5 },
    { id: "r3", title: "Work from home and productivity: evidence from personnel and analytics data", domain: "nber.org", publisher: "NBER", year: "2023", kind: "paper", status: "read", chunks: 17, evidence: 3 },
    { id: "r4", title: "The hidden cost of remote work", domain: "wsj.com", publisher: "WSJ", year: "2025", kind: "news", status: "skipped", skipReason: "Paywalled" },
    { id: "r5", title: "Remote work across industries and occupations", domain: "bls.gov", publisher: "U.S. BLS", year: "2024", kind: "gov", status: "reading" },
    { id: "r6", title: "The evolution of working from home", domain: "stanford.edu", publisher: "SIEPR", year: "2023", kind: "paper", status: "queued" },
    { id: "r7", title: "Hybrid work: making it fit with your diversity goals", domain: "hbr.org", publisher: "HBR", year: "2024", kind: "article", status: "queued" },
    { id: "r8", title: "Return-to-office mandates and firm performance", domain: "ssrn.com", publisher: "SSRN", year: "2024", kind: "paper", status: "queued" },
  ],
};

const glp1: Job = {
  id: "glp1-muscle",
  query: "What do long-term studies say about GLP-1 drugs and muscle loss?",
  depth: "standard",
  status: "partial",
  created: "Yesterday, 16:05",
  createdShort: "Yesterday",
  elapsedSec: 301,
  plan: [
    { question: "How much of the weight lost on GLP-1 drugs is lean mass?", evidence: 7, state: "covered" },
    { question: "Does lean-mass loss affect strength or function?", evidence: 3, state: "covered" },
    { question: "What happens to muscle after more than two years of treatment?", evidence: 0, state: "gap" },
    { question: "Does resistance training or protein intake change the outcome?", evidence: 4, state: "covered" },
  ],
  metrics: { candidates: 38, read: 12, skipped: 3, llmCalls: 58, cost: 0.37 },
  events: [
    { time: "16:05:03", stage: "system", tone: "info", message: "Job picked up by a worker" },
    { time: "16:05:14", stage: "planning", tone: "success", message: "Planned 4 sub-questions" },
    { time: "16:05:51", stage: "searching", tone: "success", message: "Found 38 candidates, selected 15" },
    { time: "16:07:20", stage: "reading", tone: "warning", message: "Read 12 sources", detail: "3 skipped: paywalled" },
    { time: "16:08:02", stage: "searching", tone: "warning", message: "Rewrote query for sub-question 3", detail: "No sources beyond 68 weeks" },
    { time: "16:09:10", stage: "analyzing", tone: "warning", message: "Gap recorded", detail: "Long-term (>2 yr) muscle outcomes" },
    { time: "16:09:44", stage: "writing", tone: "info", message: "Writing report" },
    { time: "16:10:04", stage: "verifying", tone: "success", message: "Verified 18 claims", detail: "1 rewritten" },
    { time: "16:10:06", stage: "system", tone: "warning", message: "Finished as partial", detail: "1 of 4 sub-questions unanswered" },
  ],
  sources: [
    { id: "g1", n: 1, title: "Once-weekly semaglutide in adults with overweight or obesity (body-composition substudy)", domain: "nejm.org", publisher: "NEJM", year: "2021", kind: "paper", status: "read", chunks: 21, evidence: 4, passage: "In the DXA substudy, reductions in lean body mass accounted for roughly two-fifths of total weight lost over 68 weeks, while the proportion of lean mass relative to total body mass increased." },
    { id: "g2", n: 2, title: "Lean mass loss with incretin-based obesity therapies: a review", domain: "thelancet.com", publisher: "The Lancet", year: "2024", kind: "paper", status: "read", chunks: 16, evidence: 3, passage: "The proportion of lean mass lost varies widely between trials, from about a quarter to over a third, depending on population and measurement method." },
    { id: "g3", n: 3, title: "Muscle quality and function during GLP-1 receptor agonist treatment", domain: "jamanetwork.com", publisher: "JAMA", year: "2024", kind: "paper", status: "read", chunks: 12, evidence: 3, passage: "Muscle fat infiltration decreased, and measures of muscle quality relative to body weight improved, suggesting lean-mass reductions may not translate directly into functional loss." },
    { id: "g4", n: 4, title: "Exercise and protein during pharmacological weight loss", domain: "nih.gov", publisher: "NIH", year: "2025", kind: "gov", status: "read", chunks: 10, evidence: 4, passage: "Supervised resistance training combined with adequate protein intake attenuated lean-mass loss compared with medication alone in small trials." },
  ],
  partialNote: "No studies following muscle outcomes beyond 68 weeks were found, so sub-question 3 is unanswered.",
  report: {
    title: "GLP-1 receptor agonists and muscle loss",
    summary:
      "In trials of up to 68 weeks, roughly a quarter to two-fifths of weight lost on GLP-1 drugs is lean mass [1][2]. Early evidence suggests muscle quality relative to body weight may improve, so lean-mass loss does not clearly mean loss of function [3]. Resistance training and protein intake appear to reduce lean-mass loss [4]. No long-term (>2 year) muscle data were found.",
    findings: [
      {
        heading: "How much of the loss is lean mass",
        paragraphs: [
          "In a large semaglutide body-composition substudy, lean mass made up about two-fifths of total weight lost [1]. Across trials the share ranges from about a quarter to over a third [2].",
        ],
      },
      {
        heading: "Strength and function",
        paragraphs: [
          "Muscle fat infiltration fell and muscle quality relative to body weight improved in one imaging study [3].",
          { inference: "Absolute lean-mass loss may therefore overstate functional impact, but direct strength measurements remain scarce." },
        ],
      },
      {
        heading: "Mitigation",
        paragraphs: ["Small trials found supervised resistance training plus adequate protein reduced lean-mass loss compared with medication alone [4]."],
      },
    ],
    disagreements: [],
    gaps: [
      "No studies tracked muscle outcomes beyond 68 weeks of treatment.",
      "Function and strength outcomes come from small samples.",
      "Three relevant sources were paywalled and not read.",
    ],
    verification: { claims: 18, rewritten: 1, removed: 0 },
  },
};

const heatPumps: Job = {
  id: "heat-pumps-cold",
  query: "How well do air-source heat pumps perform in very cold climates?",
  depth: "quick",
  status: "completed",
  created: "Yesterday, 11:30",
  createdShort: "Yesterday",
  elapsedSec: 71,
  plan: [
    { question: "How does efficiency change as outdoor temperature drops?", evidence: 4, state: "covered" },
    { question: "What do field studies in cold regions report?", evidence: 3, state: "covered" },
    { question: "When is backup heating needed?", evidence: 2, state: "covered" },
  ],
  metrics: { candidates: 19, read: 6, skipped: 0, llmCalls: 17, cost: 0.08 },
  events: [
    { time: "11:30:02", stage: "system", tone: "info", message: "Job picked up by a worker" },
    { time: "11:30:09", stage: "planning", tone: "success", message: "Planned 3 sub-questions" },
    { time: "11:30:24", stage: "searching", tone: "success", message: "Found 19 candidates, selected 6" },
    { time: "11:30:49", stage: "reading", tone: "success", message: "Read 6 sources" },
    { time: "11:31:13", stage: "verifying", tone: "success", message: "Verified 11 claims" },
    { time: "11:31:13", stage: "system", tone: "success", message: "Completed" },
  ],
  sources: [
    { id: "h1", n: 1, title: "Cold-climate air-source heat pump field assessment", domain: "energy.gov", publisher: "U.S. DOE", year: "2024", kind: "gov", status: "read", chunks: 14, evidence: 4, passage: "Units tested maintained a coefficient of performance above 1.5 at −15 °C, with capacity declining as temperatures fell further." },
    { id: "h2", n: 2, title: "Heat pump performance in Nordic homes", domain: "iea.org", publisher: "IEA", year: "2023", kind: "gov", status: "read", chunks: 11, evidence: 3, passage: "Heat pumps are the most widely sold heating technology in several Nordic countries, where winter temperatures regularly fall well below freezing." },
    { id: "h3", n: 3, title: "Sizing and backup heat for cold-climate heat pumps", domain: "nrel.gov", publisher: "NREL", year: "2024", kind: "gov", status: "read", chunks: 9, evidence: 2, passage: "Backup resistance heat is typically needed only during the coldest hours of the year when the system is sized to the heating load." },
  ],
  report: {
    title: "Air-source heat pumps in very cold climates",
    summary:
      "Modern cold-climate heat pumps keep working well below freezing, remaining more efficient than resistance heating at −15 °C [1]. They are widely used in Nordic countries [2]. Backup heat is usually needed only during the coldest hours of the year when the system is properly sized [3].",
    findings: [
      { heading: "Efficiency at low temperatures", paragraphs: ["Field-tested units kept a coefficient of performance above 1.5 at −15 °C, though capacity fell as temperatures dropped [1]."] },
      { heading: "Real-world adoption", paragraphs: ["Heat pumps are the most widely sold heating technology in several Nordic countries [2]."] },
      { heading: "Backup heat", paragraphs: ["With correct sizing, backup resistance heat covers only the coldest hours [3]."] },
    ],
    disagreements: [],
    gaps: ["Quick depth: only government and agency sources were read; manufacturer data was not compared."],
    verification: { claims: 11, rewritten: 0, removed: 0 },
  },
};

const vectorDb: Job = {
  id: "vector-db-scale",
  query: "Which open-source vector databases scale past one billion vectors, and at what cost?",
  depth: "deep",
  status: "queued",
  created: "Today, 09:44",
  createdShort: "09:44",
  elapsedSec: 0,
  queuePosition: 1,
  plan: [],
  metrics: { candidates: 0, read: 0, skipped: 0, llmCalls: 0, cost: 0 },
  events: [{ time: "09:44:12", stage: "system", tone: "info", message: "Job queued", detail: "Waiting for a free worker" }],
  sources: [],
};

const battery: Job = {
  id: "sodium-ion-storage",
  query: "Sodium-ion vs. LFP batteries for home energy storage",
  depth: "standard",
  status: "cancelled",
  created: "Mon, 14:22",
  createdShort: "Mon",
  elapsedSec: 96,
  failedAt: "reading",
  plan: [
    { question: "How do cycle life and degradation compare?", evidence: 2, state: "active" },
    { question: "How do cost per kWh and availability compare?", state: "pending" },
    { question: "How do they perform in cold and hot conditions?", state: "pending" },
  ],
  metrics: { candidates: 33, read: 4, skipped: 0, llmCalls: 12, cost: 0.06 },
  events: [
    { time: "14:22:03", stage: "system", tone: "info", message: "Job picked up by a worker" },
    { time: "14:22:12", stage: "planning", tone: "success", message: "Planned 3 sub-questions" },
    { time: "14:22:49", stage: "searching", tone: "success", message: "Found 33 candidates, selected 12" },
    { time: "14:23:39", stage: "reading", tone: "info", message: "Read 4 sources" },
    { time: "14:23:40", stage: "system", tone: "error", message: "Cancelled by you" },
  ],
  sources: [],
};

const vague: Job = {
  id: "needs-clarification",
  query: "tell me about stuff",
  depth: "quick",
  status: "failed",
  created: "Mon, 10:03",
  createdShort: "Mon",
  elapsedSec: 6,
  failedAt: "planning",
  reason: "The question is too broad to research. Try naming a topic and what you want to know about it, for example “What are the health effects of intermittent fasting?”",
  plan: [],
  metrics: { candidates: 0, read: 0, skipped: 0, llmCalls: 1, cost: 0.0 },
  events: [
    { time: "10:03:01", stage: "system", tone: "info", message: "Job picked up by a worker" },
    { time: "10:03:07", stage: "planning", tone: "error", message: "Query needs clarification", detail: "No researchable topic found" },
  ],
  sources: [],
};

export const JOBS: Job[] = [vectorDb, remoteWork, ragEval, glp1, heatPumps, battery, vague];

export function getJob(id: string) {
  return JOBS.find((j) => j.id === id);
}

export const USAGE = { unitsUsed: 14, unitsLimit: 30, running: 2, runningLimit: 3, resetsIn: "14h 16m" };

export const EXAMPLES = [
  "What are the trade-offs of nuclear vs. offshore wind for grid decarbonization?",
  "How effective are four-day work weeks, based on trials so far?",
  "What does current research say about microplastics in drinking water?",
];
