import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { useAuth } from './useAuth';
import { useToast } from './useToast';
import { apiRequest } from '../services/apiClient';
import { formatCurrency } from '../utils/formatters';
import {
  INITIAL_CAMPAIGNS,
  INITIAL_CAMPAIGN_GROUPS,
  INITIAL_AD_GROUPS,
  INITIAL_EXPERIMENTS,
} from '../data/mockCampaigns';
import { INITIAL_ADS, INITIAL_ASSETS } from '../data/mockAds';
import {
  INITIAL_KEYWORDS,
  INITIAL_NEGATIVE_KEYWORDS,
  INITIAL_SEARCH_TERMS,
  INITIAL_AUDIENCES,
  DEMOGRAPHICS_DATA,
  LOCATIONS_DATA,
  DEVICES_DATA,
  KEYWORD_PLANNER_IDEAS,
} from '../data/mockTargeting';
import {
  INITIAL_CONVERSION_ACTIONS,
  INITIAL_WALLET,
  INITIAL_TRANSACTIONS,
  TIME_SERIES_PERFORMANCE,
  LEARNING_MODULES,
  PRACTICAL_EXERCISES,
  SIMULATION_HISTORY,
  INITIAL_CHANGE_HISTORY,
} from '../data/mockAnalyticsWalletLearning';
import { INITIAL_NOTIFICATIONS } from '../data/mockUsers';
import { computeCampaignTotals } from '../services/simulationService';

const SimStateContext = createContext(null);

export function SimStateProvider({ children }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [campaigns, setCampaigns] = useState(INITIAL_CAMPAIGNS);
  const [campaignGroups, setCampaignGroups] = useState(INITIAL_CAMPAIGN_GROUPS);
  const [adGroups, setAdGroups] = useState(INITIAL_AD_GROUPS);
  const [experiments, setExperiments] = useState(INITIAL_EXPERIMENTS);
  const [ads, setAds] = useState(INITIAL_ADS);
  const [assets, setAssets] = useState(INITIAL_ASSETS);
  const [keywords, setKeywords] = useState(INITIAL_KEYWORDS);
  const [negativeKeywords, setNegativeKeywords] = useState(INITIAL_NEGATIVE_KEYWORDS);
  const [searchTerms, setSearchTerms] = useState(INITIAL_SEARCH_TERMS);
  const [audiences, setAudiences] = useState(INITIAL_AUDIENCES);
  const [conversionActions, setConversionActions] = useState(INITIAL_CONVERSION_ACTIONS);
  const [wallet, setWallet] = useState(INITIAL_WALLET);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [timeSeriesPerformance, setTimeSeriesPerformance] = useState(TIME_SERIES_PERFORMANCE);
  const [demographics, setDemographics] = useState(DEMOGRAPHICS_DATA);
  const [locations, setLocations] = useState(LOCATIONS_DATA);
  const [devices, setDevices] = useState(DEVICES_DATA);
  const [keywordPlannerIdeas, setKeywordPlannerIdeas] = useState(KEYWORD_PLANNER_IDEAS);
  const [learningModules, setLearningModules] = useState(LEARNING_MODULES);
  const [exercises, setExercises] = useState(PRACTICAL_EXERCISES);
  const [simHistory, setSimHistory] = useState(SIMULATION_HISTORY);
  const [changeHistory, setChangeHistory] = useState(INITIAL_CHANGE_HISTORY);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [dataLoading, setDataLoading] = useState(Boolean(user));
  const [simulationRunning, setSimulationRunning] = useState(false);

  useEffect(() => {
    let active = true;

    if (!user) {
      setDataLoading(false);
      setCampaigns(INITIAL_CAMPAIGNS);
      setCampaignGroups(INITIAL_CAMPAIGN_GROUPS);
      setAdGroups(INITIAL_AD_GROUPS);
      setExperiments(INITIAL_EXPERIMENTS);
      setAds(INITIAL_ADS);
      setAssets(INITIAL_ASSETS);
      setKeywords(INITIAL_KEYWORDS);
      setNegativeKeywords(INITIAL_NEGATIVE_KEYWORDS);
      setSearchTerms(INITIAL_SEARCH_TERMS);
      setAudiences(INITIAL_AUDIENCES);
      setConversionActions(INITIAL_CONVERSION_ACTIONS);
      setWallet(INITIAL_WALLET);
      setTransactions(INITIAL_TRANSACTIONS);
      setTimeSeriesPerformance(TIME_SERIES_PERFORMANCE);
      setDemographics(DEMOGRAPHICS_DATA);
      setLocations(LOCATIONS_DATA);
      setDevices(DEVICES_DATA);
      setKeywordPlannerIdeas(KEYWORD_PLANNER_IDEAS);
      setLearningModules(LEARNING_MODULES);
      setExercises(PRACTICAL_EXERCISES);
      setSimHistory(SIMULATION_HISTORY);
      setChangeHistory(INITIAL_CHANGE_HISTORY);
      setNotifications(INITIAL_NOTIFICATIONS);
      return () => {
        active = false;
      };
    }

    setDataLoading(true);
    const loadItems = (resource) =>
      apiRequest(`/${resource}`).then(({ items }) => items);

    Promise.all([
      apiRequest('/dashboard'),
      apiRequest('/wallet'),
      apiRequest('/analytics'),
      loadItems('campaign-groups'),
      loadItems('ad-groups'),
      loadItems('experiments'),
      loadItems('ads'),
      loadItems('assets'),
      loadItems('keywords'),
      loadItems('negative-keywords'),
      loadItems('search-terms'),
      loadItems('audiences'),
      loadItems('conversion-actions'),
      loadItems('simulation-runs'),
      loadItems('change-history'),
      apiRequest('/learning'),
    ])
      .then(([
        dashboard,
        walletData,
        analytics,
        groups,
        adGroupItems,
        experimentItems,
        adItems,
        assetItems,
        keywordItems,
        negativeKeywordItems,
        searchTermItems,
        audienceItems,
        conversionActionItems,
        simulationRuns,
        changes,
        learning,
      ]) => {
        if (!active) return;
        setDataLoading(false);
        setCampaigns(dashboard.campaigns);
        setWallet(dashboard.wallet);
        setNotifications(dashboard.notifications.map((item) => ({ ...item, read: Boolean(item.read) })));
        setTransactions(walletData.transactions);
        setTimeSeriesPerformance(analytics.timeSeries);
        setDemographics(analytics.demographics);
        setLocations(analytics.locations);
        setDevices(analytics.devices);
        setKeywordPlannerIdeas(analytics.keywordPlannerIdeas);
        setCampaignGroups(groups);
        setAdGroups(adGroupItems);
        setExperiments(experimentItems);
        setAds(adItems);
        setAssets(assetItems);
        setKeywords(keywordItems);
        setNegativeKeywords(negativeKeywordItems);
        setSearchTerms(searchTermItems);
        setAudiences(audienceItems);
        setConversionActions(conversionActionItems);
        setSimHistory(simulationRuns);
        setChangeHistory(changes);
        setLearningModules(learning.modules);
        setExercises(learning.exercises);
      })
      .catch((error) => {
        if (active) {
          setDataLoading(false);
          addToast(`Could not load sample data: ${error.message}`, 'error');
        }
      });

    return () => {
      active = false;
    };
  }, [user?.id, addToast]);

  const walletBalance = useMemo(() => {
    return Number((wallet.totalFundsAdded - wallet.totalExpenditure).toFixed(2));
  }, [wallet]);

  const availableBalance = useMemo(() => {
    return Number(Math.max(0, walletBalance - wallet.reservedForActiveCampaigns).toFixed(2));
  }, [walletBalance, wallet.reservedForActiveCampaigns]);

  const campaignTotals = useMemo(() => computeCampaignTotals(campaigns), [campaigns]);

  const logChange = (entity, change, category = 'Campaign', user = '—') => {
    const entry = {
      id: `chg-${Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      user,
      entity,
      change,
      category,
    };
    setChangeHistory((prev) => [entry, ...prev]);
  };

  const createResource = async (resource, payload, setItems, label) => {
    try {
      const { item } = await apiRequest(`/${resource}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setItems((prev) => [item, ...prev]);
      return item;
    } catch (error) {
      addToast(`Could not save ${label}: ${error.message}`, 'error');
      return null;
    }
  };

  const updateResource = async (resource, id, payload, setItems, label) => {
    try {
      const { item } = await apiRequest(`/${resource}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setItems((prev) => prev.map((row) => row.id === id ? item : row));
      return item;
    } catch (error) {
      addToast(`Could not update ${label}: ${error.message}`, 'error');
      return null;
    }
  };

  const addCampaignGroup = (payload) =>
    createResource('campaign-groups', payload, setCampaignGroups, 'campaign group');

  const addAdGroup = (payload) =>
    createResource('ad-groups', {
      ...payload,
      campaignId: payload.campaignId || null,
    }, setAdGroups, 'ad group');

  const updateAdGroup = (id, payload) =>
    updateResource('ad-groups', id, payload, setAdGroups, 'ad group');

  const addKeyword = (payload) => {
    const campaign = campaigns.find((item) =>
      payload.campaignId ? item.id === payload.campaignId : item.name === payload.campaign
    ) || campaigns[0];
    const qualityScore = Number.isFinite(Number(payload.qualityScore))
      ? Number(payload.qualityScore)
      : null;
    return createResource('keywords', {
      keyword: payload.keyword,
      campaignId: campaign?.id || null,
      campaign: campaign?.name || payload.campaign || '—',
      matchType: payload.matchType || 'Phrase',
      maxCpc: Number(payload.maxCpc) || 0,
      qualityScore,
      status: payload.status || 'Active',
    }, setKeywords, 'keyword');
  };

  const addNegativeKeyword = (payload) =>
    createResource('negative-keywords', {
      ...payload,
      addedOn: payload.addedOn || new Date().toISOString().slice(0, 10),
    }, setNegativeKeywords, 'negative keyword');

  const addAudience = (payload) =>
    createResource('audiences', payload, setAudiences, 'audience segment');

  const addAsset = (payload) =>
    createResource('assets', payload, setAssets, 'asset');

  const addExperiment = (payload) => {
    const campaign = campaigns.find((item) => item.name === payload.baseCampaign);
    return createResource('experiments', {
      ...payload,
      campaignId: campaign?.id || null,
    }, setExperiments, 'experiment');
  };

  const addConversionAction = (payload) =>
    createResource('conversion-actions', payload, setConversionActions, 'conversion action');

  const updateSearchTerm = (id, payload) =>
    updateResource('search-terms', id, payload, setSearchTerms, 'search term');

  const removeSearchTerm = async (id) => {
    try {
      await apiRequest(`/search-terms/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setSearchTerms((prev) => prev.filter((item) => item.id !== id));
      return true;
    } catch (error) {
      addToast(`Could not remove search term: ${error.message}`, 'error');
      return false;
    }
  };

  const addCampaign = async (newCampaign) => {
    try {
      const { item } = await apiRequest('/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          name: newCampaign.name,
          campaignGroup: newCampaign.group || '',
          objective: newCampaign.objective,
          type: newCampaign.type,
          targetAudience: newCampaign.targetAudience || '',
          locationsJson: newCampaign.locations || [],
          keywordsJson: newCampaign.keywords || [],
          dailyBudget: Number(newCampaign.dailyBudget),
          totalBudget: Number(newCampaign.totalBudget),
          biddingStrategy: newCampaign.biddingStrategy || '',
          status: newCampaign.status || 'Draft',
          startDate: newCampaign.startDate || '',
          endDate: newCampaign.endDate || '',
        }),
      });
      setCampaigns((prev) => [item, ...prev]);
      logChange(item.name, `Created ${item.type} campaign (${item.status})`, 'Campaign');
      return item;
    } catch (error) {
      addToast(`Could not create campaign: ${error.message}`, 'error');
      return null;
    }
  };

  const updateCampaign = async (id, updates) => {
    const current = campaigns.find((campaign) => campaign.id === id);
    if (!current) return null;
    const body = { ...updates };
    if (Object.hasOwn(body, 'group')) {
      body.campaignGroup = body.group;
      delete body.group;
    }
    if (Object.hasOwn(body, 'locations')) {
      body.locationsJson = body.locations;
      delete body.locations;
    }
    if (Object.hasOwn(body, 'keywords')) {
      body.keywordsJson = body.keywords;
      delete body.keywords;
    }
    try {
      const { item } = await apiRequest(`/campaigns/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setCampaigns((prev) => prev.map((campaign) => campaign.id === id ? item : campaign));
      if (updates.status && updates.status !== current.status) {
        logChange(current.name, `Changed status from ${current.status} to ${updates.status}`, 'Status');
      } else {
        logChange(current.name, 'Updated campaign configuration / budget', 'Campaign');
      }
      return item;
    } catch (error) {
      addToast(`Could not update campaign: ${error.message}`, 'error');
      return null;
    }
  };

  const toggleCampaignStatus = async (id) => {
    const target = campaigns.find((c) => c.id === id);
    if (!target) return null;
    const nextStatus = target.status === 'Active' ? 'Paused' : 'Active';
    const updated = await updateCampaign(id, { status: nextStatus });
    return updated ? nextStatus : null;
  };

  const addAd = async (adPayload) => {
    const campaign = campaigns.find((item) =>
      adPayload.campaignId ? item.id === adPayload.campaignId : item.name === adPayload.campaignName
    );
    if (!campaign) {
      addToast('Select a campaign before saving this advertisement.', 'error');
      return null;
    }
    try {
      const { item } = await apiRequest('/ads', {
        method: 'POST',
        body: JSON.stringify({
          ...adPayload,
          campaignId: campaign.id,
          campaignName: campaign.name,
          imageUrl: String(adPayload.imageUrl || '').startsWith('blob:') ? '' : adPayload.imageUrl || '',
        }),
      });
      setAds((prev) => [item, ...prev]);
      logChange(item.name, `Created ${item.type} creative`, 'Creative');
      return item;
    } catch (error) {
      addToast(`Could not create advertisement: ${error.message}`, 'error');
      return null;
    }
  };

  const addVirtualFunds = async (amount, note = '') => {
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) return false;
    try {
      const response = await apiRequest('/wallet/grant', {
        method: 'POST',
        body: JSON.stringify({ amount: val, note }),
      });
      const walletData = await apiRequest('/wallet');
      setWallet(response.wallet);
      setTransactions(walletData.transactions);
      return true;
    } catch (error) {
      addToast(`Could not add virtual credits: ${error.message}`, 'error');
      return false;
    }
  };

  const runSimulationStep = async () => {
    if (simulationRunning || dataLoading) return null;
    setSimulationRunning(true);
    try {
      const result = await apiRequest('/simulation/tick', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setCampaigns(result.campaigns);
      setWallet(result.wallet);
      setTransactions(result.transactions);
      setTimeSeriesPerformance(result.timeSeries);
      setAds(result.ads);
      setKeywords(result.keywords);
      setAdGroups(result.adGroups);
      setConversionActions(result.conversionActions);
      setChangeHistory(result.changeHistory);
      setSimHistory((prev) => [result.run, ...prev.filter((item) => item.id !== result.run.id)]);
      addToast(
        `Simulation completed: ${result.run.impressionsSimulated.toLocaleString()} impressions, ${result.run.clicksSimulated.toLocaleString()} clicks, ${result.run.conversionsSimulated.toLocaleString()} conversions, and ${formatCurrency(result.run.virtualSpend)} spend.`,
        'success',
      );
      return result;
    } catch (error) {
      addToast(`Simulation could not run: ${error.message}`, 'error');
      return null;
    } finally {
      setSimulationRunning(false);
    }
  };

  const toggleLessonComplete = async (moduleId, lessonId) => {
    const lesson = learningModules.find((module) => module.id === moduleId)
      ?.lessons.find((item) => item.id === lessonId);
    if (!lesson) return false;
    try {
      await apiRequest(`/learning/lessons/${encodeURIComponent(lessonId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !lesson.completed }),
      });
      setLearningModules((prev) =>
        prev.map((module) => module.id !== moduleId ? module : {
          ...module,
          lessons: module.lessons.map((item) =>
            item.id === lessonId ? { ...item, completed: !lesson.completed } : item
          ),
        })
      );
      return true;
    } catch (error) {
      addToast(`Could not update lesson progress: ${error.message}`, 'error');
      return false;
    }
  };

  const submitExercise = async (exerciseId, answers) => {
    try {
      const result = await apiRequest(`/learning/exercises/${encodeURIComponent(exerciseId)}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setExercises((prev) =>
        prev.map((exercise) =>
          exercise.id === exerciseId ? { ...exercise, score: result.score, status: result.status } : exercise
        )
      );
      return result;
    } catch (error) {
      addToast(`Could not submit exercise: ${error.message}`, 'error');
      return null;
    }
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <SimStateContext.Provider
      value={{
        campaigns,
        setCampaigns,
        campaignGroups,
        setCampaignGroups,
        addCampaignGroup,
        adGroups,
        setAdGroups,
        addAdGroup,
        updateAdGroup,
        experiments,
        setExperiments,
        ads,
        setAds,
        assets,
        setAssets,
        keywords,
        setKeywords,
        negativeKeywords,
        setNegativeKeywords,
        addNegativeKeyword,
        searchTerms,
        setSearchTerms,
        audiences,
        setAudiences,
        addAudience,
        addKeyword,
        updateSearchTerm,
        removeSearchTerm,
        addAsset,
        addExperiment,
        conversionActions,
        setConversionActions,
        addConversionAction,
        wallet,
        setWallet,
        walletBalance,
        availableBalance,
        transactions,
        timeSeriesPerformance,
        demographics,
        locations,
        devices,
        keywordPlannerIdeas,
        learningModules,
        toggleLessonComplete,
        exercises,
        submitExercise,
        simHistory,
        setSimHistory,
        changeHistory,
        logChange,
        notifications,
        dataLoading,
        simulationRunning,
        markNotificationRead,
        markAllNotificationsRead,
        campaignTotals,
        addCampaign,
        updateCampaign,
        toggleCampaignStatus,
        addAd,
        addVirtualFunds,
        runSimulationStep,
      }}
    >
      {children}
    </SimStateContext.Provider>
  );
}

export function useSimState() {
  const ctx = useContext(SimStateContext);
  if (!ctx) throw new Error('useSimState must be used within SimStateProvider');
  return ctx;
}
