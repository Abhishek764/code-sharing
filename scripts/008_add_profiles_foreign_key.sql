-- Add foreign key relationship between room_participants.user_id and profiles.id
-- This will allow Supabase to recognize the relationship for nested queries

-- First, ensure all existing user_ids in room_participants have corresponding profiles
-- Create profiles for any users that don't have them yet
INSERT INTO public.profiles (id, display_name, created_at, updated_at)
SELECT DISTINCT 
  rp.user_id,
  COALESCE(au.email, 'User ' || SUBSTRING(rp.user_id::text, 1, 8)) as display_name,
  NOW() as created_at,
  NOW() as updated_at
FROM public.room_participants rp
LEFT JOIN auth.users au ON au.id = rp.user_id
LEFT JOIN public.profiles p ON p.id = rp.user_id
WHERE p.id IS NULL;

-- Add the foreign key constraint
ALTER TABLE public.room_participants 
ADD CONSTRAINT fk_room_participants_user_id 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Also add foreign key for room_id if it doesn't exist
ALTER TABLE public.room_participants 
ADD CONSTRAINT fk_room_participants_room_id 
FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;

-- Add foreign key for documents.room_id if it doesn't exist
ALTER TABLE public.documents 
ADD CONSTRAINT fk_documents_room_id 
FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;

-- Add foreign key for document_snapshots
ALTER TABLE public.document_snapshots 
ADD CONSTRAINT fk_document_snapshots_document_id 
FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE;

ALTER TABLE public.document_snapshots 
ADD CONSTRAINT fk_document_snapshots_created_by 
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Add foreign key for rooms.created_by
ALTER TABLE public.rooms 
ADD CONSTRAINT fk_rooms_created_by 
FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE CASCADE;
