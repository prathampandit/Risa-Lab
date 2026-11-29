/* ===========================================================================
   analyst.js — the growth-metrics engine AND the AI Growth Analyst.

   Design note (see README "AI chatbot architecture" for the full writeup):
   This artifact runs in a sandboxed frame where outbound fetch/XHR/WebSocket
   to any host is blocked by the platform's content-security policy. That
   means a client-side call to an external LLM API (OpenAI, Gemini, etc.)
   CANNOT work here, with or without an API key — it is not a missing
   credential, it is a platform constraint. So "a real LLM integration where
   possible" is implemented via the Claude Artifact platform's own built-in
   `sample` capability (`claude.use("sample")`), which lets this page ask
   Claude directly, with tool-calling, grounded in this app's live data.
   If that capability is not granted in a given viewing context, the chatbot
   falls back automatically to a deterministic analysis engine — the SAME
   functions the AI's tools call — so answers are always computed from real
   data, never hardcoded, with or without the LLM layer.
   =========================================================================== */

const Analyst = (() => {

  // Historical reference rates (CampusFest 2025 dataset, Challenge A) used as
  // planning benchmarks for channels with no direct analogue yet in Techfest's
  // own (simulated) data. These are ASSUMPTIONS carried over from a different
  // festival's history, never presented as Techfest's own actuals.
  const CHANNEL_BENCHMARKS = {
    paid_social:                  { reg_conv: 0.106, confirm_rate: 0.786, showup_rate: 0.82, cac_attendee: 300, label: "Paid social planning benchmark" },
    creators:                     { reg_conv: 0.088, confirm_rate: 0.745, showup_rate: 0.74, cac_attendee: 290, label: "Creator partnership planning benchmark" },
    referrals:                    { reg_conv: 0.854, confirm_rate: 0.914, showup_rate: 0.859, cac_attendee: 69,  label: "Student referrals (CampusFest 2025 reference)" },
    outdoor:                      { reg_conv: 0.057, confirm_rate: 0.778, showup_rate: 0.79, cac_attendee: 180, label: "Outdoor media planning benchmark" },
    community:                    { reg_conv: 0.101, confirm_rate: 0.845, showup_rate: 0.86, cac_attendee: 95,  label: "Community partnership planning benchmark" },
    on_ground:                    { reg_conv: 0.063, confirm_rate: 0.684, showup_rate: 0.72, cac_attendee: 220, label: "On-ground activation planning benchmark" },
    ambassadors:                  { reg_conv: 0.867, confirm_rate: 0.923, showup_rate: 0.812, cac_attendee: 108, label: "Campus Ambassadors (CampusFest 2025 reference)" },
    college_partners_and_community:{ reg_conv: 0.86,  confirm_rate: 0.93,  showup_rate: 0.90,  cac_attendee: 90,  label: "College Partnerships + Community Groups (CampusFest 2025 reference, blended)" },
    paid_social_and_creator:      { reg_conv: 0.71,  confirm_rate: 0.84,  showup_rate: 0.595, cac_attendee: 300, label: "Paid Social + Creator Partners (CampusFest 2025 reference, blended)" },
    organic:                      { reg_conv: 0.862, confirm_rate: 0.90,  showup_rate: 0.867, cac_attendee: 72,  label: "Organic Search (CampusFest 2025 reference)" },
    cross_channel_ops:            { reg_conv: null, confirm_rate: null, showup_rate: null, cac_attendee: null, label: "Cross-channel conversion initiative (no acquisition funnel of its own)" },
  };

  function daysBetween(a, b) { return (b - a) / (1000 * 60 * 60 * 24); }

  function pacingFraction(campaign, now) {
    const start = new Date(campaign.start_date);
    const end = new Date(campaign.end_date);
    const total = Math.max(daysBetween(start, end), 1);
    const elapsed = Math.max(daysBetween(start, now), 0);
    return Math.min(Math.max(elapsed / total, 0.12), 1);
  }

  // Derives all the computed metrics for one campaign. Every field here is
  // either `source: "actual"` (straight from the record) or
  // `source: "calculated"` / `"forecast"` / `"assumption"` — the chatbot and
  // dashboard both rely on this single function so the numbers never disagree.
  function deriveMetrics(campaign, now) {
    const bm = CHANNEL_BENCHMARKS[campaign.channel] || {};
    const pacing = pacingFraction(campaign, now);
    const hasFunnel = bm.showup_rate != null;

    const regConv = campaign.actual_identified > 0 ? campaign.actual_registrations / campaign.actual_identified : null;
    const confirmRate = campaign.actual_registrations > 0 ? campaign.actual_confirmed / campaign.actual_registrations : null;
    const cacPerRegistration = campaign.actual_registrations > 0 ? campaign.spend / campaign.actual_registrations : null;

    let forecastConfirmedFinal = null, forecastAttendees = null, cacPerAttendeeForecast = null;
    if (hasFunnel) {
      forecastConfirmedFinal = campaign.actual_confirmed > 0
        ? Math.min(campaign.actual_confirmed / pacing, campaign.target_confirmed * 1.3)
        : campaign.target_confirmed * pacing;
      forecastAttendees = Math.round(forecastConfirmedFinal * bm.showup_rate);
      cacPerAttendeeForecast = forecastAttendees > 0 ? campaign.budget / forecastAttendees : null;
    }

    const onTrackRatio = campaign.target_attendees > 0 && forecastAttendees != null
      ? forecastAttendees / campaign.target_attendees : null;

    const budgetUtilisation = campaign.budget > 0 ? campaign.spend / campaign.budget : 0;

    return {
      ...campaign,
      pacing_fraction: pacing,
      reg_conv: regConv,
      confirm_rate: confirmRate,
      cac_per_registration: cacPerRegistration,
      benchmark_showup_rate: bm.showup_rate ?? null,
      benchmark_label: bm.label || "",
      forecast_confirmed_final: forecastConfirmedFinal != null ? Math.round(forecastConfirmedFinal) : null,
      forecast_attendees: forecastAttendees,
      cac_per_attendee_forecast: cacPerAttendeeForecast,
      on_track_ratio: onTrackRatio,
      budget_utilisation: budgetUtilisation,
    };
  }

  function buildDashboard(campaigns, targets, now) {
    const withMetrics = campaigns.map(c => deriveMetrics(c, now));
    const totals = withMetrics.reduce((acc, c) => {
      acc.identified += c.actual_identified || 0;
      acc.registrations += c.actual_registrations || 0;
      acc.confirmed += c.actual_confirmed || 0;
      acc.attendees += c.actual_attendees || 0;
      acc.forecastAttendees += (c.forecast_attendees || 0);
      acc.spend += c.spend || 0;
      acc.budget += c.budget || 0;
      acc.targetAttendees += c.target_attendees || 0;
      return acc;
    }, { identified: 0, registrations: 0, confirmed: 0, attendees: 0, forecastAttendees: 0, spend: 0, budget: 0, targetAttendees: 0 });
    totals.forecastAttendees = Math.min(totals.forecastAttendees, totals.confirmed);

    return { campaigns: withMetrics, totals, targets };
  }

  // ---- Deterministic analysis functions (used both as the fallback engine
  // and as the `tools` the sample() LLM call can invoke) ------------------

  function bestCampaignByAttendees(data) {
    const ranked = [...data.campaigns].filter(c => c.forecast_attendees != null)
      .sort((a, b) => b.forecast_attendees - a.forecast_attendees);
    return ranked[0] || null;
  }
  function lowestCacCampaign(data) {
    const ranked = [...data.campaigns].filter(c => c.cac_per_attendee_forecast != null && c.forecast_attendees > 0)
      .sort((a, b) => a.cac_per_attendee_forecast - b.cac_per_attendee_forecast);
    return ranked[0] || null;
  }
  function highestCacCampaign(data) {
    const ranked = [...data.campaigns].filter(c => c.cac_per_attendee_forecast != null && c.forecast_attendees > 0)
      .sort((a, b) => b.cac_per_attendee_forecast - a.cac_per_attendee_forecast);
    return ranked[0] || null;
  }
  function onTrackCheck(data) {
    const base = data.targets.base_case_target, stretch = data.targets.stretch_case_target;
    const fc = data.totals.forecastAttendees;
    return {
      forecast: fc, base, stretch,
      vs_base_pct: base ? Math.round((fc / base) * 1000) / 10 : null,
      vs_stretch_pct: stretch ? Math.round((fc / stretch) * 1000) / 10 : null,
      status: fc >= stretch ? "ahead of stretch" : fc >= base ? "between base and stretch" : "behind base case",
    };
  }
  function bottleneckDiagnosis(data) {
    // Flag campaigns whose own reg_conv/confirm_rate undercut their channel benchmark,
    // or whose budget share far exceeds their forecast-attendee share.
    const totalSpend = data.totals.spend || 1;
    const totalForecast = data.totals.forecastAttendees || 1;
    const flags = [];
    data.campaigns.forEach(c => {
      const spendShare = c.spend / totalSpend;
      const attShare = (c.forecast_attendees || 0) / totalForecast;
      if (c.spend > 0 && spendShare > 0.15 && attShare < spendShare * 0.6) {
        flags.push({ campaign: c.name, reason: `spend share ${(spendShare*100).toFixed(0)}% vs. forecast-attendee share ${(attShare*100).toFixed(0)}%`, cac: c.cac_per_attendee_forecast });
      }
      if (c.reg_conv != null && c.benchmark_showup_rate != null && CHANNEL_BENCHMARKS[c.channel] && c.reg_conv < CHANNEL_BENCHMARKS[c.channel].reg_conv * 0.85) {
        flags.push({ campaign: c.name, reason: `registration conversion (${(c.reg_conv*100).toFixed(0)}%) is running well below its channel benchmark (${(CHANNEL_BENCHMARKS[c.channel].reg_conv*100).toFixed(0)}%)` });
      }
    });
    return flags;
  }
  function segmentPerformance(data) {
    return data.campaigns.map(c => ({
      name: c.name, channel: c.channel,
      reg_conv: c.reg_conv, confirm_rate: c.confirm_rate,
      forecast_attendees: c.forecast_attendees, cac_forecast: c.cac_per_attendee_forecast,
    })).sort((a,b) => (b.forecast_attendees||0) - (a.forecast_attendees||0));
  }
  function simulateBudgetChange(data, campaignId, pctChange) {
    const c = data.campaigns.find(x => x.id === campaignId || x.name.toLowerCase().includes((campaignId||"").toLowerCase()));
    if (!c) return null;
    const newBudget = Math.round(c.budget * (1 + pctChange / 100));
    // Assumption: reach scales with budget^0.8 for paid/creator-style channels, ^0.5 for owned/people-driven ones (same exponents as the Slide-1 model).
    const isPaid = c.channel === "paid_social_and_creator";
    const exponent = isPaid ? 0.92 : 0.55;
    const scaleFactor = c.budget > 0 ? Math.pow(newBudget / c.budget, exponent) : 1;
    const newForecastAttendees = c.forecast_attendees != null ? Math.round(c.forecast_attendees * scaleFactor) : null;
    return {
      campaign: c.name, old_budget: c.budget, new_budget: newBudget,
      old_forecast: c.forecast_attendees, new_forecast: newForecastAttendees,
      delta_attendees: newForecastAttendees != null && c.forecast_attendees != null ? newForecastAttendees - c.forecast_attendees : null,
      assumption: `reach scales with budget^${exponent} (${isPaid ? "paid/creator" : "owned/people-driven"} channel elasticity from the Slide-1 model)`,
    };
  }

  return {
    CHANNEL_BENCHMARKS, deriveMetrics, buildDashboard,
    bestCampaignByAttendees, lowestCacCampaign, highestCacCampaign,
    onTrackCheck, bottleneckDiagnosis, segmentPerformance, simulateBudgetChange,
  };
})();
