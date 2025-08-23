-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;

DROP POLICY IF EXISTS "rooms_select_public_or_participant" ON public.rooms;
DROP POLICY IF EXISTS "rooms_insert_own" ON public.rooms;
DROP POLICY IF EXISTS "rooms_update_creator" ON public.rooms;
DROP POLICY IF EXISTS "rooms_delete_creator" ON public.rooms;

DROP POLICY IF EXISTS "documents_select_participants" ON public.documents;
DROP POLICY IF EXISTS "documents_insert_participants" ON public.documents;
DROP POLICY IF EXISTS "documents_update_participants" ON public.documents;

DROP POLICY IF EXISTS "participants_select_room_members" ON public.room_participants;
DROP POLICY IF EXISTS "participants_insert_own" ON public.room_participants;
DROP POLICY IF EXISTS "participants_update_own" ON public.room_participants;
DROP POLICY IF EXISTS "participants_delete_own_or_creator" ON public.room_participants;

DROP POLICY IF EXISTS "snapshots_select_participants" ON public.document_snapshots;
DROP POLICY IF EXISTS "snapshots_insert_participants" ON public.document_snapshots;

-- Simplified policies without circular dependencies

-- Profiles policies (no changes needed)
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "profiles_delete_own" ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- Simplified rooms policies - removed room_participants check to break recursion
CREATE POLICY "rooms_select_public_or_creator" ON public.rooms
  FOR SELECT USING (
    is_public = true OR 
    created_by = auth.uid()
  );

CREATE POLICY "rooms_insert_own" ON public.rooms
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "rooms_update_creator" ON public.rooms
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "rooms_delete_creator" ON public.rooms
  FOR DELETE USING (auth.uid() = created_by);

-- Simplified room participants policies - removed recursive self-reference
CREATE POLICY "participants_select_own_or_creator" ON public.room_participants
  FOR SELECT USING (
    user_id = auth.uid() OR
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

-- Documents policies - only check room creator, not participants to avoid recursion
CREATE POLICY "documents_select_creator" ON public.documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = documents.room_id AND created_by = auth.uid()
    )
  );

CREATE POLICY "documents_insert_creator" ON public.documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = documents.room_id AND created_by = auth.uid()
    )
  );

CREATE POLICY "documents_update_creator" ON public.documents
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = documents.room_id AND created_by = auth.uid()
    )
  );

-- Document snapshots policies - simplified to avoid recursion
CREATE POLICY "snapshots_select_creator" ON public.document_snapshots
  FOR SELECT USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.documents d
      JOIN public.rooms r ON d.room_id = r.id
      WHERE d.id = document_snapshots.document_id AND r.created_by = auth.uid()
    )
  );

CREATE POLICY "snapshots_insert_own" ON public.document_snapshots
  FOR INSERT WITH CHECK (auth.uid() = created_by);
