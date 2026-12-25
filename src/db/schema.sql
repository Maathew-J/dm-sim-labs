    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
      cohort TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL DEFAULT '',
      avatarInitials TEXT NOT NULL DEFAULT 'U',
      accountId TEXT NOT NULL UNIQUE,
      timezone TEXT NOT NULL DEFAULT 'UTC',
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL DEFAULT 'Active',
      joined TEXT NOT NULL,
      lastActive TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      tokenHash TEXT NOT NULL,
      expiresAt TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wallets (
      userId TEXT PRIMARY KEY,
      currencyLabel TEXT NOT NULL DEFAULT 'Virtual Indian Rupees (INR)',
      totalFundsAdded REAL NOT NULL DEFAULT 0,
      totalExpenditure REAL NOT NULL DEFAULT 0,
      reservedForActiveCampaigns REAL NOT NULL DEFAULT 0,
      dailyBurnCap REAL NOT NULL DEFAULT 500,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      balanceAfter REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Completed',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS campaign_groups (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      campaignsCount INTEGER NOT NULL DEFAULT 0,
      monthlyTargetSpend REAL NOT NULL DEFAULT 0,
      actualSpend REAL NOT NULL DEFAULT 0,
      targetConversions INTEGER NOT NULL DEFAULT 0,
      actualConversions INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'On Track',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      campaignGroup TEXT NOT NULL DEFAULT '',
      objective TEXT NOT NULL,
      type TEXT NOT NULL,
      targetAudience TEXT NOT NULL DEFAULT '',
      locationsJson TEXT NOT NULL DEFAULT '[]',
      keywordsJson TEXT NOT NULL DEFAULT '[]',
      dailyBudget REAL NOT NULL DEFAULT 0,
      totalBudget REAL NOT NULL DEFAULT 0,
      biddingStrategy TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Active', 'Paused', 'Draft')),
      startDate TEXT NOT NULL DEFAULT '',
      endDate TEXT NOT NULL DEFAULT '',
      spent REAL NOT NULL DEFAULT 0,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      cpa REAL NOT NULL DEFAULT 0,
      roas REAL NOT NULL DEFAULT 0,
      optimizationScore REAL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ad_groups (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      campaignId TEXT,
      campaignName TEXT NOT NULL DEFAULT 'â€”',
      name TEXT NOT NULL,
      defaultBid REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Active',
      keywordsCount INTEGER NOT NULL DEFAULT 0,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (campaignId) REFERENCES campaigns(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS experiments (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      campaignId TEXT,
      name TEXT NOT NULL,
      baseCampaign TEXT NOT NULL DEFAULT 'â€”',
      status TEXT NOT NULL DEFAULT 'Draft',
      trafficSplit TEXT NOT NULL DEFAULT '50% / 50%',
      confidence REAL NOT NULL DEFAULT 0,
      lift TEXT NOT NULL DEFAULT 'â€”',
      startDate TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (campaignId) REFERENCES campaigns(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS ads (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      campaignId TEXT,
      campaignName TEXT NOT NULL DEFAULT '',
      adGroupName TEXT NOT NULL DEFAULT 'Custom Studio Ad Group',
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      headline1 TEXT NOT NULL,
      headline2 TEXT NOT NULL DEFAULT '',
      headline3 TEXT NOT NULL DEFAULT '',
      description1 TEXT NOT NULL DEFAULT '',
      displayUrl TEXT NOT NULL DEFAULT '',
      cta TEXT NOT NULL DEFAULT 'Learn More',
      price TEXT NOT NULL DEFAULT '',
      merchant TEXT NOT NULL DEFAULT 'DM Sim Storefront',
      rating REAL NOT NULL DEFAULT 4.8,
      reviewsCount INTEGER NOT NULL DEFAULT 0,
      appName TEXT NOT NULL DEFAULT '',
      appRating REAL NOT NULL DEFAULT 4.7,
      appCategory TEXT NOT NULL DEFAULT 'Business â€¢ Free',
      videoDuration TEXT NOT NULL DEFAULT '0:30',
      videoChannel TEXT NOT NULL DEFAULT 'DM Sim Labs Channel',
      imageUrl TEXT NOT NULL DEFAULT '',
      imageName TEXT NOT NULL DEFAULT '',
      assetStrength TEXT NOT NULL DEFAULT 'Good (78/100)',
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (campaignId) REFERENCES campaigns(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Approved',
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS keywords (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      campaignId TEXT,
      keyword TEXT NOT NULL,
      matchType TEXT NOT NULL DEFAULT 'Phrase',
      campaign TEXT NOT NULL DEFAULT 'â€”',
      maxCpc REAL NOT NULL DEFAULT 0,
      qualityScore REAL,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Active',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (campaignId) REFERENCES campaigns(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS negative_keywords (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      term TEXT NOT NULL,
      matchType TEXT NOT NULL DEFAULT 'Phrase',
      level TEXT NOT NULL DEFAULT 'Campaign',
      appliedTo TEXT NOT NULL DEFAULT 'â€”',
      addedOn TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS search_terms (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      query TEXT NOT NULL,
      matchedKeyword TEXT NOT NULL DEFAULT '',
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      cost REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Opportunity: Add',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audiences (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'In-Market',
      size TEXT NOT NULL DEFAULT 'â€”',
      campaignsUsing INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      convRate REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Active',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS demographics_metrics (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      ageGroup TEXT NOT NULL,
      share REAL NOT NULL DEFAULT 0,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      UNIQUE (userId, ageGroup),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS location_metrics (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      region TEXT NOT NULL,
      bidAdjustment TEXT NOT NULL DEFAULT '0%',
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      cost REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      roas REAL NOT NULL DEFAULT 0,
      UNIQUE (userId, region),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS device_metrics (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      device TEXT NOT NULL,
      share REAL NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      cpa REAL NOT NULL DEFAULT 0,
      UNIQUE (userId, device),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS keyword_planner_ideas (
      id TEXT PRIMARY KEY,
      keyword TEXT NOT NULL UNIQUE,
      avgMonthlySearches TEXT NOT NULL,
      competition TEXT NOT NULL,
      lowBid REAL NOT NULL,
      highBid REAL NOT NULL,
      category TEXT NOT NULL DEFAULT 'General'
    );

    CREATE TABLE IF NOT EXISTS conversion_actions (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Lead',
      source TEXT NOT NULL DEFAULT 'Web Tag',
      value REAL NOT NULL DEFAULT 0,
      counting TEXT NOT NULL DEFAULT 'One',
      window TEXT NOT NULL DEFAULT '30 days',
      status TEXT NOT NULL DEFAULT 'Active',
      conversions30d INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS time_series_metrics (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      date TEXT NOT NULL,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      spend REAL NOT NULL DEFAULT 0,
      cpa REAL NOT NULL DEFAULT 0,
      roas REAL NOT NULL DEFAULT 0,
      UNIQUE (userId, date),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS simulation_runs (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      runAt TEXT NOT NULL,
      engineVersion TEXT NOT NULL DEFAULT 'DM-Auction v1.0',
      activeCampaigns INTEGER NOT NULL DEFAULT 0,
      impressionsSimulated INTEGER NOT NULL DEFAULT 0,
      clicksSimulated INTEGER NOT NULL DEFAULT 0,
      conversionsSimulated INTEGER NOT NULL DEFAULT 0,
      virtualSpend REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Completed',
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS simulation_campaign_results (
      id TEXT PRIMARY KEY,
      runId TEXT NOT NULL,
      userId TEXT NOT NULL,
      campaignId TEXT NOT NULL,
      runAt TEXT NOT NULL,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      conversions INTEGER NOT NULL DEFAULT 0,
      virtualSpend REAL NOT NULL DEFAULT 0,
      ctr REAL NOT NULL DEFAULT 0,
      avgCpc REAL NOT NULL DEFAULT 0,
      conversionRate REAL NOT NULL DEFAULT 0,
      roas REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (runId) REFERENCES simulation_runs(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (campaignId) REFERENCES campaigns(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS change_history (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      user TEXT NOT NULL,
      entity TEXT NOT NULL,
      change TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Campaign',
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      actionLabel TEXT NOT NULL DEFAULT 'View',
      actionPath TEXT NOT NULL DEFAULT '/student',
      time TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_modules (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      level TEXT NOT NULL,
      duration TEXT NOT NULL,
      description TEXT NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      moduleId TEXT NOT NULL,
      title TEXT NOT NULL,
      duration TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      sortOrder INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (moduleId) REFERENCES learning_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      userId TEXT NOT NULL,
      lessonId TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completedAt TEXT,
      PRIMARY KEY (userId, lessonId),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (lessonId) REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS practical_exercises (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      module TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      objective TEXT NOT NULL,
      maxScore INTEGER NOT NULL DEFAULT 100,
      questionsJson TEXT NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS exercise_submissions (
      id TEXT PRIMARY KEY,
      exerciseId TEXT NOT NULL,
      userId TEXT NOT NULL,
      answersJson TEXT NOT NULL,
      score INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Completed',
      submittedAt TEXT NOT NULL,
      FOREIGN KEY (exerciseId) REFERENCES practical_exercises(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wallet_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      defaultStartingBalance REAL NOT NULL DEFAULT 10000,
      maxDailyCampaignCap REAL NOT NULL DEFAULT 2500,
      maxSelfServiceTopUp REAL NOT NULL DEFAULT 5000,
      currencySymbol TEXT NOT NULL DEFAULT 'INR',
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS simulation_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      tickIntervalMinutes INTEGER NOT NULL DEFAULT 15,
      marketVolatility REAL NOT NULL DEFAULT 1.15,
      baseConversionRate REAL NOT NULL DEFAULT 4.2,
      qualityScoreWeight REAL NOT NULL DEFAULT 0.65,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platform_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      platformName TEXT NOT NULL DEFAULT 'DM Sim Labs',
      activeTerm TEXT NOT NULL DEFAULT 'Fall 2026',
      allowSelfRegistration INTEGER NOT NULL DEFAULT 1,
      maintenanceBanner INTEGER NOT NULL DEFAULT 0,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'Info'
    );

    CREATE TABLE IF NOT EXISTS system_workers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      queue TEXT NOT NULL,
      cpu TEXT NOT NULL,
      memory TEXT NOT NULL,
      uptime TEXT NOT NULL,
      lastHeartbeat TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Healthy'
    );

    CREATE TABLE IF NOT EXISTS admin_system_series (
      id TEXT PRIMARY KEY,
      time TEXT NOT NULL,
      simulations INTEGER NOT NULL,
      cpu REAL NOT NULL,
      storageGb REAL NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_campaigns_user ON campaigns(userId);
    CREATE INDEX IF NOT EXISTS idx_ads_user ON ads(userId);
    CREATE INDEX IF NOT EXISTS idx_keywords_user ON keywords(userId);
    CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(userId);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId);
    CREATE INDEX IF NOT EXISTS idx_change_history_user ON change_history(userId);
    CREATE INDEX IF NOT EXISTS idx_time_series_user ON time_series_metrics(userId, date);
    CREATE INDEX IF NOT EXISTS idx_sim_runs_user ON simulation_runs(userId);
    CREATE INDEX IF NOT EXISTS idx_sim_campaign_results_campaign_date ON simulation_campaign_results(campaignId, runAt);
    CREATE INDEX IF NOT EXISTS idx_exercise_sub_user ON exercise_submissions(userId);
  
