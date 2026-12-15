CREATE TABLE public.video_free_trials (
 client_hash text PRIMARY KEY,
 job_id uuid NOT NULL DEFAULT gen_random_uuid(),
 state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','completed','failed')),
 request_id text,
 video_url text,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.video_free_trials TO service_role;
ALTER TABLE public.video_free_trials ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.reserve_video_trial(p_client_hash text) RETURNS SETOF public.video_free_trials
LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
 INSERT INTO public.video_free_trials(client_hash) VALUES(p_client_hash)
 ON CONFLICT(client_hash) DO UPDATE SET job_id=gen_random_uuid(), state='pending', request_id=NULL, video_url=NULL, created_at=now()
 WHERE video_free_trials.state='failed'
 RETURNING *;
$$;
REVOKE ALL ON FUNCTION public.reserve_video_trial(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_video_trial(text) TO service_role;