-- Fix infinite recursion in room_participants policies
-- Drop the problematic policy and recreate it without recursion

DROP POLICY IF EXISTS "participants_select_room_members" ON public.room_participants;

-- Simplified policy without recursive reference to avoid infinite recursion
CREATE POLICY "participants_select_room_members" ON public.room_participants
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.rooms 
      WHERE id = room_participants.room_id AND created_by = auth.uid()
    )
  );

-- Also update the rooms policy to avoid potential recursion issues
DROP POLICY IF EXISTS "rooms_select_public_or_participant" ON public.rooms;

-- Restructured rooms policy to check participants more efficiently
CREATE POLICY "rooms_select_public_or_participant" ON public.rooms
  FOR SELECT USING (
    is_public = true OR 
    created_by = auth.uid() OR
    id IN (
      SELECT room_id FROM public.room_participants 
      WHERE user_id = auth.uid()
    )
  );
