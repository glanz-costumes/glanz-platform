import { createClient } from "npm:@supabase/supabase-js"
import "jsr:@supabase/functions-js/edge-runtime.d.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get the user from the authorization header
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser()

    if (userError || !user) {
      if (userError?.name === 'AuthSessionMissingError') {
         return new Response(JSON.stringify({ error: 'User must be authenticated to spin' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 401,
          })
      }
      throw new Error('Error authenticating user')
    }

    const { campaign_id } = await req.json()
    if (!campaign_id) {
       return new Response(JSON.stringify({ error: 'Missing campaign_id' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        })
    }

    // 1. Check Master Settings - Is Spin Wheel Enabled?
    const { data: settingsData, error: settingsError } = await supabaseAdmin
      .from('platform_settings')
      .select('setting_value')
      .eq('setting_key', 'spin_wheel_settings')
      .single()

    if (settingsError && settingsError.code !== 'PGRST116') {
      throw settingsError
    }

    const isEnabled = settingsData?.setting_value?.is_enabled
    if (!isEnabled) {
      return new Response(JSON.stringify({ error: 'Spin Wheel is currently disabled' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      })
    }

    // 2. Validate Campaign
    const { data: campaign, error: campaignError } = await supabaseAdmin
      .from('spin_wheel_campaigns')
      .select('*')
      .eq('id', campaign_id)
      .eq('is_active', true)
      .single()
      
    if (campaignError || !campaign) {
      return new Response(JSON.stringify({ error: 'Invalid or inactive campaign' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      })
    }
    
    // Check if campaign is currently running (if start_date / end_date set)
    const now = new Date()
    if (campaign.start_date && new Date(campaign.start_date) > now) {
      return new Response(JSON.stringify({ error: 'Campaign has not started yet' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }
    if (campaign.end_date && new Date(campaign.end_date) < now) {
       return new Response(JSON.stringify({ error: 'Campaign has ended' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    const todayUtc = now.toISOString().slice(0, 10)
    const maxSpinsPerDay = Math.max(1, Number(campaign.max_spins_per_user_per_day || 1))

    const { count: spinsTodayCount, error: spinsCountError } = await supabaseAdmin
      .from('user_spins_log')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('campaign_id', campaign_id)
      .eq('spin_day', todayUtc)

    if (spinsCountError) {
      return new Response(JSON.stringify({ error: 'Failed to validate daily spin limit' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      })
    }

    if ((spinsTodayCount || 0) >= maxSpinsPerDay) {
      return new Response(
        JSON.stringify({
          error:
            maxSpinsPerDay === 1
              ? 'You have already spun the wheel for this campaign today.'
              : `You have reached today's spin limit (${maxSpinsPerDay}) for this campaign.`,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 429,
        }
      )
    }

    // 3. Get Active Slices for the Campaign
    const { data: slices, error: slicesError } = await supabaseAdmin
      .from('spin_wheel_slices')
      .select(`
        id, 
        label, 
        color, 
        probability, 
        result_type,
        coupon_id,
        coupons (
          id,
          code,
          is_active,
          starts_at,
          expires_at,
          usage_count,
          total_max_uses
        )
      `)
      .eq('campaign_id', campaign_id)

    if (slicesError || !slices || slices.length === 0) {
      return new Response(JSON.stringify({ error: 'No slices configured for this campaign' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    // 4. Dynamic Probability Calculation & Exhaustion Fallback
    // If a slice has a coupon that is exhausted, its probability becomes 0
    let totalProbability = 0
    const activeSlices = slices.map(slice => {
      let activeProb = Number(slice.probability)
      
      // Check exhaustion
      if (slice.result_type === 'coupon' && slice.coupons) {
        const usageCount = slice.coupons.usage_count || 0
        const maxUses = slice.coupons.total_max_uses
        if (maxUses !== null && usageCount >= maxUses) {
            // Coupon is exhausted. Force probability to 0.
            activeProb = 0
        }
      }

      // Guard against invalid coupon linkage in live data.
      if (slice.result_type === 'coupon') {
        const coupon = slice.coupons
        const isMissingCoupon = !coupon
        const isInactiveCoupon = Boolean(coupon) && coupon.is_active === false
        const notStarted = Boolean(coupon?.starts_at) && new Date(coupon.starts_at) > now
        const expired = Boolean(coupon?.expires_at) && new Date(coupon.expires_at) < now

        if (isMissingCoupon || isInactiveCoupon || notStarted || expired) {
          activeProb = 0
          console.warn('[execute-spin] Invalid coupon slice detected; excluding from draw', {
            slice_id: slice.id,
            coupon_id: slice.coupon_id,
            isMissingCoupon,
            isInactiveCoupon,
            notStarted,
            expired,
          })
        }
      }
      
      totalProbability += activeProb
      return { ...slice, activeProb }
    })

    if (totalProbability <= 0) {
       // All prizes exhausted or improperly configured
       return new Response(JSON.stringify({ error: 'No available prizes at this time' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    // 5. Spin the Wheel!
    const randomValue = Math.random() * totalProbability
    let cumulative = 0
    let winningSlice = activeSlices[0]
    
    for (const slice of activeSlices) {
      cumulative += slice.activeProb
      if (randomValue <= cumulative) {
        winningSlice = slice
        break
      }
    }

    // Final safety: if winning slice is coupon but invalid at write-time, fallback to no-win.
    if (winningSlice.result_type === 'coupon') {
      const coupon = winningSlice.coupons
      const invalidWinner =
        !coupon ||
        coupon.is_active === false ||
        (coupon.starts_at && new Date(coupon.starts_at) > now) ||
        (coupon.expires_at && new Date(coupon.expires_at) < now)

      if (invalidWinner) {
        const noWinSlice = activeSlices.find((s) => s.result_type === 'no_win' && s.activeProb > 0)
        if (noWinSlice) {
          console.warn('[execute-spin] Winner coupon invalid at log-time; falling back to no-win', {
            original_slice_id: winningSlice.id,
            fallback_slice_id: noWinSlice.id,
            coupon_id: winningSlice.coupon_id,
          })
          winningSlice = noWinSlice
        } else {
          console.warn('[execute-spin] Winner coupon invalid and no no-win slice available; forcing safe no-win response', {
            original_slice_id: winningSlice.id,
            coupon_id: winningSlice.coupon_id,
          })
          winningSlice = {
            ...winningSlice,
            result_type: 'no_win',
            coupon_id: null,
            coupons: null,
            label: 'Better Luck Next Time',
          }
        }
      }
    }

    // 6. Log the Spin (Race Condition Defense via UNIQUE constraint)
    // The UNIQUE index on user_spins_log(user_id, campaign_id, DATE(created_at)) will throw an error if they already spun today (assuming campaign is 1/day)
    // To support multiple per day, the constraint would need to be different, but based on the SQL provided, it maps 1 per day.
    
    const wonCouponCode =
      winningSlice.result_type === 'coupon' && winningSlice.coupons
        ? winningSlice.coupons.code
        : null

    const { data: logEntry, error: logError } = await supabaseAdmin
      .from('user_spins_log')
      .insert({
        user_id: user.id,
        campaign_id: campaign_id,
        slice_id: winningSlice.id,
        won_coupon_code: wonCouponCode,
      })
      .select()
      .single()

    if (logError) {
      // 23505 is PostgreSQL unique_violation
      if (logError.code === '23505') {
         return new Response(JSON.stringify({ error: 'You have already spun the wheel for this campaign today.' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 429, // Too Many Requests
        })
      }
      throw logError
    }

    // 7. Success Response
    return new Response(JSON.stringify({ 
        message: 'Spin executed successfully',
        result: {
            slice_id: winningSlice.id,
            label: winningSlice.label,
            result_type: winningSlice.result_type,
          coupon_id: winningSlice.coupon_id,
          coupon_code: wonCouponCode,
        }
    }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
    })

  } catch (error) {
    console.error('Spin Execution Error:', error)
    return new Response(JSON.stringify({ error: 'An unexpected error occurred during the spin.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
