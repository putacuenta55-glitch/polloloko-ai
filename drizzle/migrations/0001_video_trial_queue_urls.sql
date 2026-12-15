ALTER TABLE public.video_free_trials ADD COLUMN status_url text, ADD COLUMN response_url text;
CREATE OR REPLACE FUNCTION public.reserve_video_trial(p_client_hash text) RETURNS SETOF public.video_free_trials
LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
 INSERT INTO public.video_free_trials(client_hash) VALUES(p_client_hash)
 ON CONFLICT(client_hash) DO UPDATE SET job_id=gen_random_uuid(), state='pending', request_id=NULL, video_url=NULL, status_url=NULL, response_url=NULL, created_at=now()
 WHERE video_free_trials.state='failed'
 RETURNING *;
$$;