-- Create event_participations table
CREATE TABLE IF NOT EXISTS public.event_participations (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    status VARCHAR(20) CHECK (status IN ('attending', 'interested')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (user_id, event_id)
);

-- Create event_votes table
CREATE TABLE IF NOT EXISTS public.event_votes (
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    vote_type VARCHAR(20) CHECK (vote_type IN ('like', 'dislike')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (user_id, event_id)
);

-- Create event_comments table
CREATE TABLE IF NOT EXISTS public.event_comments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.event_participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_comments ENABLE ROW LEVEL SECURITY;

-- Policies for event_participations
CREATE POLICY "Public participations are viewable by everyone" 
ON public.event_participations FOR SELECT USING (true);

CREATE POLICY "Users can insert their own participation" 
ON public.event_participations FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own participation" 
ON public.event_participations FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own participation" 
ON public.event_participations FOR DELETE USING (auth.uid() = user_id);

-- Policies for event_votes
CREATE POLICY "Public votes are viewable by everyone" 
ON public.event_votes FOR SELECT USING (true);

CREATE POLICY "Users can insert their own vote" 
ON public.event_votes FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own vote" 
ON public.event_votes FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own vote" 
ON public.event_votes FOR DELETE USING (auth.uid() = user_id);

-- Policies for event_comments
CREATE POLICY "Public comments are viewable by everyone" 
ON public.event_comments FOR SELECT USING (true);

CREATE POLICY "Users can insert their own comment" 
ON public.event_comments FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comment" 
ON public.event_comments FOR DELETE USING (auth.uid() = user_id);
