import bcrypt from 'bcryptjs';
import { db, initSchema, runInTransaction } from './database.js';
import { formatStamp, makeId, nowIso, round2 } from '../utils/helpers.js';

export function seedDatabase({ force = false } = {}) {
  initSchema();

  const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (existing.count > 0 && !force) {
    seedSampleAds();
    return false;
  }

  runInTransaction(() => {
    if (force) {
      const tables = [
        'admin_system_series',
        'system_workers',
        'audit_logs',
        'platform_settings',
        'simulation_config',
        'wallet_config',
        'exercise_submissions',
        'practical_exercises',
        'lesson_progress',
        'lessons',
        'learning_modules',
        'notifications',
        'change_history',
        'simulation_runs',
        'time_series_metrics',
        'conversion_actions',
        'keyword_planner_ideas',
        'device_metrics',
        'location_metrics',
        'demographics_metrics',
        'audiences',
        'search_terms',
        'negative_keywords',
        'keywords',
        'assets',
        'ads',
        'experiments',
        'ad_groups',
        'campaigns',
        'campaign_groups',
        'transactions',
        'wallets',
        'password_resets',
        'users',
      ];
      for (const table of tables) {
        db.exec(`DELETE FROM ${table};`);
      }
    }

    const ts = nowIso();
    const stamp = formatStamp();

    // Global config singletons
    db.prepare(`
      INSERT OR REPLACE INTO wallet_config
        (id, defaultStartingBalance, maxDailyCampaignCap, maxSelfServiceTopUp, currencySymbol, updatedAt)
      VALUES (1, 10000, 2500, 5000, 'INR', ?)
    `).run(ts);

    db.prepare(`
      INSERT OR REPLACE INTO simulation_config
        (id, tickIntervalMinutes, marketVolatility, baseConversionRate, qualityScoreWeight, updatedAt)
      VALUES (1, 15, 1.15, 4.2, 0.65, ?)
    `).run(ts);

    db.prepare(`
      INSERT OR REPLACE INTO platform_settings
        (id, platformName, activeTerm, allowSelfRegistration, maintenanceBanner, updatedAt)
      VALUES (1, 'DM Sim Labs', 'Fall 2026', 1, 0, ?)
    `).run(ts);

    // Users (Admin, Teacher, 3 Students)
    const adminHash = bcrypt.hashSync('admin123', 10);
    const teacherHash = bcrypt.hashSync('teacher123', 10);
    const studentHash = bcrypt.hashSync('student123', 10);

    const insertUser = db.prepare(`
      INSERT INTO users
        (id, name, email, passwordHash, role, cohort, department, avatarInitials, accountId, timezone, currency, status, joined, lastActive, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', 'Active', ?, ?, ?, ?)
    `);

    const users = [
      ['adm-1001', 'Alex Rivera', 'admin@dmsimlabs.edu', adminHash, 'admin', '', 'Platform Operations', 'AR', 'SIM-ADM-1001', 'UTC', '2026-08-10', stamp],
      ['tea-2001', 'Dr. Maya Lin', 'teacher@dmsimlabs.edu', teacherHash, 'teacher', '', 'Digital Marketing', 'ML', 'SIM-TEA-2001', 'America/New_York', '2026-08-15', stamp],
      ['stu-3001', 'Jordan Taylor', 'student@dmsimlabs.edu', studentHash, 'student', 'Cohort A', 'Digital Marketing', 'JT', 'SIM-STU-3001', 'America/New_York', '2026-09-01', stamp],
      ['stu-3002', 'Priya Nair', 'priya@dmsimlabs.edu', studentHash, 'student', 'Cohort A', 'Digital Marketing', 'PN', 'SIM-STU-3002', 'America/New_York', '2026-09-02', '2026-12-22 11:20'],
      ['stu-3003', 'Marcus Chen', 'marcus@dmsimlabs.edu', studentHash, 'student', 'Cohort B', 'Performance Growth', 'MC', 'SIM-STU-3003', 'America/Los_Angeles', '2026-09-04', '2026-12-21 16:45'],
    ];
    for (const u of users) insertUser.run(...u, ts, ts);

    // Wallets & Transactions
    const insertWallet = db.prepare(`
      INSERT INTO wallets
        (userId, currencyLabel, totalFundsAdded, totalExpenditure, reservedForActiveCampaigns, dailyBurnCap, updatedAt)
      VALUES (?, 'Virtual Indian Rupees (INR)', ?, ?, ?, ?, ?)
    `);
    insertWallet.run('stu-3001', 12000, 3482.5, 420, 600, ts);
    insertWallet.run('stu-3002', 10000, 2910.4, 310, 500, ts);
    insertWallet.run('stu-3003', 10000, 1845.2, 180, 500, ts);

    const insertTx = db.prepare(`
      INSERT INTO transactions
        (id, userId, date, type, description, amount, balanceAfter, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Completed', ?)
    `);
    const txs = [
      ['tx-1001', 'stu-3001', '2026-09-01 09:00', 'Starting Grant', 'Fall 2026 Cohort A Initial Allocation', 10000, 10000],
      ['tx-1002', 'stu-3001', '2026-10-12 14:20', 'Virtual Grant', 'Performance Bonus — Search Lab Mastery', 2000, 12000],
      ['tx-1003', 'stu-3001', '2026-12-18 10:00', 'Simulation Spend', 'Auction Settlement — Q4 Cloud Suite Search', -1840.5, 10159.5],
      ['tx-1004', 'stu-3001', '2026-12-21 15:30', 'Simulation Spend', 'Auction Settlement — Multi-Channel Retargeting', -1642.0, 8517.5],
      ['tx-2001', 'stu-3002', '2026-09-02 09:00', 'Starting Grant', 'Fall 2026 Cohort A Initial Allocation', 10000, 10000],
      ['tx-2002', 'stu-3002', '2026-12-20 13:15', 'Simulation Spend', 'Auction Settlement — Holiday Shopping Feed', -2910.4, 7089.6],
      ['tx-3001', 'stu-3003', '2026-09-04 09:00', 'Starting Grant', 'Fall 2026 Cohort B Initial Allocation', 10000, 10000],
      ['tx-3002', 'stu-3003', '2026-12-19 11:00', 'Simulation Spend', 'Auction Settlement — Video Brand Lift', -1845.2, 8154.8],
    ];
    for (const t of txs) insertTx.run(...t, ts);

    // Campaign Groups for primary student
    const insertGroup = db.prepare(`
      INSERT INTO campaign_groups
        (id, userId, name, campaignsCount, monthlyTargetSpend, actualSpend, targetConversions, actualConversions, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertGroup.run('grp-1', 'stu-3001', 'Core Lead Gen', 2, 4000, 2240.5, 140, 118, 'On Track', ts);
    insertGroup.run('grp-2', 'stu-3001', 'Retargeting Funnel', 1, 1800, 1242.0, 70, 54, 'Near Cap', ts);
    insertGroup.run('grp-3', 'stu-3001', 'Brand & Awareness', 1, 1500, 0, 25, 0, 'Paused', ts);

    // Campaigns across all 3 students
    const insertCampaign = db.prepare(`
      INSERT INTO campaigns
        (id, userId, name, campaignGroup, objective, type, targetAudience, locationsJson, keywordsJson,
         dailyBudget, totalBudget, biddingStrategy, status, startDate, endDate,
         spent, impressions, clicks, ctr, conversions, cpa, roas, optimizationScore, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const campaigns = [
      [
        'cmp-101', 'stu-3001', 'Q4 Cloud Suite — Search Capture', 'Core Lead Gen', 'Leads', 'Search',
        'B2B SaaS Decision Makers', JSON.stringify(['India > Karnataka > Bengaluru Urban', 'India > Maharashtra > Mumbai City']),
        JSON.stringify(['cloud workflow software', 'b2b automation tool', 'saas analytics platform']),
        220, 4500, 'Target CPA (₹24.00)', 'Active', '2026-11-01', '2027-01-31',
        1840.5, 42800, 2140, 5.0, 88, 20.91, 4.35, 86,
      ],
      [
        'cmp-102', 'stu-3001', 'Pricing Page Retargeting — Display', 'Retargeting Funnel', 'Sales', 'Display',
        'Pricing Page Visitors (30d)', JSON.stringify(['India > Karnataka > Bengaluru Urban', 'India > Maharashtra > Pune']),
        JSON.stringify(['marketing automation', 'retargeting suite']),
        110, 2200, 'Maximize Conversions', 'Active', '2026-11-10', '2027-01-15',
        1242.0, 68400, 1160, 1.7, 54, 23.0, 3.82, 79,
      ],
      [
        'cmp-103', 'stu-3001', 'Product Walkthrough — Video Reach', 'Core Lead Gen', 'Brand Awareness', 'Video',
        'Tech Early Adopters', JSON.stringify(['India > Delhi > New Delhi']),
        JSON.stringify(['digital ads simulator', 'ppc training video']),
        90, 1800, 'Target CPM (₹8.50)', 'Active', '2026-11-20', '2027-01-20',
        400.0, 29500, 620, 2.1, 30, 13.33, 3.4, 82,
      ],
      [
        'cmp-104', 'stu-3001', 'Holiday Catalog — Shopping Draft', 'Brand & Awareness', 'Sales', 'Shopping',
        'High-Intent Online Shoppers', JSON.stringify(['India > Tamil Nadu > Chennai']),
        JSON.stringify(['marketing playbook', 'analytics kit']),
        75, 1500, 'Target ROAS (400%)', 'Draft', '2026-12-26', '2027-02-01',
        0, 0, 0, 0, 0, 0, 0, null,
      ],
      [
        'cmp-201', 'stu-3002', 'Holiday Shopping Feed — India', 'E-Commerce Catalog', 'Sales', 'Shopping',
        'High-Intent Online Shoppers', JSON.stringify(['India > Maharashtra > Mumbai City']),
        JSON.stringify(['winter running shoes', 'eco apparel sale']),
        190, 4000, 'Target ROAS (400%)', 'Active', '2026-11-05', '2027-01-31',
        2110.4, 54200, 2380, 4.39, 102, 20.69, 4.92, 91,
      ],
      [
        'cmp-202', 'stu-3002', 'Brand Defense — Search Exact', 'Brand & Awareness', 'Website Traffic', 'Search',
        'Lookalike Converters (Top 5%)', JSON.stringify(['India > Delhi > New Delhi']),
        JSON.stringify(['dmsim storefront', 'eco apparel reviews']),
        120, 2400, 'Maximize Clicks', 'Active', '2026-11-12', '2027-01-31',
        800.0, 19800, 1460, 7.37, 41, 19.51, 3.95, 88,
      ],
      [
        'cmp-301', 'stu-3003', 'Mobile App Launch — Install Push', 'Core Lead Gen', 'App Promotion', 'App',
        'Tech Early Adopters', JSON.stringify(['India > Telangana > Hyderabad']),
        JSON.stringify(['habit tracker app', 'study planner']),
        100, 2000, 'Maximize Conversions', 'Active', '2026-11-18', '2027-01-30',
        1120.2, 41000, 990, 2.41, 64, 17.5, 2.85, 74,
      ],
      [
        'cmp-302', 'stu-3003', 'YouTube Awareness — Demand Gen', 'Brand & Awareness', 'Brand Awareness', 'Demand Gen',
        'Tech Early Adopters', JSON.stringify(['India > Kerala > Ernakulam']),
        JSON.stringify(['student productivity', 'digital marketing']),
        80, 1600, 'Target CPM (₹8.50)', 'Paused', '2026-11-01', '2026-12-15',
        725.0, 32600, 510, 1.56, 18, 40.28, 2.1, 68,
      ],
    ];
    for (const c of campaigns) insertCampaign.run(...c, ts, ts);

    // Ad Groups for stu-3001
    const insertAdGroup = db.prepare(`
      INSERT INTO ad_groups
        (id, userId, campaignId, campaignName, name, defaultBid, status, keywordsCount, impressions, clicks, ctr, conversions, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertAdGroup.run('adg-1', 'stu-3001', 'cmp-101', 'Q4 Cloud Suite — Search Capture', 'Workflow Automation Exact', 2.65, 'Active', 4, 24100, 1320, 5.48, 56, ts);
    insertAdGroup.run('adg-2', 'stu-3001', 'cmp-101', 'Q4 Cloud Suite — Search Capture', 'SaaS Analytics Phrase', 2.1, 'Active', 3, 18700, 820, 4.39, 32, ts);
    insertAdGroup.run('adg-3', 'stu-3001', 'cmp-102', 'Pricing Page Retargeting — Display', 'Pricing Abandoners 30d', 1.25, 'Active', 2, 68400, 1160, 1.7, 54, ts);

    // Experiments for stu-3001
    const insertExp = db.prepare(`
      INSERT INTO experiments
        (id, userId, campaignId, name, baseCampaign, status, trafficSplit, confidence, lift, startDate, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertExp.run('exp-1', 'stu-3001', 'cmp-101', 'Target CPA vs Maximize Conversions', 'Q4 Cloud Suite — Search Capture', 'Running', '50% / 50%', 89, '+14.2% CVR', '2026-12-05', ts);
    insertExp.run('exp-2', 'stu-3001', 'cmp-102', 'Dynamic CTA Headline Test', 'Pricing Page Retargeting — Display', 'Completed', '50% / 50%', 96, '+8.6% CTR', '2026-11-18', ts);

    // Ads across multiple formats for stu-3001
    const insertAd = db.prepare(`
      INSERT INTO ads
        (id, userId, campaignId, campaignName, adGroupName, type, name, status, headline1, headline2, headline3,
         description1, displayUrl, cta, price, merchant, rating, reviewsCount, appName, appRating, appCategory,
         videoDuration, videoChannel, imageUrl, imageName, assetStrength, impressions, clicks, ctr, conversions, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertAd.run(
      'ad-1', 'stu-3001', 'cmp-101', 'Q4 Cloud Suite — Search Capture', 'Workflow Automation Exact',
      'Search Ads', 'Search RSA — Automation v1', 'Active',
      'Automate B2B Workflows Fast', 'Start Your 14-Day Free Trial', 'Trusted by 4,500+ Teams',
      'Cut manual reporting hours by 60% with DM Sim Cloud Suite. Live dashboards in minutes.',
      'cloudsuite.dmsimlabs.edu/workflows', 'Start Free Trial', '', 'DM Sim Storefront', 4.8, 215,
      '', 4.7, 'Business • Free', '0:30', 'DM Sim Labs Channel', '', '', 'Strong (91/100)',
      26400, 1410, 5.34, 59, ts
    );
    insertAd.run(
      'ad-2', 'stu-3001', 'cmp-102', 'Pricing Page Retargeting — Display', 'Pricing Abandoners 30d',
      'Display Ads', 'Display Banner — Pricing Reminder', 'Active',
      'Still Comparing Analytics Tools?', 'Unlock 20% Off Annual Plans', '',
      'Come back to see how high-growth teams scale attribution with zero engineering setup.',
      'cloudsuite.dmsimlabs.edu/pricing', 'Learn More', '', 'DM Sim Storefront', 4.8, 215,
      '', 4.7, 'Business • Free', '0:30', 'DM Sim Labs Channel', '', 'pricing-banner.png', 'Good (82/100)',
      68400, 1160, 1.7, 54, ts
    );
    insertAd.run(
      'ad-3', 'stu-3001', 'cmp-103', 'Product Walkthrough — Video Reach', 'Video In-Stream',
      'Video Ads', 'In-Stream 30s Demo', 'Active',
      'See Auction Optimization Live', '30-Second Guided Tour', '',
      'Watch how automated bidding adapts in real time inside DM Sim Labs.',
      'dmsimlabs.edu/demo', 'Watch Full Demo', '', 'DM Sim Storefront', 4.8, 215,
      '', 4.7, 'Business • Free', '0:30', 'DM Sim Labs Channel', '', 'video-thumb.jpg', 'Strong (88/100)',
      29500, 620, 2.1, 30, ts
    );
    insertAd.run(
      'ad-4', 'stu-3001', 'cmp-104', 'Holiday Catalog — Shopping Draft', 'Catalog Products',
      'Shopping Ads', 'DM Analytics Playbook Card', 'Draft',
      'Digital Marketing Playbook (2026 Ed.)', 'Complete PPC & ROAS Guide', '',
      'Hands-on workbook covering Search, Display, Bidding, and Attribution modeling.',
      'store.dmsimlabs.edu/playbook', 'Shop Now', '₹2,999.00', 'DM Sim Storefront', 4.9, 342,
      '', 4.7, 'Business • Free', '0:30', 'DM Sim Labs Channel', '', '', 'Good (80/100)',
      0, 0, 0, 0, ts
    );

    // Assets
    const insertAsset = db.prepare(`
      INSERT INTO assets (id, userId, name, type, status, clicks, ctr, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertAsset.run('ast-1', 'stu-3001', 'Book a Live Demo', 'Sitelink', 'Approved', 412, 6.2, ts);
    insertAsset.run('ast-2', 'stu-3001', 'No Credit Card Required', 'Callout', 'Approved', 289, 4.9, ts);
    insertAsset.run('ast-3', 'stu-3001', 'Download ROI Calculator', 'Lead Form', 'Pending Review', 64, 3.8, ts);

    // Keywords
    const insertKw = db.prepare(`
      INSERT INTO keywords
        (id, userId, campaignId, keyword, matchType, campaign, maxCpc, qualityScore, impressions, clicks, ctr, conversions, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertKw.run('kw-1', 'stu-3001', 'cmp-101', 'cloud workflow software', 'Exact', 'Q4 Cloud Suite — Search Capture', 2.8, 9, 14200, 820, 5.77, 38, 'Active', ts);
    insertKw.run('kw-2', 'stu-3001', 'cmp-101', 'b2b automation tool', 'Phrase', 'Q4 Cloud Suite — Search Capture', 2.45, 8, 12900, 640, 4.96, 26, 'Active', ts);
    insertKw.run('kw-3', 'stu-3001', 'cmp-101', 'saas analytics platform', 'Phrase', 'Q4 Cloud Suite — Search Capture', 2.15, 7, 11200, 510, 4.55, 19, 'Active', ts);
    insertKw.run('kw-4', 'stu-3001', 'cmp-102', 'marketing attribution dashboard', 'Broad', 'Pricing Page Retargeting — Display', 1.6, 6, 4500, 170, 3.78, 5, 'Paused', ts);

    // Negative Keywords
    const insertNegKw = db.prepare(`
      INSERT INTO negative_keywords (id, userId, term, matchType, level, appliedTo, addedOn, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertNegKw.run('nkw-1', 'stu-3001', 'free pdf template', 'Phrase', 'Campaign', 'Q4 Cloud Suite — Search Capture', '2026-12-01', ts);
    insertNegKw.run('nkw-2', 'stu-3001', 'jobs hiring', 'Broad', 'Account', 'All Search Campaigns', '2026-12-04', ts);

    // Search Terms
    const insertSt = db.prepare(`
      INSERT INTO search_terms (id, userId, query, matchedKeyword, impressions, clicks, ctr, conversions, cost, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertSt.run('st-1', 'stu-3001', 'enterprise cloud workflow automation', 'cloud workflow software', 1840, 134, 7.28, 11, 214.4, 'Opportunity: Add', ts);
    insertSt.run('st-2', 'stu-3001', 'best b2b saas automation pricing', 'b2b automation tool', 1290, 88, 6.82, 7, 152.2, 'Opportunity: Add', ts);
    insertSt.run('st-3', 'stu-3001', 'open source free workflow script', 'b2b automation tool', 940, 42, 4.47, 0, 79.8, 'Opportunity: Exclude', ts);

    // Audiences
    const insertAud = db.prepare(`
      INSERT INTO audiences (id, userId, name, type, size, campaignsUsing, ctr, convRate, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertAud.run('aud-1', 'stu-3001', 'B2B SaaS Decision Makers', 'In-Market', '420K – 580K', 1, 4.85, 4.1, 'Active', ts);
    insertAud.run('aud-2', 'stu-3001', 'Pricing Page Visitors (30d)', 'Remarketing', '18K – 24K', 1, 2.45, 6.3, 'Active', ts);
    insertAud.run('aud-3', 'stu-3001', 'Tech Early Adopters', 'Affinity', '1.2M – 1.8M', 1, 2.1, 2.9, 'Active', ts);

    // Demographics, Locations, Devices for stu-3001
    const insertDemo = db.prepare(`
      INSERT INTO demographics_metrics (id, userId, ageGroup, share, impressions, clicks, conversions)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertDemo.run('dem-1', 'stu-3001', '18–24', 12, 16880, 470, 14);
    insertDemo.run('dem-2', 'stu-3001', '25–34', 38, 53460, 1520, 72);
    insertDemo.run('dem-3', 'stu-3001', '35–44', 31, 43610, 1210, 58);
    insertDemo.run('dem-4', 'stu-3001', '45–54', 13, 18290, 490, 21);
    insertDemo.run('dem-5', 'stu-3001', '55+', 6, 8460, 230, 7);

    const insertLoc = db.prepare(`
      INSERT INTO location_metrics (id, userId, region, bidAdjustment, impressions, clicks, cost, conversions, roas)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertLoc.run('loc-1', 'stu-3001', 'Bengaluru Urban, Karnataka', '+15%', 74200, 2120, 1980.5, 98, 4.45);
    insertLoc.run('loc-2', 'stu-3001', 'Mumbai City, Maharashtra', '+5%', 24600, 710, 620.0, 32, 4.12);
    insertLoc.run('loc-3', 'stu-3001', 'Chennai, Tamil Nadu', '0%', 19400, 520, 432.0, 21, 3.88);
    insertLoc.run('loc-4', 'stu-3001', 'New Delhi, Delhi', '-10%', 13100, 350, 290.0, 14, 3.25);
    insertLoc.run('loc-5', 'stu-3001', 'Hyderabad, Telangana', '0%', 9400, 220, 160.0, 7, 3.05);

    const insertDev = db.prepare(`
      INSERT INTO device_metrics (id, userId, device, share, clicks, ctr, conversions, cpa)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertDev.run('dev-1', 'stu-3001', 'Desktop', 58, 2280, 3.45, 114, 18.6);
    insertDev.run('dev-2', 'stu-3001', 'Mobile', 36, 1410, 2.38, 50, 23.4);
    insertDev.run('dev-3', 'stu-3001', 'Tablet', 6, 230, 1.92, 8, 26.8);

    // Keyword Planner Ideas (Global Catalog)
    const insertIdea = db.prepare(`
      INSERT INTO keyword_planner_ideas (id, keyword, avgMonthlySearches, competition, lowBid, highBid, category)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const ideas = [
      ['kpi-1', 'b2b marketing automation', '10K – 100K', 'High', 3.4, 9.8, 'SaaS'],
      ['kpi-2', 'ppc simulation software', '1K – 10K', 'Medium', 1.8, 4.6, 'EdTech'],
      ['kpi-3', 'saas analytics dashboard', '10K – 100K', 'High', 2.9, 8.2, 'Analytics'],
      ['kpi-4', 'google ads learning lab', '1K – 10K', 'Low', 0.9, 2.4, 'EdTech'],
      ['kpi-5', 'conversion rate optimization tool', '1K – 10K', 'High', 3.1, 7.9, 'CRO'],
      ['kpi-6', 'keyword research planner', '100K – 1M', 'Medium', 1.5, 5.2, 'SEO/SEM'],
      ['kpi-7', 'retargeting ad strategy', '1K – 10K', 'Medium', 1.7, 4.9, 'Paid Social'],
      ['kpi-8', 'target roas bidding guide', '100 – 1K', 'Low', 0.75, 2.1, 'Bidding'],
      ['kpi-9', 'ecommerce shopping feed tool', '1K – 10K', 'Medium', 2.0, 5.5, 'E-Commerce'],
      ['kpi-10', 'youtube video ad benchmark', '100 – 1K', 'Low', 0.85, 2.35, 'Video'],
    ];
    for (const idea of ideas) insertIdea.run(...idea);

    // Conversion Actions
    const insertConv = db.prepare(`
      INSERT INTO conversion_actions
        (id, userId, name, category, source, value, counting, window, status, conversions30d, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertConv.run('conv-1', 'stu-3001', 'Demo Request Submitted', 'Lead', 'Web Tag', 85, 'One', '30 days', 'Active', 88, ts);
    insertConv.run('conv-2', 'stu-3001', 'Annual Plan Purchase', 'Purchase', 'Server-Side API', 299, 'Every', '30 days', 'Active', 54, ts);
    insertConv.run('conv-3', 'stu-3001', 'Playbook Download', 'Submit Lead Form', 'Web Tag', 25, 'One', '14 days', 'Active', 30, ts);

    // Time Series Performance (last 10 points)
    const insertTs = db.prepare(`
      INSERT INTO time_series_metrics
        (id, userId, date, impressions, clicks, ctr, conversions, spend, cpa, roas)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const tsStu1 = [
      ['2026-12-13', 11200, 310, 2.77, 13, 272.5, 20.96, 3.65],
      ['2026-12-14', 12450, 348, 2.8, 15, 304.2, 20.28, 3.82],
      ['2026-12-15', 13100, 372, 2.84, 17, 326.8, 19.22, 4.02],
      ['2026-12-16', 12800, 355, 2.77, 16, 318.0, 19.88, 3.91],
      ['2026-12-17', 14300, 412, 2.88, 19, 365.4, 19.23, 4.18],
      ['2026-12-18', 15100, 438, 2.9, 20, 392.1, 19.61, 4.22],
      ['2026-12-19', 15900, 464, 2.92, 22, 412.6, 18.75, 4.35],
      ['2026-12-20', 14800, 421, 2.84, 18, 378.4, 21.02, 3.95],
      ['2026-12-21', 16150, 476, 2.95, 23, 422.5, 18.37, 4.42],
      ['2026-12-22', 14900, 324, 2.17, 9, 290.0, 32.22, 3.48],
    ];
    tsStu1.forEach(([date, impr, clicks, ctr, conv, spend, cpa, roas], idx) => {
      insertTs.run(`ts-1-${idx}`, 'stu-3001', date, impr, clicks, ctr, conv, spend, cpa, roas);
    });
    tsStu1.forEach(([date, impr, clicks, ctr, conv, spend, cpa, roas], idx) => {
      insertTs.run(`ts-2-${idx}`, 'stu-3002', date, Math.round(impr * 0.8), Math.round(clicks * 0.85), round2(ctr * 1.05), Math.round(conv * 0.9), round2(spend * 0.78), round2(cpa * 0.9), round2(roas * 1.1));
      insertTs.run(`ts-3-${idx}`, 'stu-3003', date, Math.round(impr * 0.55), Math.round(clicks * 0.48), round2(ctr * 0.88), Math.round(conv * 0.5), round2(spend * 0.52), round2(cpa * 1.15), round2(roas * 0.72));
    });

    // Simulation Runs
    const insertRun = db.prepare(`
      INSERT INTO simulation_runs
        (id, userId, runAt, engineVersion, activeCampaigns, impressionsSimulated, clicksSimulated, conversionsSimulated, virtualSpend, status)
      VALUES (?, ?, ?, 'DM-Auction v1.0', ?, ?, ?, ?, ?, 'Completed')
    `);
    insertRun.run('sim-9001', 'stu-3001', '2026-12-20 14:00', 3, 14800, 421, 18, 378.4);
    insertRun.run('sim-9002', 'stu-3001', '2026-12-21 15:30', 3, 16150, 476, 23, 422.5);
    insertRun.run('sim-9003', 'stu-3001', '2026-12-22 10:15', 3, 14900, 324, 9, 290.0);

    // Change History
    const insertChg = db.prepare(`
      INSERT INTO change_history (id, userId, timestamp, user, entity, change, category)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertChg.run('chg-1', 'stu-3001', '2026-12-22 10:10', 'Jordan Taylor', 'Q4 Cloud Suite — Search Capture', 'Increased daily budget from ₹190.00 to ₹220.00', 'Budget');
    insertChg.run('chg-2', 'stu-3001', '2026-12-21 16:05', 'Jordan Taylor', 'jobs hiring', 'Added account-level negative keyword (Broad)', 'Targeting');
    insertChg.run('chg-3', 'stu-3001', '2026-12-20 11:40', 'Jordan Taylor', 'Search RSA — Automation v1', 'Published responsive search ad creative', 'Creative');

    // Notifications
    const insertNotif = db.prepare(`
      INSERT INTO notifications
        (id, userId, title, message, type, actionLabel, actionPath, time, read, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertNotif.run('ntf-1', 'stu-3001', 'High-Converting Search Term Found', '"enterprise cloud workflow automation" generated 11 conversions at 7.28% CTR. Consider adding it as Exact Match.', 'opportunity', 'Review Search Terms', '/student/targeting/search-terms', '2h ago', 0, ts);
    insertNotif.run('ntf-2', 'stu-3001', 'Retargeting Group Near Cap', 'Retargeting Funnel has used 69% of its monthly target spend.', 'warning', 'Adjust Budget', '/student/billing/budget', '5h ago', 0, ts);
    insertNotif.run('ntf-3', 'stu-3001', 'Lab Exercise Graded', 'Your Search Auction Foundations lab scored 90%. Great job!', 'info', 'Open Exercises', '/student/learning/exercises', '1d ago', 1, ts);

    // Learning Modules (all 8 slugs matching AppRouter.jsx!)
    const insertMod = db.prepare(`
      INSERT INTO learning_modules (id, slug, title, level, duration, description, sortOrder)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertLesson = db.prepare(`
      INSERT INTO lessons (id, moduleId, title, duration, content, sortOrder)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const modulesData = [
      {
        id: 'mod-1', slug: 'fundamentals', title: 'Digital Advertising Fundamentals', level: 'Beginner', duration: '45 min',
        description: 'Core auction mechanics, impressions, CTR, CPC, CPA, and ROAS explained.',
        lessons: [
          ['les-1-1', 'How Ad Auctions Actually Work', '12 min', 'Understand Ad Rank, bids, and Quality Score interactions.'],
          ['les-1-2', 'Essential Metrics: CTR, CPC, CPA & ROAS', '15 min', 'Calculate efficiency across the marketing funnel.'],
          ['les-1-3', 'Setting Campaign Objectives & Budgets', '18 min', 'Align virtual budgets with realistic business outcomes.'],
        ],
      },
      {
        id: 'mod-2', slug: 'search-ads', title: 'Search Ads Mastery', level: 'Beginner', duration: '60 min',
        description: 'Capture high-intent search queries with strong ad relevance and RSAs.',
        lessons: [
          ['les-2-1', 'Structuring Campaigns & Ad Groups', '20 min', 'Group tightly themed keywords for higher Quality Score.'],
          ['les-2-2', 'Writing High-CTR Responsive Search Ads', '20 min', 'Craft compelling headlines, value props, and CTAs.'],
          ['les-2-3', 'Extensions & Assets for SERP Real Estate', '20 min', 'Boost CTR using sitelinks, callouts, and lead forms.'],
        ],
      },
      {
        id: 'mod-3', slug: 'display-ads', title: 'Display & Retargeting Ads', level: 'Intermediate', duration: '40 min',
        description: 'Visual storytelling across publisher networks and remarketing funnels.',
        lessons: [
          ['les-3-1', 'Display Targeting vs Intent Search', '15 min', 'Balance upper-funnel reach with mid-funnel retargeting.'],
          ['les-3-2', 'Creative Hierarchy & Banner Best Practices', '25 min', 'Design scannable headlines, imagery, and contrast CTAs.'],
        ],
      },
      {
        id: 'mod-4', slug: 'video-ads', title: 'Video Advertising Strategy', level: 'Intermediate', duration: '45 min',
        description: 'Hook viewers in the first 5 seconds and measure in-stream video lift.',
        lessons: [
          ['les-4-1', 'Skippable In-Stream vs Bumper Formats', '20 min', 'Choose the right duration for awareness vs conversion.'],
          ['les-4-2', 'Storyboarding the First 5 Seconds', '25 min', 'Earn attention before the Skip button appears.'],
        ],
      },
      {
        id: 'mod-5', slug: 'keyword-research', title: 'Keyword Research & Match Types', level: 'Beginner', duration: '50 min',
        description: 'Evaluate search volume, competition, match types, and negative keywords.',
        lessons: [
          ['les-5-1', 'Exact, Phrase & Broad Match Tradeoffs', '20 min', 'Control reach vs intent accuracy.'],
          ['les-5-2', 'Mining Search Terms & Negative Lists', '30 min', 'Eliminate wasted virtual spend systematically.'],
        ],
      },
      {
        id: 'mod-6', slug: 'audience-targeting', title: 'Audience Targeting & Segments', level: 'Intermediate', duration: '45 min',
        description: 'Combine in-market, affinity, remarketing, and custom segments effectively.',
        lessons: [
          ['les-6-1', 'First-Party Remarketing Lists', '20 min', 'Re-engage pricing page visitors and cart abandoners.'],
          ['les-6-2', 'Demographic, Geo & Device Modifiers', '25 min', 'Apply bid adjustments where ROAS outperforms.'],
        ],
      },
      {
        id: 'mod-7', slug: 'bidding', title: 'Smart Bidding Strategies', level: 'Advanced', duration: '55 min',
        description: 'Compare Manual CPC, Target CPA, Maximize Conversions, and Target ROAS.',
        lessons: [
          ['les-7-1', 'Manual CPC vs Automated Bidding', '25 min', 'When to take manual control vs trusting algorithms.'],
          ['les-7-2', 'Bid Elasticity & Marginal CPA', '30 min', 'Find the profit-maximizing bid ceiling.'],
        ],
      },
      {
        id: 'mod-8', slug: 'optimisation', title: 'Campaign Optimisation & Testing', level: 'Advanced', duration: '60 min',
        description: 'Run statistically sound A/B experiments and iterate weekly.',
        lessons: [
          ['les-8-1', 'Designing 50/50 Split Experiments', '30 min', 'Measure lift with meaningful confidence levels.'],
          ['les-8-2', 'Weekly Optimization Checklist', '30 min', 'Audit pacing, Quality Score, and CPA anomalies.'],
        ],
      },
    ];

    modulesData.forEach((m, mIdx) => {
      insertMod.run(m.id, m.slug, m.title, m.level, m.duration, m.description, mIdx);
      m.lessons.forEach(([lId, lTitle, lDur, lContent], lIdx) => {
        insertLesson.run(lId, m.id, lTitle, lDur, lContent, lIdx);
      });
    });

    // Seed Lesson Progress for all 3 students
    const insertProg = db.prepare(`
      INSERT INTO lesson_progress (userId, lessonId, completed, completedAt)
      VALUES (?, ?, 1, ?)
    `);
    ['les-1-1', 'les-1-2', 'les-1-3', 'les-2-1', 'les-2-2', 'les-5-1', 'les-5-2', 'les-3-1', 'les-6-1', 'les-7-1', 'les-4-1', 'les-8-1'].forEach((id) => insertProg.run('stu-3001', id, ts));
    ['les-1-1', 'les-1-2', 'les-1-3', 'les-2-1', 'les-2-2', 'les-2-3', 'les-3-1', 'les-3-2', 'les-5-1', 'les-5-2', 'les-6-1', 'les-6-2', 'les-7-1', 'les-7-2'].forEach((id) => insertProg.run('stu-3002', id, ts));
    ['les-1-1', 'les-1-2', 'les-2-1', 'les-4-1', 'les-5-1'].forEach((id) => insertProg.run('stu-3003', id, ts));

    // Practical Exercises
    const insertEx = db.prepare(`
      INSERT INTO practical_exercises (id, title, module, difficulty, objective, maxScore, questionsJson, sortOrder)
      VALUES (?, ?, ?, ?, ?, 100, ?, ?)
    `);
    insertEx.run(
      'ex-1', 'Search Auction Foundations', 'Digital Advertising Fundamentals', 'Beginner',
      'Diagnose how Quality Score and Max CPC interact to determine Ad Rank and actual CPC paid.',
      JSON.stringify([
        { q: 'Which two primary components multiply together to form basic Ad Rank?', options: ['Bid and Quality Score', 'Daily Budget and CTR', 'ROAS and Impressions', 'Conversions and Spend'], answer: 0 },
        { q: 'If CTR = 5% and impressions = 20,000, how many clicks occurred?', options: ['500', '1,000', '2,000', '100'], answer: 1 },
      ]),
      0
    );
    insertEx.run(
      'ex-2', 'Negative Keyword Hygiene', 'Keyword Research & Match Types', 'Intermediate',
      'Identify irrelevant search queries that drain budget without generating conversions.',
      JSON.stringify([
        { q: 'Which query should be excluded from a paid B2B SaaS campaign?', options: ['enterprise workflow software pricing', 'best b2b automation tool demo', 'free cracked workflow software pdf', 'cloud workflow software trial'], answer: 2 },
        { q: 'What match type gives the tightest control over triggering queries?', options: ['Broad Match', 'Phrase Match', 'Exact Match', 'Dynamic Match'], answer: 2 },
      ]),
      1
    );
    insertEx.run(
      'ex-3', 'Smart Bidding Selection', 'Smart Bidding Strategies', 'Advanced',
      'Select the optimal bidding strategy for profitability vs volume objectives.',
      JSON.stringify([
        { q: 'Which bidding strategy is best when products have widely varying revenue values?', options: ['Target CPM', 'Maximize Clicks', 'Target ROAS', 'Manual CPV'], answer: 2 },
        { q: 'What metric measures total ad cost divided by total conversions?', options: ['CTR', 'CPA', 'CPC', 'CPM'], answer: 1 },
      ]),
      2
    );

    // Exercise Submissions
    const insertSub = db.prepare(`
      INSERT INTO exercise_submissions (id, exerciseId, userId, answersJson, score, status, submittedAt)
      VALUES (?, ?, ?, ?, ?, 'Completed', ?)
    `);
    insertSub.run('sub-1', 'ex-1', 'stu-3001', '[0,1]', 100, '2026-12-10 14:30');
    insertSub.run('sub-2', 'ex-2', 'stu-3001', '[2,0]', 50, '2026-12-15 11:20');
    insertSub.run('sub-3', 'ex-1', 'stu-3002', '[0,1]', 100, '2026-12-09 16:10');
    insertSub.run('sub-4', 'ex-2', 'stu-3002', '[2,2]', 100, '2026-12-14 09:45');
    insertSub.run('sub-5', 'ex-1', 'stu-3003', '[0,0]', 50, '2026-12-12 18:00');

    // Audit Logs
    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (id, timestamp, actor, action, target, severity)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertAudit.run('audl-1', '2026-12-22 09:15', 'Alex Rivera', 'Updated simulation volatility multiplier', 'simulation_config', 'Info');
    insertAudit.run('audl-2', '2026-12-21 17:40', 'System Worker', 'High virtual spend velocity alert triggered', 'Retargeting Funnel (stu-3001)', 'Warning');
    insertAudit.run('audl-3', '2026-12-20 12:00', 'Alex Rivera', 'Provisioned educator workspace', 'Dr. Maya Lin', 'Info');

    // System Workers
    const insertWorker = db.prepare(`
      INSERT INTO system_workers (id, name, queue, cpu, memory, uptime, lastHeartbeat, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertWorker.run('wrk-1', 'sim-auction-01', 'auction-ticks', '28%', '412 MB', '14d 6h', '2s ago', 'Healthy');
    insertWorker.run('wrk-2', 'sim-analytics-01', 'metric-rollups', '19%', '296 MB', '14d 6h', '4s ago', 'Healthy');
    insertWorker.run('wrk-3', 'sim-notifier-01', 'alerts-dispatch', '8%', '128 MB', '14d 6h', '1s ago', 'Healthy');

    // Admin System Series (24h sample)
    const insertSys = db.prepare(`
      INSERT INTO admin_system_series (id, time, simulations, cpu, storageGb, sortOrder)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const sysPoints = [
      ['00:00', 42, 18, 12.4],
      ['04:00', 28, 14, 12.5],
      ['08:00', 96, 32, 12.8],
      ['12:00', 164, 48, 13.1],
      ['16:00', 142, 41, 13.4],
      ['20:00', 88, 29, 13.5],
    ];
    sysPoints.forEach(([time, sims, cpu, gb], idx) => {
      insertSys.run(makeId('sys'), time, sims, cpu, gb, idx);
    });
  });

  seedSampleAds();
  return true;
}

export function seedSampleAds() {
  const demoUser = db.prepare("SELECT id FROM users WHERE id = 'stu-3001'").get();
  if (!demoUser) return 0;

  const samples = [
    { id: 'ad-demo-search-01', campaignId: 'cmp-101', campaignName: 'Q4 Cloud Suite — Search Capture', adGroupName: 'Workflow Automation Exact', type: 'Search Ads', name: 'Workflow Automation — Free Trial', status: 'Active', headline1: 'Automate Workflows in Minutes', headline2: 'Try the Cloud Suite Free', headline3: 'No Setup Fees', description1: 'Bring your team together with simple workflow automation and clear reporting.', displayUrl: 'dmsimlabs.edu/workflows', cta: 'Start Free Trial', impressions: 18760, clicks: 1042, ctr: 5.55, conversions: 74, assetStrength: 'Excellent (94/100)' },
    { id: 'ad-demo-search-02', campaignId: 'cmp-101', campaignName: 'Q4 Cloud Suite — Search Capture', adGroupName: 'SaaS Analytics Phrase', type: 'Search Ads', name: 'SaaS Analytics — Compare Plans', status: 'Active', headline1: 'SaaS Analytics Made Simple', headline2: 'See Every KPI in One Place', headline3: 'Book a Guided Demo', description1: 'Turn campaign data into useful insights. Explore flexible plans for growing teams.', displayUrl: 'dmsimlabs.edu/analytics', cta: 'Book a Demo', impressions: 14320, clicks: 816, ctr: 5.7, conversions: 61, assetStrength: 'Strong (89/100)' },
    { id: 'ad-demo-search-03', campaignId: 'cmp-101', campaignName: 'Q4 Cloud Suite — Search Capture', adGroupName: 'Marketing Platform Terms', type: 'Search Ads', name: 'Marketing Platform — Brand Variant', status: 'Draft', headline1: 'Plan Better Marketing Campaigns', headline2: 'One Workspace for Your Team', headline3: 'Explore the Learning Lab', description1: 'Practice campaign planning, audience targeting, and reporting in one virtual workspace.', displayUrl: 'dmsimlabs.edu/marketing-lab', cta: 'Learn More', impressions: 0, clicks: 0, ctr: 0, conversions: 0, assetStrength: 'Good (78/100)' },
    { id: 'ad-demo-display-01', campaignId: 'cmp-102', campaignName: 'Pricing Page Retargeting — Display', adGroupName: 'Pricing Visitors 30d', type: 'Display Ads', name: 'Pricing Reminder — Annual Plan', status: 'Active', headline1: 'Ready to Make Your Next Move?', headline2: 'Save 20% on an Annual Plan', description1: 'Pick up where you left off. Find a plan that fits your growing team.', displayUrl: 'dmsimlabs.edu/pricing', cta: 'View Plans', imageName: 'pricing-reminder-1200x628.png', impressions: 43800, clicks: 764, ctr: 1.75, conversions: 42, assetStrength: 'Strong (87/100)' },
    { id: 'ad-demo-display-02', campaignId: 'cmp-102', campaignName: 'Pricing Page Retargeting — Display', adGroupName: 'Product Feature Visitors', type: 'Display Ads', name: 'Live Reporting — Feature Banner', status: 'Active', headline1: 'Your Campaigns, Clearly Explained', headline2: 'See Live Performance Reporting', description1: 'Bring spend, clicks, and results together in a clean reporting workspace.', displayUrl: 'dmsimlabs.edu/features/reporting', cta: 'Explore Features', imageName: 'live-reporting-banner.png', impressions: 27640, clicks: 521, ctr: 1.88, conversions: 28, assetStrength: 'Good (82/100)' },
    { id: 'ad-demo-display-03', campaignId: 'cmp-102', campaignName: 'Pricing Page Retargeting — Display', adGroupName: 'Display Creative Tests', type: 'Display Ads', name: 'Free Marketing Workbook Banner', status: 'Paused', headline1: 'Build Your Campaign Skills', headline2: 'Get the Free Planning Workbook', description1: 'A practical guide to goals, audiences, budgets, and campaign measurement.', displayUrl: 'dmsimlabs.edu/resources/workbook', cta: 'Download Guide', imageName: 'marketing-workbook-banner.png', impressions: 19840, clicks: 292, ctr: 1.47, conversions: 19, assetStrength: 'Average (72/100)' },
    { id: 'ad-demo-video-01', campaignId: 'cmp-103', campaignName: 'Product Walkthrough — Video Reach', adGroupName: 'Product Demo Video', type: 'Video Ads', name: '30-Second Platform Walkthrough', status: 'Active', headline1: 'See Your Campaign Data at Work', headline2: 'A Faster Way to Learn Marketing', description1: 'Watch a quick walkthrough of campaign setup, live metrics, and optimization tools.', displayUrl: 'dmsimlabs.edu/demo', cta: 'Watch Full Demo', videoDuration: '0:30', videoChannel: 'DM Sim Labs Channel', imageName: 'platform-walkthrough-thumb.jpg', impressions: 32100, clicks: 690, ctr: 2.15, conversions: 32, assetStrength: 'Strong (90/100)' },
    { id: 'ad-demo-video-02', campaignId: 'cmp-103', campaignName: 'Product Walkthrough — Video Reach', adGroupName: 'Marketing Basics Video', type: 'Video Ads', name: 'Marketing Metrics Explained', status: 'Active', headline1: 'Make Sense of CTR, CPA & ROAS', headline2: 'Learn by Building Real Campaigns', description1: 'Understand the numbers behind campaign performance with short guided lessons.', displayUrl: 'dmsimlabs.edu/learn/metrics', cta: 'Start Learning', videoDuration: '0:45', videoChannel: 'DM Sim Labs Learning', imageName: 'metrics-lesson-thumb.jpg', impressions: 24450, clicks: 542, ctr: 2.22, conversions: 27, assetStrength: 'Strong (86/100)' },
    { id: 'ad-demo-video-03', campaignId: 'cmp-103', campaignName: 'Product Walkthrough — Video Reach', adGroupName: 'Short Video Experiments', type: 'Video Ads', name: '15-Second Auction Basics', status: 'Draft', headline1: 'How Does an Ad Auction Work?', headline2: 'Learn the Basics in 15 Seconds', description1: 'A quick introduction to bids, relevance, and the ad auction.', displayUrl: 'dmsimlabs.edu/learn/auctions', cta: 'Learn More', videoDuration: '0:15', videoChannel: 'DM Sim Labs Learning', imageName: 'auction-basics-thumb.jpg', impressions: 0, clicks: 0, ctr: 0, conversions: 0, assetStrength: 'Good (80/100)' },
    { id: 'ad-demo-shopping-01', campaignId: 'cmp-104', campaignName: 'Holiday Catalog — Shopping Draft', adGroupName: 'Marketing Learning Products', type: 'Shopping Ads', name: 'Campaign Planner Workbook — Shopping', status: 'Active', headline1: 'Digital Campaign Planner Workbook', headline2: 'Plan, Launch, and Review Campaigns', description1: 'A guided workbook for planning practical digital advertising campaigns.', displayUrl: 'store.dmsimlabs.edu/workbook', cta: 'Shop Now', price: '₹1,499.00', merchant: 'DM Sim Learning Store', rating: 4.8, reviewsCount: 126, imageName: 'campaign-planner-product.png', impressions: 15840, clicks: 612, ctr: 3.86, conversions: 38, assetStrength: 'Strong (88/100)' },
    { id: 'ad-demo-shopping-02', campaignId: 'cmp-104', campaignName: 'Holiday Catalog — Shopping Draft', adGroupName: 'Analytics Toolkit Catalog', type: 'Shopping Ads', name: 'Analytics Toolkit — Product Listing', status: 'Active', headline1: 'Marketing Analytics Toolkit', headline2: 'Track the Metrics That Matter', description1: 'A set of practical templates for reviewing spend, engagement, and conversions.', displayUrl: 'store.dmsimlabs.edu/analytics-toolkit', cta: 'Shop Now', price: '₹2,499.00', merchant: 'DM Sim Learning Store', rating: 4.9, reviewsCount: 84, imageName: 'analytics-toolkit-product.png', impressions: 11260, clicks: 438, ctr: 3.89, conversions: 31, assetStrength: 'Excellent (92/100)' },
    { id: 'ad-demo-shopping-03', campaignId: 'cmp-104', campaignName: 'Holiday Catalog — Shopping Draft', adGroupName: 'Learning Resource Catalog', type: 'Shopping Ads', name: 'PPC Practice Cards — Product Listing', status: 'Draft', headline1: 'PPC Practice Cards', headline2: 'Quick Exercises for Marketing Teams', description1: 'Build confidence with bidding, keyword, and optimization practice prompts.', displayUrl: 'store.dmsimlabs.edu/practice-cards', cta: 'Shop Now', price: '₹999.00', merchant: 'DM Sim Learning Store', rating: 4.7, reviewsCount: 53, imageName: 'ppc-practice-cards.png', impressions: 0, clicks: 0, ctr: 0, conversions: 0, assetStrength: 'Good (79/100)' },
    { id: 'ad-demo-app-01', campaignId: null, campaignName: 'Marketing Skills App — Install Campaign', adGroupName: 'Student App Install', type: 'App Ads', name: 'Learning Companion — App Install', status: 'Active', headline1: 'Practice Marketing Wherever You Are', headline2: 'Short Lessons, Practical Exercises', description1: 'Build your digital marketing skills with bite-sized lessons and guided practice.', displayUrl: 'dmsimlabs.edu/app', cta: 'Install App', appName: 'DM Sim Learning Companion', appRating: 4.7, appCategory: 'Education • Free', imageName: 'learning-app-icon.png', impressions: 28800, clicks: 1036, ctr: 3.6, conversions: 112, assetStrength: 'Strong (91/100)' },
    { id: 'ad-demo-app-02', campaignId: null, campaignName: 'Marketing Skills App — Install Campaign', adGroupName: 'Analytics App Install', type: 'App Ads', name: 'Analytics Companion — App Install', status: 'Active', headline1: 'Review Your Campaign Performance', headline2: 'Your Marketing Metrics on the Go', description1: 'Keep campaign insights, practical tips, and progress together in one app.', displayUrl: 'dmsimlabs.edu/analytics-app', cta: 'Install App', appName: 'Campaign Metrics Companion', appRating: 4.6, appCategory: 'Business • Free', imageName: 'metrics-app-icon.png', impressions: 19650, clicks: 684, ctr: 3.48, conversions: 71, assetStrength: 'Good (84/100)' },
    { id: 'ad-demo-app-03', campaignId: null, campaignName: 'Marketing Skills App — Install Campaign', adGroupName: 'App Creative Experiment', type: 'App Ads', name: 'Learning Companion — Feature Test', status: 'Draft', headline1: 'Turn Lessons into Campaign Skills', headline2: 'Try a Guided Marketing Exercise', description1: 'Practice campaign decisions with interactive exercises for every skill level.', displayUrl: 'dmsimlabs.edu/app/practice', cta: 'Try Now', appName: 'DM Sim Learning Companion', appRating: 4.7, appCategory: 'Education • Free', imageName: 'learning-app-practice.png', impressions: 0, clicks: 0, ctr: 0, conversions: 0, assetStrength: 'Good (81/100)' },
    { id: 'ad-demo-demand-01', campaignId: null, campaignName: 'Marketing Lab Awareness — Demand Gen', adGroupName: 'Marketing Learner Discovery', type: 'Demand Gen Ads', name: 'Learn by Launching a Campaign', status: 'Active', headline1: 'Build Your First Digital Campaign', headline2: 'Practice with a Virtual Ad Budget', description1: 'Explore campaign planning and optimization in a hands-on learning workspace.', displayUrl: 'dmsimlabs.edu/get-started', cta: 'Get Started', imageName: 'campaign-lab-demand-gen.png', impressions: 36500, clicks: 1059, ctr: 2.9, conversions: 63, assetStrength: 'Excellent (93/100)' },
    { id: 'ad-demo-demand-02', campaignId: null, campaignName: 'Marketing Lab Awareness — Demand Gen', adGroupName: 'Analytics Learner Discovery', type: 'Demand Gen Ads', name: 'Understand Your Marketing Numbers', status: 'Active', headline1: 'Turn Marketing Data into Decisions', headline2: 'Learn CTR, CPA, and ROAS', description1: 'Follow guided lessons and practice reading real campaign-style reports.', displayUrl: 'dmsimlabs.edu/learn/analytics', cta: 'Explore Lessons', imageName: 'analytics-learning-demand-gen.png', impressions: 29740, clicks: 811, ctr: 2.73, conversions: 48, assetStrength: 'Strong (88/100)' },
    { id: 'ad-demo-demand-03', campaignId: null, campaignName: 'Marketing Lab Awareness — Demand Gen', adGroupName: 'Audience Discovery Test', type: 'Demand Gen Ads', name: 'Find the Audience That Fits', status: 'Paused', headline1: 'Reach the Right Audience', headline2: 'Explore Targeting in a Safe Lab', description1: 'Compare audiences, locations, and devices without spending real advertising money.', displayUrl: 'dmsimlabs.edu/learn/targeting', cta: 'Learn More', imageName: 'audience-targeting-demand-gen.png', impressions: 14280, clicks: 346, ctr: 2.42, conversions: 18, assetStrength: 'Average (74/100)' },
    { id: 'ad-demo-pmax-01', campaignId: null, campaignName: 'Learning Store Growth — Performance Max', adGroupName: 'Learning Store Asset Group', type: 'Performance Max Assets', name: 'Learning Store — Core Asset Group', status: 'Active', headline1: 'Tools for Better Marketing Practice', headline2: 'Learn by Doing with DM Sim Labs', description1: 'Explore campaign workbooks, analytics tools, and guided practice resources.', displayUrl: 'store.dmsimlabs.edu', cta: 'Explore Store', imageName: 'learning-store-pmax-assets.png', impressions: 42600, clicks: 1321, ctr: 3.1, conversions: 96, assetStrength: 'Excellent (96/100)' },
    { id: 'ad-demo-pmax-02', campaignId: null, campaignName: 'Learning Store Growth — Performance Max', adGroupName: 'Analytics Toolkit Asset Group', type: 'Performance Max Assets', name: 'Analytics Toolkit — Asset Group', status: 'Active', headline1: 'Make Every Campaign Metric Useful', headline2: 'Templates for Confident Reporting', description1: 'Use practical analytics templates to review campaign results and find next steps.', displayUrl: 'store.dmsimlabs.edu/analytics-toolkit', cta: 'View Toolkit', imageName: 'analytics-toolkit-pmax.png', impressions: 31450, clicks: 942, ctr: 3.0, conversions: 68, assetStrength: 'Strong (90/100)' },
    { id: 'ad-demo-pmax-03', campaignId: null, campaignName: 'Learning Store Growth — Performance Max', adGroupName: 'PPC Workbook Asset Test', type: 'Performance Max Assets', name: 'PPC Workbook — Asset Test', status: 'Draft', headline1: 'Plan Smarter PPC Campaigns', headline2: 'A Practical Guide for Your Team', description1: 'Practice keywords, budgets, creative testing, and performance measurement.', displayUrl: 'store.dmsimlabs.edu/ppc-workbook', cta: 'Get the Workbook', imageName: 'ppc-workbook-pmax.png', impressions: 0, clicks: 0, ctr: 0, conversions: 0, assetStrength: 'Good (80/100)' },
  ];

  const insertAd = db.prepare(`
    INSERT OR IGNORE INTO ads
      (id, userId, campaignId, campaignName, adGroupName, type, name, status,
       headline1, headline2, headline3, description1, displayUrl, cta, price,
       merchant, rating, reviewsCount, appName, appRating, appCategory,
       videoDuration, videoChannel, imageUrl, imageName, assetStrength,
       impressions, clicks, ctr, conversions, createdAt)
    VALUES
      (@id, @userId, @campaignId, @campaignName, @adGroupName, @type, @name, @status,
       @headline1, @headline2, @headline3, @description1, @displayUrl, @cta, @price,
       @merchant, @rating, @reviewsCount, @appName, @appRating, @appCategory,
       @videoDuration, @videoChannel, @imageUrl, @imageName, @assetStrength,
       @impressions, @clicks, @ctr, @conversions, @createdAt)
  `);
  const defaults = {
    userId: demoUser.id,
    headline3: '',
    price: '',
    merchant: 'DM Sim Learning Store',
    rating: 4.8,
    reviewsCount: 0,
    appName: '',
    appRating: 4.7,
    appCategory: 'Business • Free',
    videoDuration: '0:30',
    videoChannel: 'DM Sim Labs Channel',
    imageUrl: '',
    imageName: '',
  };
  const createdAt = nowIso();
  for (const sample of samples) {
    insertAd.run({ ...defaults, ...sample, createdAt });
  }
  return samples.length;
}

// Allow running directly via `npm run seed`
const invokedDirectly = process.argv[1] && process.argv[1].endsWith('seed.js');
if (invokedDirectly) {
  const force = process.argv.includes('--force');
  const seeded = seedDatabase({ force });
  console.log(seeded ? 'Database seeded successfully.' : 'Database already contains data (use --force to reseed).');
}
