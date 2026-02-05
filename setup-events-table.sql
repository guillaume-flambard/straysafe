-- Setup events table and policies for StraySafe Timeline functionality
-- Run this in Supabase SQL editor

-- Create events table if it doesn't exist
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dog_id UUID NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  event_type TEXT NOT NULL CHECK (event_type IN ('vet', 'adoption', 'transfer', 'note', 'incident')),
  title TEXT NOT NULL,
  description TEXT,
  privacy_level TEXT NOT NULL CHECK (privacy_level IN ('public', 'private', 'sensitive')) DEFAULT 'public',
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create updated_at trigger for events
CREATE OR REPLACE FUNCTION update_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS events_updated_at_trigger ON events;
CREATE TRIGGER events_updated_at_trigger
  BEFORE UPDATE ON events
  FOR EACH ROW
  EXECUTE FUNCTION update_events_updated_at();

-- Enable RLS on events table
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can view public events in their location" ON events;
DROP POLICY IF EXISTS "Users can view their own events" ON events;
DROP POLICY IF EXISTS "Volunteers can view private events for their dogs" ON events;
DROP POLICY IF EXISTS "Volunteers can view events for assigned dogs" ON events;
DROP POLICY IF EXISTS "Vets can view events for medical cases" ON events;
DROP POLICY IF EXISTS "Admins can view all events in their location" ON events;
DROP POLICY IF EXISTS "Users can create events" ON events;
DROP POLICY IF EXISTS "Volunteers can create events for assigned dogs" ON events;
DROP POLICY IF EXISTS "Vets can create events for medical cases" ON events;
DROP POLICY IF EXISTS "Admins can create events" ON events;
DROP POLICY IF EXISTS "Users can update their own events" ON events;
DROP POLICY IF EXISTS "Admins can manage all events" ON events;

-- Create RLS policies for events

-- 1. Users can view public events for dogs in their location
CREATE POLICY "Users can view public events in their location" ON events 
FOR SELECT USING (
  privacy_level = 'public' 
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND dogs.location_id = (
      SELECT location_id FROM users WHERE id = auth.uid()
    )
  )
);

-- 2. Users can view their own events
CREATE POLICY "Users can view their own events" ON events 
FOR SELECT USING (user_id = auth.uid());

-- 3. Volunteers can view events ONLY for dogs they're assigned to
CREATE POLICY "Volunteers can view events for assigned dogs" ON events 
FOR SELECT USING (
  privacy_level IN ('public', 'private')
  AND EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'volunteer'
  )
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND (dogs.rescuer_id = auth.uid() OR dogs.foster_id = auth.uid())
  )
);

-- 3b. Vets can view events for assigned dogs OR injured dogs
CREATE POLICY "Vets can view events for medical cases" ON events 
FOR SELECT USING (
  privacy_level IN ('public', 'private')
  AND EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'vet'
  )
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND (dogs.vet_id = auth.uid() OR dogs.status = 'injured')
  )
);

-- 4. Admins can view all events in their location including sensitive
CREATE POLICY "Admins can view all events in their location" ON events 
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND dogs.location_id = (
      SELECT location_id FROM users WHERE id = auth.uid()
    )
  )
);

-- 5a. Volunteers can create events ONLY for their assigned dogs
CREATE POLICY "Volunteers can create events for assigned dogs" ON events 
FOR INSERT WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'volunteer'
  )
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND (dogs.rescuer_id = auth.uid() OR dogs.foster_id = auth.uid())
  )
);

-- 5b. Vets can create events for assigned dogs OR injured dogs
CREATE POLICY "Vets can create events for medical cases" ON events 
FOR INSERT WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'vet'
  )
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND (dogs.vet_id = auth.uid() OR dogs.status = 'injured')
  )
);

-- 5c. Admins can create events for any dog in their location
CREATE POLICY "Admins can create events" ON events 
FOR INSERT WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND dogs.location_id = (
      SELECT location_id FROM users WHERE id = auth.uid()
    )
  )
);

-- 6. Users can update their own events
CREATE POLICY "Users can update their own events" ON events 
FOR UPDATE USING (user_id = auth.uid());

-- 7. Admins can manage all events in their location
CREATE POLICY "Admins can manage all events" ON events 
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
  AND EXISTS (
    SELECT 1 FROM dogs 
    WHERE dogs.id = events.dog_id 
    AND dogs.location_id = (
      SELECT location_id FROM users WHERE id = auth.uid()
    )
  )
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS events_dog_id_idx ON events(dog_id);
CREATE INDEX IF NOT EXISTS events_user_id_idx ON events(user_id);
CREATE INDEX IF NOT EXISTS events_created_at_idx ON events(created_at DESC);
CREATE INDEX IF NOT EXISTS events_privacy_level_idx ON events(privacy_level);