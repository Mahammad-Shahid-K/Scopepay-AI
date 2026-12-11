-- ScopePay AI - Enterprise Upgrade Migration
-- Migration: 001_enterprise_upgrade.sql
-- Description: Adds tables and RLS for Milestones, Scope Change Requests, AI Estimates, Project Chat, and Notifications.

-- 1. Milestones Table
CREATE TABLE IF NOT EXISTS public.milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  currency TEXT NOT NULL DEFAULT 'USD',
  start_date DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, in_progress, submitted_for_review, approved, revisions_requested, completed, paid
  approval_status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, revisions_requested
  submission_notes TEXT,
  client_feedback TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Scope Change Requests Table (Feature 1)
CREATE TABLE IF NOT EXISTS public.scope_change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  request_number TEXT NOT NULL,
  title TEXT NOT NULL,
  client_request_raw TEXT NOT NULL,
  classification TEXT NOT NULL DEFAULT 'potential_scope_change', -- included_in_original_scope, potential_scope_change, requires_manual_review
  ai_analysis_reasoning TEXT,
  estimated_hours NUMERIC(8, 1) DEFAULT 0.0,
  estimated_cost NUMERIC(12, 2) DEFAULT 0.00,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'draft', -- draft, sent, approved, rejected, completed
  share_token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  client_response_notes TEXT,
  reviewed_by_client_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Project Estimates Table (Feature 2)
CREATE TABLE IF NOT EXISTS public.project_estimates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  project_title TEXT NOT NULL,
  description TEXT,
  complexity TEXT NOT NULL DEFAULT 'medium', -- low, medium, high, enterprise
  hourly_rate NUMERIC(10, 2) DEFAULT 75.00,
  currency TEXT NOT NULL DEFAULT 'USD',
  client_budget NUMERIC(12, 2),
  deadline_weeks INTEGER,
  suggested_price_min NUMERIC(12, 2) NOT NULL,
  suggested_price_max NUMERIC(12, 2) NOT NULL,
  suggested_hours NUMERIC(8, 1) NOT NULL,
  task_breakdown JSONB DEFAULT '[]'::jsonb,
  recommended_milestones JSONB DEFAULT '[]'::jsonb,
  potential_risks JSONB DEFAULT '[]'::jsonb,
  assumptions_exclusions JSONB DEFAULT '[]'::jsonb,
  is_converted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Project Messages Table (Feature 8)
CREATE TABLE IF NOT EXISTS public.project_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL,
  scope_change_request_id UUID REFERENCES public.scope_change_requests(id) ON DELETE SET NULL,
  sender_type TEXT NOT NULL DEFAULT 'freelancer', -- freelancer, client
  sender_name TEXT NOT NULL,
  sender_email TEXT,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Notifications Table (Feature 7)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info', -- info, scope_alert, milestone_review, payment_verified, quotation_action, deadline_warning
  link_url TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Client Portal Access Tokens (Feature 4)
CREATE TABLE IF NOT EXISTS public.client_portal_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_email TEXT NOT NULL,
  access_token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex'),
  expires_at TIMESTAMPTZ,
  last_accessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for performant lookups
CREATE INDEX IF NOT EXISTS idx_milestones_project ON public.milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_milestones_invoice ON public.milestones(invoice_id);
CREATE INDEX IF NOT EXISTS idx_scope_change_project ON public.scope_change_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_scope_change_token ON public.scope_change_requests(share_token);
CREATE INDEX IF NOT EXISTS idx_project_estimates_user ON public.project_estimates(user_id);
CREATE INDEX IF NOT EXISTS idx_project_messages_project ON public.project_messages(project_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_client_portal_token ON public.client_portal_access(access_token);

-- Enable Row Level Security (RLS)
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scope_change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_portal_access ENABLE ROW LEVEL SECURITY;

-- Milestones Policies
CREATE POLICY "Freelancers can manage project milestones"
  ON public.milestones FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = milestones.project_id
      AND projects.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = milestones.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Scope Change Requests Policies
CREATE POLICY "Freelancers can manage scope change requests"
  ON public.scope_change_requests FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = scope_change_requests.project_id
      AND projects.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = scope_change_requests.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Project Estimates Policies
CREATE POLICY "Users can manage their project estimates"
  ON public.project_estimates FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Project Messages Policies
CREATE POLICY "Users can view and send project messages"
  ON public.project_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = project_messages.project_id
      AND projects.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = project_messages.project_id
      AND projects.user_id = auth.uid()
    )
  );

-- Notifications Policies
CREATE POLICY "Users can manage their notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
