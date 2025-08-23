-- Execute all setup scripts in correct order
-- This script runs the database setup for LiveCodeShare

-- First, create all tables
-- User profiles table (references auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rooms table for collaborative sessions
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  language TEXT NOT NULL DEFAULT 'javascript',
  is_public BOOLEAN NOT NULL DEFAULT true,
  password_hash TEXT, -- For private rooms
  max_users INTEGER DEFAULT 10,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table for storing code content
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Room participants for tracking active users
CREATE TABLE IF NOT EXISTS public.room_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cursor_position INTEGER DEFAULT 0,
  selection_start INTEGER DEFAULT 0,
  selection_end INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

-- Document snapshots for version history
CREATE TABLE IF NOT EXISTS public.document_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  version INTEGER NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_snapshots ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies
-- Profiles policies
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "profiles_delete_own" ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- Rooms policies
CREATE POLICY "rooms_select_public_or_participant" ON public.rooms
  FOR SELECT USING (
    is_public = true OR 
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.room_participants 
      WHERE room_id = id AND user_id = auth.uid()
    )
  );

CREATE POLICY "rooms_insert_own" ON public.rooms
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "rooms_update_creator" ON public.rooms
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "rooms_delete_creator" ON public.rooms
  FOR DELETE USING (auth.uid() = created_by);

-- Documents policies (accessible to room participants)
CREATE POLICY "documents_select_participants" ON public.documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.room_participants 
      WHERE room_id = documents.room_id AND user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = documents.room_id AND created_by = auth.uid()
    )
  );

CREATE POLICY "documents_insert_participants" ON public.documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.room_participants 
      WHERE room_id = documents.room_id AND user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = documents.room_id AND created_by = auth.uid()
    )
  );

CREATE POLICY "documents_update_participants" ON public.documents
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.room_participants 
      WHERE room_id = documents.room_id AND user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = documents.room_id AND created_by = auth.uid()
    )
  );

-- Room participants policies
CREATE POLICY "participants_select_room_members" ON public.room_participants
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.room_participants rp2 
      WHERE rp2.room_id = room_participants.room_id AND rp2.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = room_participants.room_id AND created_by = auth.uid()
    )
  );

CREATE POLICY "participants_insert_own" ON public.room_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "participants_update_own" ON public.room_participants
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "participants_delete_own_or_creator" ON public.room_participants
  FOR DELETE USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = room_participants.room_id AND created_by = auth.uid()
    )
  );

-- Document snapshots policies
CREATE POLICY "snapshots_select_participants" ON public.document_snapshots
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.room_participants rp ON d.room_id = rp.room_id
      WHERE d.id = document_snapshots.document_id AND rp.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.rooms r ON d.room_id = r.id
      WHERE d.id = document_snapshots.document_id AND r.created_by = auth.uid()
    )
  );

CREATE POLICY "snapshots_insert_participants" ON public.document_snapshots
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.room_participants rp ON d.room_id = rp.room_id
      WHERE d.id = document_snapshots.document_id AND rp.user_id = auth.uid()
    )
  );

-- Create Functions and Triggers
-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', 'Anonymous User')
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Trigger for auto-creating profiles
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Triggers for updating timestamps
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_rooms_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- Function to clean up inactive participants
CREATE OR REPLACE FUNCTION public.cleanup_inactive_participants()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.room_participants
  SET is_active = false
  WHERE last_seen < NOW() - INTERVAL '5 minutes';
END;
$$;
