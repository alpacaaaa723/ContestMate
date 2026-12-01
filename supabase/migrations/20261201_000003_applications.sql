-- ContestMate: 공모전 신청/접수 완료 관리 테이블 추가
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    contest_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'applied',
    memo TEXT DEFAULT '',
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, contest_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications(user_id);

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own applications"
    ON public.applications FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own applications"
    ON public.applications FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own applications"
    ON public.applications FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own applications"
    ON public.applications FOR DELETE
    USING (auth.uid() = user_id);
