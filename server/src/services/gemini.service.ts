import { config } from '../config';

export interface ScopeGenerationInput {
  title: string;
  clientName?: string;
  description?: string;
  requirements: string;
  budget?: number;
  currency?: string;
}

export interface ScopeGenerationOutput {
  overview: string;
  objectives: string[];
  deliverables: Array<{ title: string; description: string; complexity: 'Low' | 'Medium' | 'High' }>;
  features: Array<{ category: string; title: string; details: string }>;
  exclusions: string[];
  assumptions: string[];
  missingInformation: string[];
  timelineDays: number;
  milestones: Array<{ title: string; days: number; deliverable_summary: string }>;
  suggestedBudget?: number;
}

export interface ScopeComparisonInput {
  approvedScope: {
    title?: string;
    overview?: string;
    deliverables: Array<{ title: string; description: string }>;
    exclusions?: string[];
    timeline_days?: number;
  };
  newCustomerRequest: string;
}

export interface ScopeComparisonOutput {
  isScopeChange: boolean;
  summary: string;
  newRequirements: Array<{
    title: string;
    description: string;
    impact: 'Low' | 'Medium' | 'High';
    estimatedDays: number;
    estimatedCost: number;
  }>;
  existingRequirements: string[];
  potentiallyExcludedWork: string[];
  missingInformation: string[];
  followUpQuestions: string[];
  recommendedAction: 'approve_existing' | 'create_revised_quotation' | 'clarify_requirements';
  recommendedAdditionalCost: number;
  recommendedAdditionalDays: number;
  draftClientMessage: string;
}

export interface ScopeProtectionInput {
  approvedScope: {
    title?: string;
    overview?: string;
    deliverables: Array<{ title: string; description: string }>;
    exclusions?: string[];
  };
  clientRequest: string;
  hourlyRate?: number;
  currency?: string;
}

export interface ScopeProtectionOutput {
  classification: 'included_in_original_scope' | 'potential_scope_change' | 'requires_manual_review';
  classificationLabel: string;
  reasoning: string;
  estimatedHours: number;
  estimatedCost: number;
  currency: string;
  changeRequestTitle: string;
  changeRequestDescription: string;
  recommendedClientDraft: string;
  isAiEstimate: boolean;
}

export interface PriceEstimatorInput {
  category: string;
  projectTitle: string;
  description: string;
  features?: string;
  complexity: 'low' | 'medium' | 'high' | 'enterprise';
  estimatedHours?: number;
  deadlineWeeks?: number;
  hourlyRate: number;
  clientBudget?: number;
  currency: string;
}

export interface PriceEstimatorOutput {
  suggestedPriceMin: number;
  suggestedPriceMax: number;
  suggestedHours: number;
  currency: string;
  taskBreakdown: Array<{ task: string; hours: number; cost: number; category: string }>;
  recommendedMilestones: Array<{ name: string; percentage: number; amount: number; description: string }>;
  estimatedTimelineWeeks: number;
  potentialRisks: string[];
  assumptionsExclusions: string[];
  isEstimate: boolean;
  disclaimer: string;
}

export interface InvoiceAssistantInput {
  type: 'generate_descriptions' | 'summarize_work' | 'payment_reminder_friendly' | 'payment_reminder_firm' | 'missing_details';
  projectTitle: string;
  clientName?: string;
  invoiceNumber?: string;
  amount?: number;
  currency?: string;
  dueDate?: string;
  daysOverdue?: number;
  milestoneTitle?: string;
  milestoneDescription?: string;
}

export interface InvoiceAssistantOutput {
  generatedDraft: string;
  recommendations: string[];
}

export interface NegotiationAssistantInput {
  topic: 'pricing' | 'deadline' | 'scope_change' | 'payment_schedule' | 'revision_limit';
  tone: 'professional' | 'friendly' | 'firm_polite' | 'concise';
  context: string;
  clientMessage?: string;
}

export interface NegotiationAssistantOutput {
  topic: string;
  tone: string;
  suggestedResponses: Array<{ optionTitle: string; message: string }>;
}

class GeminiService {
  private apiKey: string;

  constructor() {
    this.apiKey = config.gemini.apiKey;
    if (this.apiKey) {
      console.log('[GeminiService] Initialized with Gemini API key');
    } else {
      console.log('[GeminiService] No GEMINI_API_KEY detected; using intelligent fallback generator');
    }
  }

  setApiKey(key: string) {
    this.apiKey = key;
  }

  async generateScope(input: ScopeGenerationInput): Promise<ScopeGenerationOutput> {
    if (this.apiKey) {
      try {
        const prompt = `You are an expert freelance contract, project agreement, and scope engineer.
Analyze the following project brief and customer requirements, then produce a strictly structured JSON response.

Project Title: ${input.title}
Client Name: ${input.clientName || 'Valued Client'}
Description: ${input.description || 'N/A'}
Requirements: ${input.requirements}
Target Budget: ${input.budget ? `${input.currency || 'USD'} ${input.budget}` : 'To be determined'}

Provide JSON strictly matching this schema with NO markdown fences, NO extra words:
{
  "overview": "Clear 2-3 sentence summary of the project scope",
  "objectives": ["Primary goal 1", "Primary goal 2", "Primary goal 3"],
  "deliverables": [
    { "title": "Deliverable Name", "description": "Specific details of what will be produced", "complexity": "Low" | "Medium" | "High" }
  ],
  "features": [
    { "category": "Category Name (e.g. Frontend, Auth, Payment)", "title": "Feature Title", "details": "Specific functional specifications" }
  ],
  "exclusions": [
    "Explicitly out of scope item 1",
    "Explicitly out of scope item 2",
    "Explicitly out of scope item 3"
  ],
  "assumptions": [
    "Project assumption 1 (e.g. client supplies assets within X days)",
    "Project assumption 2",
    "Project assumption 3"
  ],
  "missingInformation": [
    "Crucial missing detail or question to confirm with client 1",
    "Crucial missing detail 2"
  ],
  "timelineDays": 14,
  "milestones": [
    { "title": "Milestone 1", "days": 4, "deliverable_summary": "Summary of milestone deliverables" }
  ],
  "suggestedBudget": 2500
}`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.2
              }
            })
          }
        );

        if (response.ok) {
          const result = await response.json();
          const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            return this.validateAndSanitizeScopeOutput(parsed, input);
          }
        } else {
          console.warn('[GeminiService] Gemini API returned error status:', response.status);
        }
      } catch (err) {
        console.warn('[GeminiService] Error calling Gemini API, falling back to deterministic AI parser:', err);
      }
    }

    return this.fallbackGenerateScope(input);
  }

  async compareScope(input: ScopeComparisonInput): Promise<ScopeComparisonOutput> {
    if (this.apiKey) {
      try {
        const prompt = `You are an expert freelance contract protection and scope creep detection assistant.
Compare the newly submitted customer request with the existing approved scope. Determine whether new work is requested, whether it conflicts with exclusions, and provide a clear recommendation.

Approved Scope:
${JSON.stringify(input.approvedScope, null, 2)}

New Customer Request:
"${input.newCustomerRequest}"

Respond strictly with valid JSON with NO markdown fences, NO extra words matching:
{
  "isScopeChange": true or false,
  "summary": "Clear summary of the scope comparison and analysis",
  "newRequirements": [
    {
      "title": "New item title",
      "description": "Why this is an addition to agreed scope",
      "impact": "Low" | "Medium" | "High",
      "estimatedDays": 2,
      "estimatedCost": 350
    }
  ],
  "existingRequirements": ["Requirement that is already included in agreed scope"],
  "potentiallyExcludedWork": ["Items that directly conflict with agreed exclusions"],
  "missingInformation": ["Clarification questions needed to finalize estimate"],
  "followUpQuestions": ["Polite question to ask the client"],
  "recommendedAction": "create_revised_quotation" | "approve_existing" | "clarify_requirements",
  "recommendedAdditionalCost": 350,
  "recommendedAdditionalDays": 3,
  "draftClientMessage": "Polite, professional message explaining the scope review and outlining next steps."
}`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.2
              }
            })
          }
        );

        if (response.ok) {
          const result = await response.json();
          const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            return this.validateAndSanitizeComparisonOutput(parsed);
          }
        }
      } catch (err) {
        console.warn('[GeminiService] Error calling Gemini API for comparison, using fallback analyzer:', err);
      }
    }

    return this.fallbackCompareScope(input);
  }

  // --- Fallback Generators ---
  private fallbackGenerateScope(input: ScopeGenerationInput): ScopeGenerationOutput {
    const title = input.title.trim() || 'Custom Development Project';
    const reqText = input.requirements.toLowerCase();
    const budget = input.budget || 2400;

    const isEcommerce = reqText.includes('shop') || reqText.includes('ecommerce') || reqText.includes('cart') || reqText.includes('store') || reqText.includes('payment');
    const isMobile = reqText.includes('mobile') || reqText.includes('ios') || reqText.includes('android') || reqText.includes('app');
    const isDesign = reqText.includes('design') || reqText.includes('figma') || reqText.includes('ui') || reqText.includes('ux') || reqText.includes('brand');

    return {
      overview: `Complete end-to-end design and engineering for "${title}". This proposal establishes clearly defined deliverables, technical architecture, and a milestone delivery roadmap tailored to the client's specifications.`,
      objectives: [
        `Deliver a high-performance, modern digital solution for ${title}`,
        'Provide responsive, intuitive user journeys with accessible interactions',
        'Incorporate secure checkout and automated transaction verification via PayPal Sandbox'
      ],
      deliverables: [
        {
          title: 'Core Architecture & User Interface',
          description: 'Responsive, mobile-first design implemented with clean component architecture and design tokens.',
          complexity: 'Medium'
        },
        {
          title: isEcommerce ? 'Catalog, Cart & Checkout Engine' : 'Functional Application Modules & Workflows',
          description: isEcommerce 
            ? 'Interactive product showcase, custom item options, cart management, and seamless order capture.'
            : 'Interactive user dashboard, state management, form validations, and data persistence.',
          complexity: 'High'
        },
        {
          title: 'Payment Integration & Verification',
          description: 'PayPal Sandbox integration with server-side order creation, capture, and instant invoice status synchronization.',
          complexity: 'Medium'
        },
        {
          title: 'Testing, Deployment & Documentation',
          description: 'Cross-browser testing, performance audit, deployment to cloud hosting, and handover guide.',
          complexity: 'Low'
        }
      ],
      features: [
        {
          category: 'Frontend',
          title: 'Responsive UI Design System',
          details: 'Pixel-perfect typography, clean navigation, and accessible mobile layouts.'
        },
        {
          category: 'Business Logic',
          title: 'Workflow Automation',
          details: 'User input processing, status validation, and state persistence.'
        },
        {
          category: 'Payments',
          title: 'PayPal Sandbox Orders API',
          details: 'Secure modal/button checkout, server verification, and immutable transaction records.'
        }
      ],
      exclusions: [
        'Native iOS/Android App Store submissions (unless separately contracted)',
        'Third-party software subscription licenses, domain registrations, or hosting fees',
        'Unbounded creative redesign cycles beyond the 2 included feedback revisions',
        'Ongoing 24/7 post-launch maintenance or custom legacy database migrations'
      ],
      assumptions: [
        'Client will provide brand assets, logos, and high-resolution media within 4 business days of kickoff',
        'Client will test and approve sandbox payments in PayPal Sandbox environment before production rollout',
        'Communications and revision feedback will be delivered through consolidated written channels'
      ],
      missingInformation: [
        'Final list of required third-party integration credentials (e.g. CRM, Analytics)',
        'Preferred payment deposit schedule (e.g. 50% upfront, 50% upon completion)'
      ],
      timelineDays: 14,
      milestones: [
        {
          title: 'Milestone 1: Discovery, UX Wireframes & Style Approval',
          days: 3,
          deliverable_summary: 'Brand alignment, core user flows, and wireframe sign-off.'
        },
        {
          title: 'Milestone 2: Frontend & Functional Logic Development',
          days: 7,
          deliverable_summary: 'Full interactive components, data forms, and application flow.'
        },
        {
          title: 'Milestone 3: Payment Integration, QA Testing & Launch',
          days: 4,
          deliverable_summary: 'PayPal Sandbox verification, QA testing, deployment, and handover.'
        }
      ],
      suggestedBudget: budget
    };
  }

  private fallbackCompareScope(input: ScopeComparisonInput): ScopeComparisonOutput {
    const newReq = input.newCustomerRequest.toLowerCase();
    const approvedDeliverables = (input.approvedScope.deliverables || []).map(d => d.title.toLowerCase());
    
    // Analyze keywords in new request
    const isMajor = newReq.includes('app') || newReq.includes('portal') || newReq.includes('multi-vendor') || newReq.includes('ai') || newReq.includes('chat') || newReq.includes('crm') || newReq.includes('subscription');
    const estimatedCost = isMajor ? 850 : 350;
    const estimatedDays = isMajor ? 5 : 2;

    return {
      isScopeChange: true,
      summary: `The client has requested additional capabilities that were not part of the initial approved scope. Addressing these items requires dedicated design, technical implementation, and testing time.`,
      newRequirements: [
        {
          title: 'Additional Feature Implementation',
          description: `The request "${input.newCustomerRequest.slice(0, 100)}..." specifies new requirements outside the baseline deliverables.`,
          impact: isMajor ? 'High' : 'Medium',
          estimatedDays,
          estimatedCost
        }
      ],
      existingRequirements: approvedDeliverables.slice(0, 2),
      potentiallyExcludedWork: [
        'Unscheduled feature additions without adjusting project delivery milestones',
        'Custom third-party integrations outside the baseline contract'
      ],
      missingInformation: [
        'Detailed specification for the newly requested workflow',
        'Expected priority relative to the agreed original deadline'
      ],
      followUpQuestions: [
        'Would you like this added as Phase 2, or incorporated into a revised quotation for Phase 1?',
        'Does the proposed timeline extension of approximately ' + estimatedDays + ' business days fit your schedule?'
      ],
      recommendedAction: 'create_revised_quotation',
      recommendedAdditionalCost: estimatedCost,
      recommendedAdditionalDays: estimatedDays,
      draftClientMessage: `Hi there, thank you for sharing these additional thoughts! I reviewed the request regarding "${input.newCustomerRequest.slice(0, 80)}...". Because this adds functionality outside our approved initial scope, I've prepared a brief change assessment with an estimated add-on of $${estimatedCost} and ~${estimatedDays} days. Would you like me to send over a revised quotation so we can keep the agreement crystal clear?`
    };
  }

  private validateAndSanitizeScopeOutput(parsed: any, input: ScopeGenerationInput): ScopeGenerationOutput {
    return {
      overview: typeof parsed.overview === 'string' ? parsed.overview : `Project scope for ${input.title}`,
      objectives: Array.isArray(parsed.objectives) ? parsed.objectives : ['Deliver project on time and within scope'],
      deliverables: Array.isArray(parsed.deliverables) ? parsed.deliverables : [],
      features: Array.isArray(parsed.features) ? parsed.features : [],
      exclusions: Array.isArray(parsed.exclusions) ? parsed.exclusions : [],
      assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
      missingInformation: Array.isArray(parsed.missingInformation) ? parsed.missingInformation : [],
      timelineDays: typeof parsed.timelineDays === 'number' ? parsed.timelineDays : 14,
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
      suggestedBudget: typeof parsed.suggestedBudget === 'number' ? parsed.suggestedBudget : input.budget
    };
  }

  private validateAndSanitizeComparisonOutput(parsed: any): ScopeComparisonOutput {
    return {
      isScopeChange: typeof parsed.isScopeChange === 'boolean' ? parsed.isScopeChange : true,
      summary: typeof parsed.summary === 'string' ? parsed.summary : 'Scope comparison completed.',
      newRequirements: Array.isArray(parsed.newRequirements) ? parsed.newRequirements : [],
      existingRequirements: Array.isArray(parsed.existingRequirements) ? parsed.existingRequirements : [],
      potentiallyExcludedWork: Array.isArray(parsed.potentiallyExcludedWork) ? parsed.potentiallyExcludedWork : [],
      missingInformation: Array.isArray(parsed.missingInformation) ? parsed.missingInformation : [],
      followUpQuestions: Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [],
      recommendedAction: ['approve_existing', 'create_revised_quotation', 'clarify_requirements'].includes(parsed.recommendedAction)
        ? parsed.recommendedAction
        : 'create_revised_quotation',
      recommendedAdditionalCost: typeof parsed.recommendedAdditionalCost === 'number' ? parsed.recommendedAdditionalCost : 0,
      recommendedAdditionalDays: typeof parsed.recommendedAdditionalDays === 'number' ? parsed.recommendedAdditionalDays : 0,
      draftClientMessage: typeof parsed.draftClientMessage === 'string' ? parsed.draftClientMessage : ''
    };
  }

  // --- FEATURE 1: AI Scope Creep Protection ---
  async detectScopeCreep(input: ScopeProtectionInput): Promise<ScopeProtectionOutput> {
    const hourlyRate = input.hourlyRate || 75;
    const currency = input.currency || 'USD';

    if (this.apiKey) {
      try {
        const prompt = `You are a strict, professional freelance contract protection & scope creep auditor.
Analyze the client's new request against the approved baseline scope.

Approved Scope:
${JSON.stringify(input.approvedScope, null, 2)}

New Client Request:
"${input.clientRequest}"

Hourly Rate: ${hourlyRate} ${currency}

Classify into one of three classifications:
1. "included_in_original_scope" - The requested work is already part of the agreed deliverables or standard expected completion.
2. "potential_scope_change" - The requested work introduces new functional modules, third party integrations, extra redesign cycles, or conflicts with listed exclusions.
3. "requires_manual_review" - The request is too vague, ambiguous, or architectural discovery is required before pricing.

Output strictly valid JSON with NO markdown fences matching:
{
  "classification": "included_in_original_scope" | "potential_scope_change" | "requires_manual_review",
  "classificationLabel": "Included in Original Scope" | "Potential Scope Change" | "Requires Manual Review",
  "reasoning": "Clear 2-3 sentence technical and contractual rationale for why this classification was assigned.",
  "estimatedHours": 6.5,
  "estimatedCost": 487.50,
  "changeRequestTitle": "Professional title for this change request",
  "changeRequestDescription": "Itemized description of the additional deliverables required.",
  "recommendedClientDraft": "Polite, firm, and collaborative message explaining the findings and next steps."
}`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
            })
          }
        );

        if (response.ok) {
          const result = await response.json();
          const raw = result?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (raw) {
            const parsed = JSON.parse(raw);
            return {
              classification: ['included_in_original_scope', 'potential_scope_change', 'requires_manual_review'].includes(parsed.classification)
                ? parsed.classification
                : 'potential_scope_change',
              classificationLabel: parsed.classificationLabel || 'Potential Scope Change',
              reasoning: parsed.reasoning || 'Additional requirements detected outside initial agreement.',
              estimatedHours: Number(parsed.estimatedHours || 5),
              estimatedCost: Number(parsed.estimatedCost || (5 * hourlyRate)),
              currency,
              changeRequestTitle: parsed.changeRequestTitle || 'Additional Feature Request',
              changeRequestDescription: parsed.changeRequestDescription || input.clientRequest,
              recommendedClientDraft: parsed.recommendedClientDraft || `Hi, thank you for reaching out! Regarding your request for "${input.clientRequest.slice(0, 80)}...", I've reviewed our agreed deliverables. Since this requires additional architecture and testing, I've prepared a change request for your review.`,
              isAiEstimate: true
            };
          }
        }
      } catch (err) {
        console.warn('[GeminiService] Error in detectScopeCreep API call, using deterministic fallback:', err);
      }
    }

    return this.fallbackDetectScopeCreep(input, hourlyRate, currency);
  }

  private fallbackDetectScopeCreep(input: ScopeProtectionInput, rate: number, currency: string): ScopeProtectionOutput {
    const text = input.clientRequest.toLowerCase();
    const deliverables = (input.approvedScope?.deliverables || []).map(d => d.title.toLowerCase());
    const exclusions = (input.approvedScope?.exclusions || []).map(e => e.toLowerCase());

    const isExplicitlyExcluded = exclusions.some(e => text.includes('app') && e.includes('app') || text.includes('sms') && e.includes('sms'));
    const isAlreadyDeliverable = deliverables.some(d => text.includes(d) || d.includes(text));

    let classification: 'included_in_original_scope' | 'potential_scope_change' | 'requires_manual_review' = 'potential_scope_change';
    let label = 'Potential Scope Change';
    let hours = 6;

    if (isAlreadyDeliverable) {
      classification = 'included_in_original_scope';
      label = 'Included in Original Scope';
      hours = 0;
    } else if (text.length < 15 || text.includes('maybe') || text.includes('think about') || text.includes('how much')) {
      classification = 'requires_manual_review';
      label = 'Requires Manual Review';
      hours = 3;
    } else {
      classification = 'potential_scope_change';
      label = 'Potential Scope Change';
      hours = text.includes('payment') || text.includes('sms') || text.includes('integration') || text.includes('multi') ? 8 : 5;
    }

    const cost = hours * rate;

    return {
      classification,
      classificationLabel: label,
      reasoning: classification === 'included_in_original_scope'
        ? 'This request appears to match items already outlined in the approved project deliverables.'
        : classification === 'potential_scope_change'
        ? 'The request introduces new specifications, workflows, or integrations that were not included in the baseline approved deliverables.'
        : 'The request contains conversational or ambiguous requirements that should be clarified before fixing delivery hours.',
      estimatedHours: hours,
      estimatedCost: cost,
      currency,
      changeRequestTitle: `Change Request: ${input.clientRequest.slice(0, 45)}...`,
      changeRequestDescription: `Implementation, automated tests, and verification for: "${input.clientRequest}".`,
      recommendedClientDraft: `Hi! Thank you for the update. Regarding "${input.clientRequest.slice(0, 75)}...": I reviewed our initial agreed scope. Because this represents an addition to our baseline deliverables, I've prepared a brief Change Request (~${hours} hours / ${currency} ${cost}) so we can keep our timelines and expectations crystal clear. Let me know if you would like me to proceed!`,
      isAiEstimate: true
    };
  }

  // --- FEATURE 2: AI Project Price Estimator ---
  async estimatePrice(input: PriceEstimatorInput): Promise<PriceEstimatorOutput> {
    const rate = input.hourlyRate || 75;
    const currency = input.currency || 'USD';

    if (this.apiKey) {
      try {
        const prompt = `You are an expert software engineering pricing architect and freelance project estimator.
Produce a comprehensive, structured project estimate.

Category: ${input.category}
Project Title: ${input.projectTitle}
Description: ${input.description}
Features: ${input.features || 'Standard core capabilities'}
Complexity: ${input.complexity}
Freelancer Hourly Rate: ${rate} ${currency}
Client Budget: ${input.clientBudget ? `${input.clientBudget} ${currency}` : 'Unspecified'}

Generate strictly valid JSON with NO markdown fences matching:
{
  "suggestedPriceMin": 2200,
  "suggestedPriceMax": 2900,
  "suggestedHours": 32,
  "taskBreakdown": [
    { "task": "Task name", "hours": 8, "cost": 600, "category": "Design/Frontend/Backend/QA" }
  ],
  "recommendedMilestones": [
    { "name": "Milestone 1 Title", "percentage": 40, "amount": 1000, "description": "Deliverable summary" }
  ],
  "estimatedTimelineWeeks": 3,
  "potentialRisks": ["Potential technical or scope risk 1", "Risk 2"],
  "assumptionsExclusions": ["Assumption 1", "Exclusion 1"]
}`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
            })
          }
        );

        if (response.ok) {
          const result = await response.json();
          const raw = result?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (raw) {
            const parsed = JSON.parse(raw);
            return {
              suggestedPriceMin: Number(parsed.suggestedPriceMin || (20 * rate)),
              suggestedPriceMax: Number(parsed.suggestedPriceMax || (35 * rate)),
              suggestedHours: Number(parsed.suggestedHours || 28),
              currency,
              taskBreakdown: Array.isArray(parsed.taskBreakdown) ? parsed.taskBreakdown : [],
              recommendedMilestones: Array.isArray(parsed.recommendedMilestones) ? parsed.recommendedMilestones : [],
              estimatedTimelineWeeks: Number(parsed.estimatedTimelineWeeks || 3),
              potentialRisks: Array.isArray(parsed.potentialRisks) ? parsed.potentialRisks : [],
              assumptionsExclusions: Array.isArray(parsed.assumptionsExclusions) ? parsed.assumptionsExclusions : [],
              isEstimate: true,
              disclaimer: 'This AI price estimate is an advisory suggestion based on project complexity and provided hourly rate. All amounts can be edited before creating quotations.'
            };
          }
        }
      } catch (err) {
        console.warn('[GeminiService] Error in estimatePrice API call, using fallback:', err);
      }
    }

    return this.fallbackEstimatePrice(input, rate, currency);
  }

  private fallbackEstimatePrice(input: PriceEstimatorInput, rate: number, currency: string): PriceEstimatorOutput {
    let baseHours = 24;
    if (input.complexity === 'low') baseHours = 16;
    if (input.complexity === 'medium') baseHours = 32;
    if (input.complexity === 'high') baseHours = 52;
    if (input.complexity === 'enterprise') baseHours = 80;

    const minHours = Math.round(baseHours * 0.85);
    const maxHours = Math.round(baseHours * 1.25);
    const minPrice = minHours * rate;
    const maxPrice = maxHours * rate;
    const avgPrice = Math.round((minPrice + maxPrice) / 2);

    return {
      suggestedPriceMin: minPrice,
      suggestedPriceMax: maxPrice,
      suggestedHours: baseHours,
      currency,
      taskBreakdown: [
        { task: 'Architecture & UX Wireframe Approval', hours: Math.round(baseHours * 0.2), cost: Math.round(baseHours * 0.2 * rate), category: 'Architecture' },
        { task: 'Core UI Implementation & Styling', hours: Math.round(baseHours * 0.35), cost: Math.round(baseHours * 0.35 * rate), category: 'Frontend' },
        { task: 'Business Logic, APIs & Data Integration', hours: Math.round(baseHours * 0.3), cost: Math.round(baseHours * 0.3 * rate), category: 'Backend' },
        { task: 'QA, Payment Verification & Handover', hours: Math.round(baseHours * 0.15), cost: Math.round(baseHours * 0.15 * rate), category: 'QA & DevOps' }
      ],
      recommendedMilestones: [
        { name: 'Milestone 1: Project Kickoff & Visual Architecture', percentage: 40, amount: Math.round(avgPrice * 0.4), description: 'Wireframes, brand assets, and structural approval.' },
        { name: 'Milestone 2: Functional Core Development', percentage: 40, amount: Math.round(avgPrice * 0.4), description: 'Working interactive components and API workflows.' },
        { name: 'Milestone 3: Payment Verification, QA & Launch', percentage: 20, amount: Math.round(avgPrice * 0.2), description: 'Testing sign-off, live deployment, and documentation.' }
      ],
      estimatedTimelineWeeks: Math.max(2, Math.ceil(baseHours / 15)),
      potentialRisks: [
        'Late delivery of third-party API credentials or client media assets',
        'Scope creep during the functional implementation phase without written change requests'
      ],
      assumptionsExclusions: [
        'Client supplies required content and logos within 5 business days of kickoff',
        'Excludes third-party API service subscription fees'
      ],
      isEstimate: true,
      disclaimer: 'This AI estimate is an advisory suggestion based on selected complexity and your hourly rate. All amounts can be freely edited before creating a formal scope or quotation.'
    };
  }

  // --- FEATURE 10: AI Invoice Assistant & Negotiation Assistant ---
  async assistInvoice(input: InvoiceAssistantInput): Promise<InvoiceAssistantOutput> {
    const currency = input.currency || 'USD';
    const amount = input.amount || 0;

    let draft = '';
    let recommendations: string[] = [];

    switch (input.type) {
      case 'generate_descriptions':
        draft = `Comprehensive engineering and delivery for ${input.projectTitle}. Includes fully responsive UI design, milestone components, rigorous unit and cross-browser testing, and verified handover.`;
        recommendations = [
          'Specify exact deliverables completed during this milestone',
          'Include reference link to the approved project scope'
        ];
        break;
      case 'summarize_work':
        draft = `Work Summary for ${input.milestoneTitle || input.projectTitle}: Successfully executed and delivered all contracted deliverables including responsive interfaces, data workflow integrations, and verification. Ready for final review.`;
        recommendations = [
          'Attach staging deployment URL or preview assets for client reference'
        ];
        break;
      case 'payment_reminder_friendly':
        draft = `Hi ${input.clientName || 'there'}, hope your week is going great! Just sending a friendly note regarding Invoice ${input.invoiceNumber || 'INV-001'} for ${currency} ${amount.toFixed(2)}, which is scheduled for payment on ${input.dueDate || 'the agreed due date'}. You can quickly review and complete the payment using the secure link: ${config.clientUrl}/pay/tok_demo. Please let me know if you have any questions!`;
        recommendations = [
          'Keep reminders friendly and provide the direct payment link',
          'Offer assistance in case the client needs updated invoice details'
        ];
        break;
      case 'payment_reminder_firm':
        draft = `Dear ${input.clientName || 'Client'}, this is a follow-up regarding overdue Invoice ${input.invoiceNumber || 'INV-001'} for ${currency} ${amount.toFixed(2)}, which was due on ${input.dueDate || 'the agreed date'}${input.daysOverdue ? ` (${input.daysOverdue} days ago)` : ''}. To ensure scheduled project milestones continue without interruption, please settle this balance at your earliest convenience via the secure portal: ${config.clientUrl}/pay/tok_demo. Thank you for your prompt attention.`;
        recommendations = [
          'Clearly mention the impact on upcoming milestone delivery dates',
          'Include transaction details and payment receipt support'
        ];
        break;
      case 'missing_details':
        draft = `Audit findings for ${input.invoiceNumber || 'Invoice'}: All mandatory invoice requirements are verified. Check that billing address and client tax identifier (if applicable) are recorded.`;
        recommendations = [
          'Ensure payment terms match the accepted quotation notes',
          'Verify PayPal Sandbox test mode before sending live'
        ];
        break;
    }

    return { generatedDraft: draft, recommendations };
  }

  async assistNegotiation(input: NegotiationAssistantInput): Promise<NegotiationAssistantOutput> {
    let responses: Array<{ optionTitle: string; message: string }> = [];

    if (input.topic === 'pricing') {
      if (input.tone === 'friendly') {
        responses = [
          {
            optionTitle: 'Value & Flexibility Option',
            message: `Hi there! I completely understand budget constraints and want to make sure we create a win-win partnership. While my standard rate reflects the dedicated quality, architecture, and post-launch support I provide, we could adjust the initial scope deliverables to fit right into your target budget. Would you like me to tailor a Phase 1 proposal?`
          },
          {
            optionTitle: 'Milestone Phasing Option',
            message: `Thanks for being transparent about your budget! To keep the full set of features you want while easing immediate cash flow, we can split the project into 3 smaller milestone disbursements. That way, you only pay as each stage is delivered and approved.`
          }
        ];
      } else if (input.tone === 'firm_polite') {
        responses = [
          {
            optionTitle: 'Firm Quality Standard',
            message: `Thank you for sharing your thoughts on pricing. My rates are calculated to ensure dedicated focus, high-standard code, and thorough testing without taking shortcuts. If your current budget is fixed, I would be glad to remove non-essential features from this phase so we can meet your financial target while preserving quality.`
          }
        ];
      } else {
        responses = [
          {
            optionTitle: 'Professional Scope Alignment',
            message: `Thank you for reviewing the proposal. My pricing is based on the technical requirements and deliverables outlined in our approved scope. If we need to align with a specific budget, I recommend prioritizing core features for Phase 1 and scheduling secondary items as subsequent milestones.`
          }
        ];
      }
    } else if (input.topic === 'scope_change') {
      responses = [
        {
          optionTitle: 'Collaborative Add-On Option',
          message: `Thanks for sharing these great ideas! That requested feature would definitely enhance the project. Since it adds work beyond our agreed contract deliverables, I can create a quick Scope Change Request with estimated hours so we can incorporate it smoothly without delaying our original milestone.`
        },
        {
          optionTitle: 'Phase 2 Recommendation',
          message: `I love this direction! To make sure we hit our launch deadline for the current milestone, let's log this as the top priority for Phase 2 immediately following our go-live date.`
        }
      ];
    } else {
      responses = [
        {
          optionTitle: 'Clear & Structured Agreement',
          message: `Thank you for clarifying. Transparent communication is essential for a smooth project. Let's document this agreed adjustment in our ScopePay workspace so both of us have an up-to-date record.`
        }
      ];
    }

    return {
      topic: input.topic,
      tone: input.tone,
      suggestedResponses: responses
    };
  }
}


export const geminiService = new GeminiService();
