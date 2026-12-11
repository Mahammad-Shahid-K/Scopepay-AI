import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';

export interface Profile {
  id: string;
  full_name: string;
  business_name: string;
  email: string;
  default_currency: string;
  created_at: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string;
  company?: string;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  client_id?: string;
  client_name?: string;
  client_email?: string;
  title: string;
  description?: string;
  budget: number;
  currency: string;
  status: 'draft' | 'proposed' | 'approved' | 'in_progress' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface ScopeVersion {
  id: string;
  project_id: string;
  version_number: number;
  overview: string;
  objectives: string[];
  deliverables: Array<{ title: string; description: string; complexity?: string }>;
  features: Array<{ category: string; title: string; details: string }>;
  exclusions: string[];
  assumptions: string[];
  missing_information: string[];
  timeline_days: number;
  milestones: Array<{ title: string; days: number; deliverable_summary: string }>;
  approval_status: 'draft' | 'awaiting_approval' | 'approved' | 'rejected';
  approved_at?: string;
  created_at: string;
}

export interface Quotation {
  id: string;
  project_id: string;
  scope_version_id?: string;
  quotation_number: string;
  amount: number;
  currency: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected';
  valid_until?: string;
  notes?: string;
  created_at: string;
}

export interface Invoice {
  id: string;
  project_id: string;
  quotation_id?: string;
  invoice_number: string;
  share_token: string;
  amount_total: number;
  currency: string;
  status: 'draft' | 'pending' | 'paid' | 'failed' | 'cancelled';
  due_date?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  paypal_order_id: string;
  paypal_capture_id?: string;
  amount: number;
  currency: string;
  status: 'created' | 'approved' | 'captured' | 'failed';
  payer_email?: string;
  payer_name?: string;
  captured_at?: string;
  created_at: string;
}

export interface Milestone {
  id: string;
  project_id: string;
  invoice_id?: string;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  start_date?: string;
  due_date?: string;
  status: 'pending' | 'in_progress' | 'submitted_for_review' | 'approved' | 'revisions_requested' | 'completed' | 'paid';
  approval_status: 'pending' | 'approved' | 'revisions_requested';
  submission_notes?: string;
  client_feedback?: string;
  submitted_at?: string;
  reviewed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ScopeChangeRequest {
  id: string;
  project_id: string;
  request_number: string;
  title: string;
  client_request_raw: string;
  classification: 'included_in_original_scope' | 'potential_scope_change' | 'requires_manual_review';
  ai_analysis_reasoning?: string;
  estimated_hours: number;
  estimated_cost: number;
  currency: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'completed';
  share_token: string;
  client_response_notes?: string;
  reviewed_by_client_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectEstimate {
  id: string;
  user_id: string;
  project_id?: string;
  category: string;
  project_title: string;
  description?: string;
  complexity: 'low' | 'medium' | 'high' | 'enterprise';
  hourly_rate: number;
  currency: string;
  client_budget?: number;
  deadline_weeks?: number;
  suggested_price_min: number;
  suggested_price_max: number;
  suggested_hours: number;
  task_breakdown: Array<{ task: string; hours: number; cost: number; category: string }>;
  recommended_milestones: Array<{ name: string; percentage: number; amount: number; description: string }>;
  potential_risks: string[];
  assumptions_exclusions: string[];
  is_converted: boolean;
  created_at: string;
}

export interface ProjectMessage {
  id: string;
  project_id: string;
  milestone_id?: string;
  scope_change_request_id?: string;
  sender_type: 'freelancer' | 'client';
  sender_name: string;
  sender_email?: string;
  content: string;
  is_read: boolean;
  attachments?: Array<{ name: string; url: string; size?: string }>;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  project_id?: string;
  title: string;
  message: string;
  type: 'info' | 'scope_alert' | 'milestone_review' | 'payment_verified' | 'quotation_action' | 'deadline_warning';
  link_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface ClientPortalAccess {
  id: string;
  project_id: string;
  client_email: string;
  access_token: string;
  expires_at?: string;
  last_accessed_at?: string;
  created_at: string;
}

class DatabaseService {
  private supabase: SupabaseClient | null = null;
  private isSupabaseConfigured = false;

  // Local fallback storage for seamless offline / zero-setup operation
  private defaultUserId = 'user-scopepay-demo-1';
  private profile: Profile = {
    id: 'user-scopepay-demo-1',
    full_name: 'Alex Rivera',
    business_name: 'Rivera Creative Tech & Design',
    email: 'alex@riveracreative.io',
    default_currency: 'USD',
    created_at: new Date().toISOString()
  };

  private clients: Client[] = [
    {
      id: 'client-1',
      user_id: 'user-scopepay-demo-1',
      name: 'Sarah Jenkins',
      email: 'sarah@artisanbakery.com',
      company: 'Artisan Gourmet Bakery',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString()
    },
    {
      id: 'client-2',
      user_id: 'user-scopepay-demo-1',
      name: 'Marcus Vance',
      email: 'marcus@finnovate.tech',
      company: 'Finnovate SaaS',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString()
    }
  ];

  private projects: Project[] = [
    {
      id: 'proj-1',
      user_id: 'user-scopepay-demo-1',
      client_id: 'client-1',
      client_name: 'Sarah Jenkins',
      client_email: 'sarah@artisanbakery.com',
      title: 'E-Commerce Store & Custom Cake Ordering System',
      description: 'Custom headless storefront with bespoke cake configuration flow and customer checkout.',
      budget: 3200,
      currency: 'USD',
      status: 'approved',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString()
    },
    {
      id: 'proj-2',
      user_id: 'user-scopepay-demo-1',
      client_id: 'client-2',
      client_name: 'Marcus Vance',
      client_email: 'marcus@finnovate.tech',
      title: 'Fintech Analytics Dashboard MVP',
      description: 'Responsive financial metrics dashboard with interactive charts and export capabilities.',
      budget: 4500,
      currency: 'USD',
      status: 'proposed',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString()
    }
  ];

  private scopeVersions: ScopeVersion[] = [
    {
      id: 'scope-1',
      project_id: 'proj-1',
      version_number: 1,
      overview: 'Design and build an e-commerce website for Artisan Gourmet Bakery including brand styling, catalog browsing, cart, and PayPal Sandbox payment integration.',
      objectives: [
        'Establish a mobile-first online bakery presence',
        'Enable online pastry & cake orders with pickup date selection',
        'Streamline automated invoicing and client payments'
      ],
      deliverables: [
        { title: 'Responsive Storefront UI', description: '5 responsive pages: Home, Menu, Cake Customizer, Cart, Contact.', complexity: 'Medium' },
        { title: 'Cake Customization Wizard', description: 'Step-by-step selector for tiers, sponge flavor, frosting, and dietary options.', complexity: 'High' },
        { title: 'Checkout & PayPal Integration', description: 'Secure order checkout processing via PayPal Sandbox.', complexity: 'Medium' }
      ],
      features: [
        { category: 'Storefront', title: 'Product Showcase', details: 'High-res gallery with categorization and search.' },
        { category: 'Ordering', title: 'Date/Time Slot Picker', details: 'Pickup scheduling with minimum 48hr notice limitation.' },
        { category: 'Payments', title: 'PayPal Sandbox Orders', details: 'Instant checkout and payment confirmation receipts.' }
      ],
      exclusions: [
        'Native iOS or Android mobile application development',
        'Custom multi-vendor marketplace or external delivery driver dispatch integration',
        'Multi-currency automated tax calculations for international shipping'
      ],
      assumptions: [
        'Client provides high-resolution photography and menu copy within 5 business days',
        'PayPal Sandbox credentials and store logo will be supplied prior to kickoff',
        'Hosting infrastructure on Vercel/Netlify with custom domain DNS managed by client'
      ],
      missing_information: [
        'Confirmation of maximum daily pickup order limits',
        'Preferred refund and cancellation policy wording'
      ],
      timeline_days: 18,
      milestones: [
        { title: 'Phase 1: Wireframes & Visual Architecture', days: 4, deliverable_summary: 'Figma mockups and responsive wireframes approved.' },
        { title: 'Phase 2: Storefront & Ordering Wizard Development', days: 9, deliverable_summary: 'Frontend build and customizer logic functional.' },
        { title: 'Phase 3: PayPal Sandbox Integration & Deployment', days: 5, deliverable_summary: 'End-to-end payment testing, QA and launch.' }
      ],
      approval_status: 'approved',
      approved_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString()
    }
  ];

  private quotations: Quotation[] = [
    {
      id: 'quote-1',
      project_id: 'proj-1',
      scope_version_id: 'scope-1',
      quotation_number: 'QUO-2026-001',
      amount: 3200,
      currency: 'USD',
      status: 'accepted',
      valid_until: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString(),
      notes: 'Includes 2 rounds of design revisions and 30 days post-launch warranty.',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString()
    }
  ];

  private invoices: Invoice[] = [
    {
      id: 'inv-1',
      project_id: 'proj-1',
      quotation_id: 'quote-1',
      invoice_number: 'INV-2026-001',
      share_token: 'tok_artisan_deposit_9921',
      amount_total: 1600, // 50% upfront milestone
      currency: 'USD',
      status: 'pending',
      due_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString()
    }
  ];

  private payments: Payment[] = [
    {
      id: 'pay-sample-1',
      invoice_id: 'inv-1',
      paypal_order_id: '8XX92817290192',
      paypal_capture_id: 'CAP-991204812',
      amount: 1600,
      currency: 'USD',
      status: 'captured',
      payer_email: 'buyer-sandbox@artisanbakery.com',
      payer_name: 'Sarah Jenkins',
      captured_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString()
    }
  ];

  private milestones: Milestone[] = [
    {
      id: 'ms-1',
      project_id: 'proj-1',
      invoice_id: 'inv-1',
      title: 'Milestone 1: Wireframes, UX Architecture & Storefront Theme',
      description: 'Brand alignment, core cake ordering flow wireframes, responsive UI design tokens, and style approval.',
      amount: 1600,
      currency: 'USD',
      start_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString().split('T')[0],
      due_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString().split('T')[0],
      status: 'approved',
      approval_status: 'approved',
      submission_notes: 'All Figma layouts and mobile responsive wireframes uploaded for review.',
      client_feedback: 'Approved! Design aligns perfectly with our brand identity.',
      submitted_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
      reviewed_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString()
    },
    {
      id: 'ms-2',
      project_id: 'proj-1',
      title: 'Milestone 2: Cake Customizer Engine & Cart Checkout',
      description: 'Interactive step-by-step custom cake configurator with flavor/topping selectors and pickup scheduling.',
      amount: 1100,
      currency: 'USD',
      start_date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString().split('T')[0],
      due_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 8).toISOString().split('T')[0],
      status: 'submitted_for_review',
      approval_status: 'pending',
      submission_notes: 'The customizer wizard and date slot picker are deployed to staging for your team to test.',
      submitted_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString()
    },
    {
      id: 'ms-3',
      project_id: 'proj-1',
      title: 'Milestone 3: PayPal Sandbox Orders API & Launch QA',
      description: 'End-to-end sandbox payments, verification capture, customer invoice receipts, and final production handover.',
      amount: 500,
      currency: 'USD',
      start_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 9).toISOString().split('T')[0],
      due_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().split('T')[0],
      status: 'pending',
      approval_status: 'pending',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString()
    }
  ];

  private scopeChangeRequests: ScopeChangeRequest[] = [
    {
      id: 'cr-1',
      project_id: 'proj-1',
      request_number: 'CR-2026-001',
      title: 'Automated SMS Notification Delivery for Cake Pickup Slots',
      client_request_raw: 'Can we add automatic SMS text alerts to customers 2 hours prior to their cake pickup slot via Twilio?',
      classification: 'potential_scope_change',
      ai_analysis_reasoning: 'The original approved scope deliverables cover email receipts and web storefront workflows. Direct SMS gateway integration with carrier webhooks is a new service component.',
      estimated_hours: 6.5,
      estimated_cost: 450,
      currency: 'USD',
      status: 'sent',
      share_token: 'cr_tok_artisan_sms_4492',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString()
    }
  ];

  private projectEstimates: ProjectEstimate[] = [
    {
      id: 'est-1',
      user_id: 'user-scopepay-demo-1',
      project_id: 'proj-1',
      category: 'E-Commerce & Retail',
      project_title: 'Artisan Bakery Direct Storefront',
      description: 'Custom headless bakery storefront with dynamic cake customizer and PayPal payment integration.',
      complexity: 'medium',
      hourly_rate: 80,
      currency: 'USD',
      client_budget: 3500,
      deadline_weeks: 3,
      suggested_price_min: 2800,
      suggested_price_max: 3400,
      suggested_hours: 38,
      task_breakdown: [
        { task: 'UX wireframes & design system approval', hours: 8, cost: 640, category: 'Design' },
        { task: 'Cake customizer logic and options state', hours: 14, cost: 1120, category: 'Frontend' },
        { task: 'PayPal Sandbox orders capture integration', hours: 8, cost: 640, category: 'Payments' },
        { task: 'Testing, QA, responsive checks & deployment', hours: 8, cost: 640, category: 'DevOps' }
      ],
      recommended_milestones: [
        { name: 'Milestone 1: Wireframes & Theme Approval', percentage: 50, amount: 1600, description: 'Design signoff and project kickoff.' },
        { name: 'Milestone 2: Functional Customizer & Checkout', percentage: 35, amount: 1120, description: 'Core functional modules ready.' },
        { name: 'Milestone 3: Payment Testing & Launch Handover', percentage: 15, amount: 480, description: 'End-to-end verification and go-live.' }
      ],
      potential_risks: [
        'Delays in client high-res photo delivery may impact styling',
        'Complex pickup scheduling edge cases requiring manual approval'
      ],
      assumptions_exclusions: [
        'Client provides Twilio account or third-party API fees',
        'Up to 2 feedback rounds per milestone'
      ],
      is_converted: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString()
    }
  ];

  private projectMessages: ProjectMessage[] = [
    {
      id: 'msg-1',
      project_id: 'proj-1',
      milestone_id: 'ms-1',
      sender_type: 'freelancer',
      sender_name: 'Alex Rivera',
      sender_email: 'alex@riveracreative.io',
      content: 'Hi Sarah, welcome to ScopePay! I have uploaded the first round of wireframes and cake customizer flows for Milestone 1. Take a look and let me know your thoughts.',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString()
    },
    {
      id: 'msg-2',
      project_id: 'proj-1',
      milestone_id: 'ms-1',
      sender_type: 'client',
      sender_name: 'Sarah Jenkins',
      sender_email: 'sarah@artisanbakery.com',
      content: 'These look fantastic Alex! The cake tier selector is exactly what we envisioned. Approved!',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString()
    },
    {
      id: 'msg-3',
      project_id: 'proj-1',
      milestone_id: 'ms-2',
      sender_type: 'freelancer',
      sender_name: 'Alex Rivera',
      sender_email: 'alex@riveracreative.io',
      content: 'Milestone 2 is now submitted for review on staging. You can test the date picker and topping options live.',
      is_read: false,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString()
    }
  ];

  private notifications: Notification[] = [
    {
      id: 'notif-1',
      user_id: 'user-scopepay-demo-1',
      project_id: 'proj-1',
      title: 'Milestone 1 Approved by Client',
      message: 'Sarah Jenkins approved Milestone 1: Wireframes, UX Architecture & Storefront Theme.',
      type: 'milestone_review',
      link_url: '/projects/proj-1',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString()
    },
    {
      id: 'notif-2',
      user_id: 'user-scopepay-demo-1',
      project_id: 'proj-1',
      title: 'Payment Received ($1,600.00)',
      message: 'PayPal Sandbox payment captured for Invoice INV-2026-001 (Milestone 1 deposit).',
      type: 'payment_verified',
      link_url: '/payments',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString()
    },
    {
      id: 'notif-3',
      user_id: 'user-scopepay-demo-1',
      project_id: 'proj-1',
      title: 'Scope Change Request CR-2026-001 Sent',
      message: 'Scope change estimate for SMS Pickup Notifications was sent to Sarah Jenkins for client review.',
      type: 'scope_alert',
      link_url: '/scope-protection',
      is_read: false,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString()
    }
  ];

  private clientPortalTokens: ClientPortalAccess[] = [
    {
      id: 'portal-token-1',
      project_id: 'proj-1',
      client_email: 'sarah@artisanbakery.com',
      access_token: 'portal_tok_artisan_sec_9918',
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString()
    }
  ];

  private webhookEvents: Array<{ id: string; event_id: string; event_type: string; processed_at: string }> = [];

  constructor() {
    const supabaseKey = config.supabase.serviceKey || config.supabase.anonKey;
    if (config.supabase.url && supabaseKey) {
      try {
        this.supabase = createClient(config.supabase.url, supabaseKey);
        this.isSupabaseConfigured = true;
        console.log('[DatabaseService] Connected to Supabase PostgreSQL at ' + config.supabase.url);
      } catch (err) {
        console.warn('[DatabaseService] Failed to initialize Supabase client, using local store', err);
      }
    } else {
      console.log('[DatabaseService] Supabase credentials not set, operating in robust local development store mode');
    }
  }

  private async safeSupabase<T>(queryPromise: PromiseLike<T>, timeoutMs = 1200): Promise<T | null> {
    try {
      const res = await Promise.race([
        queryPromise,
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Supabase timeout')), timeoutMs))
      ]);
      return res;
    } catch {
      return null;
    }
  }

  // --- Profile Methods ---
  async getProfile(): Promise<Profile> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('profiles').select('*').limit(1).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as Profile;
    }
    return this.profile;
  }

  async updateProfile(updates: Partial<Profile>): Promise<Profile> {
    this.profile = { ...this.profile, ...updates };
    if (this.supabase) {
      await this.supabase.from('profiles').upsert(this.profile);
    }
    return this.profile;
  }

  // --- Client Methods ---
  async getClients(): Promise<Client[]> {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('clients').select('*').order('created_at', { ascending: false });
      if (!error && data) return data as Client[];
    }
    return this.clients;
  }

  async createClient(clientData: { name: string; email: string; company?: string }): Promise<Client> {
    const newClient: Client = {
      id: uuidv4(),
      user_id: this.defaultUserId,
      name: clientData.name,
      email: clientData.email,
      company: clientData.company,
      created_at: new Date().toISOString()
    };
    if (this.supabase) {
      await this.supabase.from('clients').insert(newClient);
    }
    this.clients.unshift(newClient);
    return newClient;
  }

  // --- Project Methods ---
  async getProjects(): Promise<Project[]> {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('projects').select('*').order('created_at', { ascending: false });
      if (!error && data) return data as Project[];
    }
    return this.projects;
  }

  async getProjectById(id: string): Promise<Project | null> {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('projects').select('*').eq('id', id).single();
      if (!error && data) return data as Project;
    }
    return this.projects.find(p => p.id === id) || null;
  }

  async createProject(projectData: {
    title: string;
    description?: string;
    budget?: number;
    currency?: string;
    client_name?: string;
    client_email?: string;
  }): Promise<Project> {
    let clientId: string | undefined;
    if (projectData.client_name && projectData.client_email) {
      let existingClient = this.clients.find(c => c.email.toLowerCase() === projectData.client_email?.toLowerCase());
      if (!existingClient) {
        existingClient = await this.createClient({
          name: projectData.client_name,
          email: projectData.client_email
        });
      }
      clientId = existingClient.id;
    }

    const newProject: Project = {
      id: uuidv4(),
      user_id: this.defaultUserId,
      client_id: clientId,
      client_name: projectData.client_name,
      client_email: projectData.client_email,
      title: projectData.title,
      description: projectData.description || '',
      budget: projectData.budget || 0,
      currency: projectData.currency || 'USD',
      status: 'draft',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (this.supabase) {
      await this.supabase.from('projects').insert(newProject);
    }
    this.projects.unshift(newProject);
    return newProject;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | null> {
    const proj = this.projects.find(p => p.id === id);
    if (!proj) return null;
    Object.assign(proj, updates, { updated_at: new Date().toISOString() });
    if (this.supabase) {
      await this.supabase.from('projects').update(updates).eq('id', id);
    }
    return proj;
  }

  // --- Scope Version Methods ---
  async getScopeVersions(projectId: string): Promise<ScopeVersion[]> {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('scope_versions').select('*').eq('project_id', projectId).order('version_number', { ascending: false });
      if (!error && data) return data as ScopeVersion[];
    }
    return this.scopeVersions.filter(s => s.project_id === projectId);
  }

  async getScopeVersionById(id: string): Promise<ScopeVersion | null> {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('scope_versions').select('*').eq('id', id).single();
      if (!error && data) return data as ScopeVersion;
    }
    return this.scopeVersions.find(s => s.id === id) || null;
  }

  async createScopeVersion(scopeData: Omit<ScopeVersion, 'id' | 'created_at'>): Promise<ScopeVersion> {
    const existing = this.scopeVersions.filter(s => s.project_id === scopeData.project_id);
    const versionNumber = scopeData.version_number || (existing.length + 1);

    const newScope: ScopeVersion = {
      ...scopeData,
      id: uuidv4(),
      version_number: versionNumber,
      created_at: new Date().toISOString()
    };

    if (this.supabase) {
      await this.supabase.from('scope_versions').insert(newScope);
    }
    this.scopeVersions.unshift(newScope);
    return newScope;
  }

  async approveScopeVersion(id: string): Promise<ScopeVersion | null> {
    const scope = this.scopeVersions.find(s => s.id === id);
    if (!scope) return null;
    scope.approval_status = 'approved';
    scope.approved_at = new Date().toISOString();

    // Also update project status to approved
    await this.updateProject(scope.project_id, { status: 'approved' });

    if (this.supabase) {
      await this.supabase.from('scope_versions').update({
        approval_status: 'approved',
        approved_at: scope.approved_at
      }).eq('id', id);
    }
    return scope;
  }

  // --- Quotation Methods ---
  async getQuotations(projectId?: string): Promise<Quotation[]> {
    if (this.supabase) {
      let query = this.supabase.from('quotations').select('*').order('created_at', { ascending: false });
      if (projectId) query = query.eq('project_id', projectId);
      const { data, error } = await query;
      if (!error && data) return data as Quotation[];
    }
    if (projectId) return this.quotations.filter(q => q.project_id === projectId);
    return this.quotations;
  }

  async getQuotationById(id: string): Promise<Quotation | null> {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('quotations').select('*').eq('id', id).single();
      if (!error && data) return data as Quotation;
    }
    return this.quotations.find(q => q.id === id) || null;
  }

  async createQuotation(data: {
    project_id: string;
    scope_version_id?: string;
    amount: number;
    currency?: string;
    notes?: string;
    valid_days?: number;
  }): Promise<Quotation> {
    const count = this.quotations.length + 1;
    const year = new Date().getFullYear();
    const quotation_number = `QUO-${year}-${String(count).padStart(3, '0')}`;
    const validUntil = new Date(Date.now() + 1000 * 60 * 60 * 24 * (data.valid_days || 14)).toISOString();

    const newQuotation: Quotation = {
      id: uuidv4(),
      project_id: data.project_id,
      scope_version_id: data.scope_version_id,
      quotation_number,
      amount: data.amount,
      currency: data.currency || 'USD',
      status: 'draft',
      valid_until: validUntil,
      notes: data.notes || '',
      created_at: new Date().toISOString()
    };

    if (this.supabase) {
      await this.supabase.from('quotations').insert(newQuotation);
    }
    this.quotations.unshift(newQuotation);
    return newQuotation;
  }

  async updateQuotationStatus(id: string, status: Quotation['status']): Promise<Quotation | null> {
    const q = this.quotations.find(item => item.id === id);
    if (!q) return null;
    q.status = status;
    if (this.supabase) {
      await this.supabase.from('quotations').update({ status }).eq('id', id);
    }
    return q;
  }

  // --- Invoice Methods ---
  async getInvoices(projectId?: string): Promise<Invoice[]> {
    if (this.supabase) {
      let query = this.supabase.from('invoices').select('*').order('created_at', { ascending: false });
      if (projectId) query = query.eq('project_id', projectId);
      const { data, error } = await query;
      if (!error && data) return data as Invoice[];
    }
    if (projectId) return this.invoices.filter(i => i.project_id === projectId);
    return this.invoices;
  }

  async getInvoiceById(id: string): Promise<Invoice | null> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('invoices').select('*').eq('id', id).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as Invoice;
    }
    return this.invoices.find(i => i.id === id) || null;
  }

  async getInvoiceByShareToken(token: string): Promise<Invoice | null> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('invoices').select('*').eq('share_token', token).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as Invoice;
    }
    return this.invoices.find(i => i.share_token === token || i.id === token) || null;
  }

  async createInvoice(data: {
    project_id: string;
    quotation_id?: string;
    amount_total: number;
    currency?: string;
    due_days?: number;
  }): Promise<Invoice> {
    const count = this.invoices.length + 1;
    const year = new Date().getFullYear();
    const invoice_number = `INV-${year}-${String(count).padStart(3, '0')}`;
    const share_token = `tok_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const dueDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * (data.due_days || 7)).toISOString();

    const newInvoice: Invoice = {
      id: uuidv4(),
      project_id: data.project_id,
      quotation_id: data.quotation_id,
      invoice_number,
      share_token,
      amount_total: data.amount_total,
      currency: data.currency || 'USD',
      status: 'pending',
      due_date: dueDate,
      created_at: new Date().toISOString()
    };

    if (this.supabase) {
      await this.supabase.from('invoices').insert(newInvoice);
    }
    this.invoices.unshift(newInvoice);
    return newInvoice;
  }

  async updateInvoiceStatus(id: string, status: Invoice['status']): Promise<Invoice | null> {
    const inv = this.invoices.find(i => i.id === id);
    if (!inv) return null;
    inv.status = status;
    if (this.supabase) {
      await this.supabase.from('invoices').update({ status }).eq('id', id);
    }
    return inv;
  }

  // --- Payment Methods ---
  async getPayments(): Promise<Payment[]> {
    if (this.supabase) {
      const { data, error } = await this.supabase.from('payments').select('*').order('created_at', { ascending: false });
      if (!error && data) return data as Payment[];
    }
    return this.payments;
  }

  async createPayment(paymentData: Omit<Payment, 'id' | 'created_at'>): Promise<Payment> {
    const newPayment: Payment = {
      ...paymentData,
      id: uuidv4(),
      created_at: new Date().toISOString()
    };
    if (this.supabase) {
      await this.supabase.from('payments').insert(newPayment);
    }
    this.payments.unshift(newPayment);
    return newPayment;
  }

  // --- Webhook Events ---
  async hasProcessedWebhook(eventId: string): Promise<boolean> {
    if (this.supabase) {
      const { data } = await this.supabase.from('payment_webhook_events').select('id').eq('paypal_event_id', eventId).single();
      if (data) return true;
    }
    return this.webhookEvents.some(w => w.event_id === eventId);
  }

  async recordWebhookEvent(eventId: string, eventType: string): Promise<void> {
    const record = {
      id: uuidv4(),
      event_id: eventId,
      event_type: eventType,
      processed_at: new Date().toISOString()
    };
    this.webhookEvents.push(record);
    if (this.supabase) {
      await this.supabase.from('payment_webhook_events').insert({
        paypal_event_id: eventId,
        event_type: eventType
      });
    }
  }

  // --- Milestone Methods (Feature 3) ---
  async getMilestones(projectId?: string): Promise<Milestone[]> {
    if (this.supabase) {
      let query = this.supabase.from('milestones').select('*').order('created_at', { ascending: true });
      if (projectId) query = query.eq('project_id', projectId);
      const res = await this.safeSupabase(query);
      if (res && !(res as any).error && (res as any).data) return (res as any).data as Milestone[];
    }
    if (projectId) return this.milestones.filter(m => m.project_id === projectId);
    return this.milestones;
  }

  async getMilestoneById(id: string): Promise<Milestone | null> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('milestones').select('*').eq('id', id).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as Milestone;
    }
    return this.milestones.find(m => m.id === id) || null;
  }

  async createMilestone(data: Omit<Milestone, 'id' | 'created_at' | 'updated_at'>): Promise<Milestone> {
    const newMilestone: Milestone = {
      ...data,
      id: uuidv4(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('milestones').insert(newMilestone));
    }
    this.milestones.push(newMilestone);
    return newMilestone;
  }

  async updateMilestone(id: string, updates: Partial<Milestone>): Promise<Milestone | null> {
    const m = this.milestones.find(item => item.id === id);
    if (!m) return null;
    Object.assign(m, updates, { updated_at: new Date().toISOString() });
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('milestones').update(updates).eq('id', id));
    }
    return m;
  }

  async submitMilestoneForReview(id: string, submissionNotes: string): Promise<Milestone | null> {
    const m = this.milestones.find(item => item.id === id);
    if (!m) return null;
    m.status = 'submitted_for_review';
    m.approval_status = 'pending';
    m.submission_notes = submissionNotes;
    m.submitted_at = new Date().toISOString();
    m.updated_at = new Date().toISOString();
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('milestones').update({
        status: m.status,
        approval_status: m.approval_status,
        submission_notes: m.submission_notes,
        submitted_at: m.submitted_at,
        updated_at: m.updated_at
      }).eq('id', id));
    }

    // Trigger Notification for Review Submission
    await this.createNotification({
      user_id: this.defaultUserId,
      project_id: m.project_id,
      title: `Milestone Submitted for Review`,
      message: `"${m.title}" has been submitted for client approval.`,
      type: 'milestone_review',
      link_url: `/projects/${m.project_id}`
    });

    return m;
  }

  async reviewMilestone(id: string, decision: 'approved' | 'revisions_requested', feedback?: string): Promise<Milestone | null> {
    const m = this.milestones.find(item => item.id === id);
    if (!m) return null;
    m.status = decision === 'approved' ? 'approved' : 'revisions_requested';
    m.approval_status = decision;
    m.client_feedback = feedback || '';
    m.reviewed_at = new Date().toISOString();
    m.updated_at = new Date().toISOString();
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('milestones').update({
        status: m.status,
        approval_status: m.approval_status,
        client_feedback: m.client_feedback,
        reviewed_at: m.reviewed_at,
        updated_at: m.updated_at
      }).eq('id', id));
    }

    await this.createNotification({
      user_id: this.defaultUserId,
      project_id: m.project_id,
      title: decision === 'approved' ? `Milestone Approved by Client` : `Revisions Requested on Milestone`,
      message: `"${m.title}" was ${decision === 'approved' ? 'approved' : 'marked for revisions'}. Feedback: ${feedback || 'None provided.'}`,
      type: 'milestone_review',
      link_url: `/projects/${m.project_id}`
    });

    return m;
  }

  // --- Scope Change Request Methods (Feature 1) ---
  async getScopeChangeRequests(projectId?: string): Promise<ScopeChangeRequest[]> {
    if (this.supabase) {
      let query = this.supabase.from('scope_change_requests').select('*').order('created_at', { ascending: false });
      if (projectId) query = query.eq('project_id', projectId);
      const res = await this.safeSupabase(query);
      if (res && !(res as any).error && (res as any).data) return (res as any).data as ScopeChangeRequest[];
    }
    if (projectId) return this.scopeChangeRequests.filter(cr => cr.project_id === projectId);
    return this.scopeChangeRequests;
  }

  async getScopeChangeRequestById(id: string): Promise<ScopeChangeRequest | null> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('scope_change_requests').select('*').eq('id', id).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as ScopeChangeRequest;
    }
    return this.scopeChangeRequests.find(cr => cr.id === id) || null;
  }

  async getScopeChangeRequestByShareToken(token: string): Promise<ScopeChangeRequest | null> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('scope_change_requests').select('*').eq('share_token', token).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as ScopeChangeRequest;
    }
    return this.scopeChangeRequests.find(cr => cr.share_token === token || cr.id === token) || null;
  }

  async createScopeChangeRequest(data: Omit<ScopeChangeRequest, 'id' | 'created_at' | 'updated_at' | 'request_number' | 'share_token'>): Promise<ScopeChangeRequest> {
    const year = new Date().getFullYear();
    const count = this.scopeChangeRequests.length + 1;
    const request_number = `CR-${year}-${String(count).padStart(3, '0')}`;
    const share_token = `cr_tok_${uuidv4().replace(/-/g, '').slice(0, 16)}`;

    const newCR: ScopeChangeRequest = {
      ...data,
      id: uuidv4(),
      request_number,
      share_token,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('scope_change_requests').insert(newCR));
    }
    this.scopeChangeRequests.unshift(newCR);

    await this.createNotification({
      user_id: this.defaultUserId,
      project_id: data.project_id,
      title: `Scope Change Request ${request_number} Drafted`,
      message: `"${data.title}" created with estimate of ${data.currency} ${data.estimated_cost} (${data.estimated_hours} hrs).`,
      type: 'scope_alert',
      link_url: `/scope-protection`
    });

    return newCR;
  }

  async updateScopeChangeRequest(id: string, updates: Partial<ScopeChangeRequest>): Promise<ScopeChangeRequest | null> {
    const cr = this.scopeChangeRequests.find(item => item.id === id);
    if (!cr) return null;
    Object.assign(cr, updates, { updated_at: new Date().toISOString() });
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('scope_change_requests').update(updates).eq('id', id));
    }
    return cr;
  }

  // --- Project Estimate Methods (Feature 2) ---
  async getProjectEstimates(userId?: string): Promise<ProjectEstimate[]> {
    if (this.supabase) {
      const uid = userId || this.defaultUserId;
      const res = await this.safeSupabase(this.supabase.from('project_estimates').select('*').eq('user_id', uid).order('created_at', { ascending: false }));
      if (res && !(res as any).error && (res as any).data) return (res as any).data as ProjectEstimate[];
    }
    return this.projectEstimates;
  }

  async getProjectEstimateById(id: string): Promise<ProjectEstimate | null> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('project_estimates').select('*').eq('id', id).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as ProjectEstimate;
    }
    return this.projectEstimates.find(e => e.id === id) || null;
  }

  async createProjectEstimate(data: Omit<ProjectEstimate, 'id' | 'created_at'>): Promise<ProjectEstimate> {
    const newEst: ProjectEstimate = {
      ...data,
      id: uuidv4(),
      created_at: new Date().toISOString()
    };
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('project_estimates').insert(newEst));
    }
    this.projectEstimates.unshift(newEst);
    return newEst;
  }

  // --- Project Messages Methods (Feature 8) ---
  async getMessages(projectId: string): Promise<ProjectMessage[]> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('project_messages').select('*').eq('project_id', projectId).order('created_at', { ascending: true }));
      if (res && !(res as any).error && (res as any).data) return (res as any).data as ProjectMessage[];
    }
    return this.projectMessages.filter(m => m.project_id === projectId);
  }

  async createMessage(data: Omit<ProjectMessage, 'id' | 'created_at' | 'is_read'>): Promise<ProjectMessage> {
    const newMsg: ProjectMessage = {
      ...data,
      id: uuidv4(),
      is_read: false,
      created_at: new Date().toISOString()
    };
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('project_messages').insert(newMsg));
    }
    this.projectMessages.push(newMsg);
    return newMsg;
  }

  // --- Notification Methods (Feature 7) ---
  async getNotifications(userId?: string): Promise<Notification[]> {
    if (this.supabase) {
      const uid = userId || this.defaultUserId;
      const res = await this.safeSupabase(this.supabase.from('notifications').select('*').eq('user_id', uid).order('created_at', { ascending: false }));
      if (res && !(res as any).error && (res as any).data) return (res as any).data as Notification[];
    }
    return this.notifications;
  }

  async createNotification(data: Omit<Notification, 'id' | 'created_at' | 'is_read'>): Promise<Notification> {
    const notif: Notification = {
      ...data,
      id: uuidv4(),
      is_read: false,
      created_at: new Date().toISOString()
    };
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('notifications').insert(notif));
    }
    this.notifications.unshift(notif);
    return notif;
  }

  async markNotificationAsRead(id: string): Promise<boolean> {
    const notif = this.notifications.find(n => n.id === id);
    if (notif) notif.is_read = true;
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('notifications').update({ is_read: true }).eq('id', id));
    }
    return true;
  }

  async markAllNotificationsAsRead(userId?: string): Promise<boolean> {
    this.notifications.forEach(n => { n.is_read = true; });
    if (this.supabase) {
      const uid = userId || this.defaultUserId;
      await this.safeSupabase(this.supabase.from('notifications').update({ is_read: true }).eq('user_id', uid));
    }
    return true;
  }

  // --- Client Portal Access Token Methods (Feature 4) ---
  async getClientPortalAccess(token: string): Promise<ClientPortalAccess | null> {
    if (this.supabase) {
      const res = await this.safeSupabase(this.supabase.from('client_portal_access').select('*').eq('access_token', token).single());
      if (res && !(res as any).error && (res as any).data) return (res as any).data as ClientPortalAccess;
    }
    return this.clientPortalTokens.find(t => t.access_token === token) || null;
  }

  async createClientPortalAccess(projectId: string, clientEmail: string): Promise<ClientPortalAccess> {
    const existing = this.clientPortalTokens.find(t => t.project_id === projectId && t.client_email === clientEmail);
    if (existing) return existing;

    const record: ClientPortalAccess = {
      id: uuidv4(),
      project_id: projectId,
      client_email: clientEmail,
      access_token: `portal_tok_${uuidv4().replace(/-/g, '').slice(0, 18)}`,
      created_at: new Date().toISOString()
    };
    if (this.supabase) {
      await this.safeSupabase(this.supabase.from('client_portal_access').insert(record));
    }
    this.clientPortalTokens.push(record);
    return record;
  }

  // Comprehensive analytics for dashboard (Feature 6 & 9)
  async getDashboardSummary(filters?: { dateRange?: string; status?: string; client?: string; currency?: string }) {
    let projects = await this.getProjects();
    let invoices = await this.getInvoices();
    let quotations = await this.getQuotations();
    let payments = await this.getPayments();
    let milestones = await this.getMilestones();

    // Apply currency filter if specified
    if (filters?.currency && filters.currency !== 'ALL') {
      projects = projects.filter(p => p.currency === filters.currency);
      invoices = invoices.filter(i => i.currency === filters.currency);
      quotations = quotations.filter(q => q.currency === filters.currency);
      payments = payments.filter(p => p.currency === filters.currency);
      milestones = milestones.filter(m => m.currency === filters.currency);
    }

    // Apply project status filter if specified
    if (filters?.status && filters.status !== 'ALL') {
      projects = projects.filter(p => p.status === filters.status);
    }

    const totalProjectValue = projects.reduce((acc, p) => acc + Number(p.budget || 0), 0);
    const activeProjects = projects.filter(p => ['proposed', 'approved', 'in_progress'].includes(p.status)).length;
    const completedProjects = projects.filter(p => p.status === 'completed').length;

    const outstandingInvoices = invoices.filter(i => i.status === 'pending');
    const now = new Date();
    const overdueInvoices = outstandingInvoices.filter(i => i.due_date && new Date(i.due_date) < now);
    const outstandingAmount = outstandingInvoices.reduce((acc, curr) => acc + Number(curr.amount_total), 0);
    const overdueAmount = overdueInvoices.reduce((acc, curr) => acc + Number(curr.amount_total), 0);

    const paidInvoices = invoices.filter(i => i.status === 'paid');
    const receivedPayments = payments.filter(p => p.status === 'captured');
    const totalReceivedAmount = receivedPayments.reduce((acc, curr) => acc + Number(curr.amount), 0);

    const pendingQuotations = quotations.filter(q => ['draft', 'sent'].includes(q.status)).length;
    const acceptedQuotations = quotations.filter(q => q.status === 'accepted').length;

    // Milestone completion progress
    const totalMilestones = milestones.length;
    const completedMilestones = milestones.filter(m => ['approved', 'completed', 'paid'].includes(m.status)).length;
    const milestoneProgressPercent = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

    // Project status distribution
    const statusDistribution = {
      draft: projects.filter(p => p.status === 'draft').length,
      proposed: projects.filter(p => p.status === 'proposed').length,
      approved: projects.filter(p => p.status === 'approved').length,
      in_progress: projects.filter(p => p.status === 'in_progress').length,
      completed: completedProjects,
      cancelled: projects.filter(p => p.status === 'cancelled').length
    };

    // Monthly revenue trend (last 6 months)
    const monthlyRevenue: Array<{ month: string; amount: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthLabel = d.toLocaleString('default', { month: 'short' });
      const year = d.getFullYear();
      const monthIndex = d.getMonth();

      const monthPayments = receivedPayments.filter(p => {
        const pDate = new Date(p.captured_at || p.created_at);
        return pDate.getFullYear() === year && pDate.getMonth() === monthIndex;
      });
      const monthTotal = monthPayments.reduce((acc, curr) => acc + Number(curr.amount), 0);
      monthlyRevenue.push({ month: monthLabel, amount: monthTotal });
    }

    // Currency Breakdown
    const currencyTotals: Record<string, { totalValue: number; received: number; outstanding: number }> = {};
    for (const inv of invoices) {
      const cur = inv.currency || 'USD';
      if (!currencyTotals[cur]) currencyTotals[cur] = { totalValue: 0, received: 0, outstanding: 0 };
      if (inv.status === 'paid') {
        currencyTotals[cur].received += Number(inv.amount_total);
      } else if (inv.status === 'pending') {
        currencyTotals[cur].outstanding += Number(inv.amount_total);
      }
      currencyTotals[cur].totalValue += Number(inv.amount_total);
    }

    return {
      totalProjects: projects.length,
      totalProjectValue,
      totalReceivedAmount,
      outstandingAmount,
      overdueAmount,
      activeProjects,
      completedProjects,
      outstandingInvoicesCount: outstandingInvoices.length,
      overdueInvoicesCount: overdueInvoices.length,
      paidInvoicesCount: paidInvoices.length,
      pendingQuotationsCount: pendingQuotations,
      acceptedQuotationsCount: acceptedQuotations,
      milestoneCompletionProgress: milestoneProgressPercent,
      totalMilestones,
      completedMilestones,
      statusDistribution,
      monthlyRevenue,
      currencyTotals,
      recentProjects: projects.slice(0, 5),
      recentPayments: payments.slice(0, 5),
      recentInvoices: invoices.slice(0, 5)
    };
  }
}

export const dbService = new DatabaseService();
