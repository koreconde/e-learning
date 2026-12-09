-- 1. Enforce manager-only lead reassignment server-side
CREATE OR REPLACE FUNCTION public.enforce_lead_assignment_manager()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_email text;
BEGIN
  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    IF auth.role() = 'service_role' THEN
      RETURN NEW;
    END IF;

    caller_email := lower(coalesce(auth.jwt() ->> 'email', ''));
    IF caller_email NOT IN ('francesca@escapecampus.it', 'raff@escapecampus.it') THEN
      RAISE EXCEPTION 'Only managers can reassign leads' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_lead_assignment_manager ON public.leads;
CREATE TRIGGER trg_enforce_lead_assignment_manager
BEFORE UPDATE ON public.leads
FOR EACH ROW
EXECUTE FUNCTION public.enforce_lead_assignment_manager();

-- 2. Add per-session audio/transcription quota counters on leads
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS tts_calls integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stt_calls integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.consume_test_audio_quota(
  _lead_token text,
  _kind text,
  _max_calls integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _lead_token IS NULL OR _max_calls IS NULL OR _max_calls <= 0 THEN
    RETURN false;
  END IF;

  IF _kind = 'tts' THEN
    UPDATE public.leads
    SET tts_calls = tts_calls + 1
    WHERE lead_token = _lead_token
      AND completed = false
      AND test_access_expires_at IS NOT NULL
      AND test_access_expires_at > now()
      AND tts_calls < _max_calls;
    RETURN FOUND;
  ELSIF _kind = 'stt' THEN
    UPDATE public.leads
    SET stt_calls = stt_calls + 1
    WHERE lead_token = _lead_token
      AND completed = false
      AND test_access_expires_at IS NOT NULL
      AND test_access_expires_at > now()
      AND stt_calls < _max_calls;
    RETURN FOUND;
  END IF;

  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_test_audio_quota(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_test_audio_quota(text, text, integer) TO service_role;
