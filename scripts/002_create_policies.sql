-- Row Level Security Policies for LiveCodeShare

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
