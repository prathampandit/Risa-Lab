const SEED_EVENT = {
  id:"techfest_iitb", name:"Techfest, IIT Bombay", city:"Mumbai, India", venue:"IIT Bombay",
  window:"Sep 2026 – Jan 2027", days:2, capacity:4500, status:"Proposed plan",
  currency:"INR", audience:"Students, technologists and families", image:"assets/technology.jpg", is_simulated:true
};

const SEED_CAMPAIGNS = [
  {id:"camp_tf_referral",name:"Referral-led group attendance",channel:"referrals",objective:"Grow confirmed group attendance through buyer referrals.",audience:"Existing buyers and registered groups",geography:"Mumbai and campus network",owner:"Dev Kulkarni",status:"Planned",start_date:"2026-09-01",end_date:"2027-01-31",budget:10315,spend:0,reach:0,engagement:0,actual_identified:0,target_registrations:480,target_confirmed:425,target_attendees:365,actual_registrations:0,actual_confirmed:0,actual_attendees:0,image:"assets/crowd.jpg",notes:"Proposed stretch contribution; CAC ₹28 per attendee.",is_simulated:true},
  {id:"camp_tf_conversion",name:"Registration-to-attendance conversion",channel:"cross_channel_ops",objective:"Improve show-up across initiatives; enabling effect is not additive.",audience:"Confirmed registrants",geography:"All Techfest audiences",owner:"Sana Qureshi",status:"Planned",start_date:"2026-09-01",end_date:"2027-01-31",budget:20000,spend:0,reach:0,engagement:0,actual_identified:0,target_registrations:0,target_confirmed:0,target_attendees:327,actual_registrations:0,actual_confirmed:0,actual_attendees:0,image:"assets/activation.jpg",notes:"Enabling estimate only; embedded in other strategies and not additive.",is_simulated:true,additive:false},
  {id:"camp_tf_ambassadors",name:"Inter-college ambassador network",channel:"ambassadors",objective:"Recruit and retain a 40-person campus ambassador network.",audience:"University students across Mumbai",geography:"Mumbai colleges",owner:"Priya Nair",status:"Planned",start_date:"2026-09-01",end_date:"2027-01-31",budget:16030,spend:0,reach:0,engagement:0,actual_identified:0,target_registrations:470,target_confirmed:437,target_attendees:355,actual_registrations:0,actual_confirmed:0,actual_attendees:0,image:"assets/creator.jpg",notes:"Proposed stretch contribution; CAC ₹45 per attendee.",is_simulated:true},
  {id:"camp_tf_partnerships",name:"College partnerships & communities",channel:"college_partners_and_community",objective:"Secure college-club MOUs and community partnerships.",audience:"College clubs and organised communities",geography:"Mumbai and nearby cities",owner:"Priya Nair",status:"Planned",start_date:"2026-09-01",end_date:"2027-01-31",budget:16551,spend:0,reach:0,engagement:0,actual_identified:0,target_registrations:535,target_confirmed:497,target_attendees:447,actual_registrations:0,actual_confirmed:0,actual_attendees:0,image:"assets/music.jpg",notes:"Proposed stretch contribution; CAC ₹37 per attendee.",is_simulated:true},
  {id:"camp_tf_paid_creator",name:"Performance marketing & creator optimisation",channel:"paid_social_and_creator",objective:"Improve weak paid and creator economics before scaling.",audience:"High-intent student and technology audiences",geography:"Mumbai and regional colleges",owner:"Arjun Mehta",status:"Planned",start_date:"2026-09-01",end_date:"2027-01-31",budget:57305,spend:0,reach:0,engagement:0,actual_identified:0,target_registrations:1035,target_confirmed:616,target_attendees:367,actual_registrations:0,actual_confirmed:0,actual_attendees:0,image:"assets/social.jpg",notes:"Optimise only; proposed stretch contribution; CAC ₹156 per attendee.",is_simulated:true}
];

const SEED_TASKS = [
  {id:"task_tf_referral",title:"Launch referral incentive and check k-factor after week 2",description:"Scale only if k-factor reaches 0.18; redesign incentive if it stays below 0.08 by week 4.",campaign_id:"camp_tf_referral",start_date:"2026-11-30",deadline:"2026-12-14",owner:"Dev Kulkarni",priority:"High",status:"Not Started",dependencies:"Referral tracking",comments:[],is_simulated:true},
  {id:"task_tf_conversion",title:"Run confirmed-attendee reminder pilot",description:"Target at least 85% show-up; if below 70% after two reminder cycles, test a deposit-lock pilot.",campaign_id:"camp_tf_conversion",start_date:"2026-11-30",deadline:"2026-12-18",owner:"Sana Qureshi",priority:"High",status:"Not Started",dependencies:"Consent and reminder templates",comments:[],is_simulated:true},
  {id:"task_tf_ambassadors",title:"Recruit and onboard 40 campus ambassadors",description:"Reach at least 90% of plan by week 6; if below 60%, move partnership effort into recruitment.",campaign_id:"camp_tf_ambassadors",start_date:"2026-11-30",deadline:"2026-12-22",owner:"Priya Nair",priority:"High",status:"Not Started",dependencies:"Campus lead list",comments:[],is_simulated:true},
  {id:"task_tf_partnerships",title:"Sign 20 of 25 priority college MOUs",description:"Target 20 signed MOUs by week 8; focus on the highest-density colleges if fewer than 12 are signed.",campaign_id:"camp_tf_partnerships",start_date:"2026-11-30",deadline:"2026-12-29",owner:"Priya Nair",priority:"Medium",status:"Not Started",dependencies:"College club outreach",comments:[],is_simulated:true},
  {id:"task_tf_paid",title:"Retest paid and creator CAC before scaling",description:"Scale at or below ₹150 per attendee; pause budget increases above ₹220 for two consecutive weeks.",campaign_id:"camp_tf_paid_creator",start_date:"2026-11-30",deadline:"2027-01-05",owner:"Arjun Mehta",priority:"High",status:"Not Started",dependencies:"Creative test plan",comments:[],is_simulated:true}
];

const SEED_TARGETS = {
  id:"targets_v2",effective_at:"2026-09-01",historical_reference_actual_attendees:2050,
  base_case_target:2766,stretch_case_target:3766,base_case_budget:313587,stretch_case_budget:378023,
  fully_loaded_stretch_budget:398023,committed_target:"base",capacity:4500,
  base_case_reach:4368,stretch_case_reach:5691,base_case_registrations:3522,stretch_case_registrations:4605,
  base_case_funnel:[
    {name:"Reach",value:4368,conversion:null},
    {name:"Engaged",value:3914,conversion:0.896},
    {name:"Registered",value:3522,conversion:0.90},
    {name:"Confirmed",value:3272,conversion:0.929},
    {name:"Attended",value:2766,conversion:0.845}
  ],
  base_case_cac:113,stretch_case_cac:100,window:"Sep 2026 – Jan 2027",
  reference_insights:[
    {title:"No-shows were the largest funnel leak",text:"23% of confirmed CampusFest reference registrants did not attend. This is historical reference data from a different festival."},
    {title:"Paid Social and Creator had weak economics",text:"Together they used 55% of reference spend for 25% of attendance; optimise before scaling."},
    {title:"Day 2 attendance fell 29%",text:"The historical reference indicates a retention problem to address, not just an acquisition gap."}
  ],
  notes:"Techfest IIT Bombay proposed targets. Historical performance figures are from CampusFest 2025, a different festival; targets are not yet approved.",
  is_simulated:true
};

const SEED_STRATEGIES = [
  {id:"st_referral",rank:1,name:"Referral-led group attendance",incremental_attendees:365,budget:10315,cac:28,ice:8.0,confidence:"High",audience:"Existing buyers and registered groups",timeline:"Day 0–30",risk:"Needs a confirmed-attendee base to seed referrals",owner:"Dev Kulkarni",kpi:"Referrals per registrant (k-factor)",scale:"k ≥ 0.18 after week 2",stop:"k < 0.08 by week 4",action:"Redesign incentive; test group-size tiers",image:"assets/crowd.jpg"},
  {id:"st_conversion",rank:2,name:"Conversion campaign (enabling, not additive)",incremental_attendees:327,display_attendees:"~327*",budget:20000,cac:61,ice:7.7,confidence:"Medium-High",audience:"Confirmed registrants across channels",timeline:"Day 31–60",risk:"Effect is embedded in other channels' show-up rates; not independently measurable",owner:"Sana Qureshi",kpi:"Show-up rate of confirmed cohort",scale:"≥ 85%",stop:"< 70% after 2 reminder cycles",action:"Add deposit-lock pilot; escalate reminder cadence",image:"assets/activation.jpg",additive:false},
  {id:"st_ambassadors",rank:3,name:"Ambassador network expansion",incremental_attendees:355,budget:16030,cac:45,ice:7.7,confidence:"High",audience:"Campus ambassadors and student networks",timeline:"Day 0–60",risk:"Ambassador recruitment and retention",owner:"Priya Nair",kpi:"Ambassadors recruited vs. plan",scale:"≥ 90% of 40 by week 6",stop:"< 60% by week 6",action:"Reallocate partnership budget to recruiting",image:"assets/creator.jpg"},
  {id:"st_partnerships",rank:4,name:"College partnerships & communities",incremental_attendees:447,budget:16551,cac:37,ice:7.3,confidence:"Medium-High",audience:"College clubs and organised communities",timeline:"Day 0–60",risk:"MOU negotiation lead time with college clubs",owner:"Priya Nair",kpi:"MOUs signed vs. plan",scale:"≥ 20 of 25 by week 8",stop:"< 12 by week 8",action:"Focus owners on highest-density colleges",image:"assets/music.jpg"},
  {id:"st_paid_creator",rank:5,name:"Performance marketing & creator (optimise only)",incremental_attendees:367,budget:57305,cac:156,ice:6.7,confidence:"Medium",audience:"High-intent student and technology audiences",timeline:"Day 31–60",risk:"Highest CAC; do not blind-scale without testing",owner:"Arjun Mehta",kpi:"Forecast CAC per attendee",scale:"≤ ₹150",stop:"> ₹220 for 2 consecutive weeks",action:"Pause spend increase; re-test creative and targeting",image:"assets/social.jpg"}
];

const SEED_ROADMAP = [
  {period:"Days 0–30",title:"Build the growth engine",items:["Recruit ambassador leads and onboard the referral pilot.","Sign initial college-club MOUs; instrument registration and source tracking.","Launch confirmed-attendee reminders with consent and measurement."]},
  {period:"Days 31–60",title:"Prove conversion and economics",items:["Run the referral and reminder pilots; review k-factor and show-up weekly.","Retest paid/creator creative; scale only at or below ₹150 CAC.","Shift effort toward the strongest college and community partners."]},
  {period:"Days 61–90",title:"Scale what clears thresholds",items:["Expand only initiatives that pass their scale gates.","Pause or redesign initiatives that breach stop thresholds.","Reconcile the attendee forecast, capacity and fully-loaded budget before final lock."]}
];
