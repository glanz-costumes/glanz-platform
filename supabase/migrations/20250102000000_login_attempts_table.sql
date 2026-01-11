-- Login Attempts Table for Rate Limiting
-- Tracks login attempts for server-side rate limiting and account lockout

CREATE TABLE IF NOT EXISTS public.login_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT NOT NULL,
    ip_address INET,
    attempt_count INTEGER DEFAULT 1,
    lockout_until TIMESTAMPTZ,
    last_attempt_at TIMESTAMPTZ DEFAULT NOW(),
    success BOOLEAN DEFAULT false,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON public.login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON public.login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_attempts_lockout ON public.login_attempts(lockout_until) WHERE lockout_until IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_login_attempts_last_attempt ON public.login_attempts(last_attempt_at);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email_ip ON public.login_attempts(email, ip_address);

-- Function to clean up old attempts (older than 24 hours)
CREATE OR REPLACE FUNCTION cleanup_old_login_attempts()
RETURNS void AS $$
BEGIN
    DELETE FROM public.login_attempts
    WHERE last_attempt_at < NOW() - INTERVAL '24 hours'
    AND success = true;
    
    -- Keep failed attempts for 7 days for security analysis
    DELETE FROM public.login_attempts
    WHERE last_attempt_at < NOW() - INTERVAL '7 days'
    AND success = false;
END;
$$ LANGUAGE plpgsql;

-- Add comment
COMMENT ON TABLE public.login_attempts IS 'Tracks login attempts for rate limiting and security monitoring';
COMMENT ON COLUMN public.login_attempts.lockout_until IS 'Timestamp when lockout expires. NULL if not locked.';
COMMENT ON COLUMN public.login_attempts.attempt_count IS 'Number of attempts for this email/IP combination';
