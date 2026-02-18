-- Create a storage bucket for event images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('event-images', 'event-images', true)
ON CONFLICT (id) DO NOTHING;

-- Policy to allow public access to view images
CREATE POLICY "Public Access" 
ON storage.objects FOR SELECT 
USING ( bucket_id = 'event-images' );

-- Policy to allow authenticated users to upload images
CREATE POLICY "Authenticated Users can Upload" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'event-images' 
  AND auth.role() = 'authenticated'
);

-- Policy to allow users to update their own images
CREATE POLICY "Users can Update Own Images" 
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'event-images' 
  AND auth.uid() = owner
);

-- Policy to allow users to delete their own images
CREATE POLICY "Users can Delete Own Images" 
ON storage.objects FOR DELETE
USING (
  bucket_id = 'event-images' 
  AND auth.uid() = owner
);
