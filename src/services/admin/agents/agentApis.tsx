/* eslint-disable @typescript-eslint/no-explicit-any */
import { API } from "../../../config";
import { OverviewSummaryResponse } from "../overview/types";

import { AgentResponse } from "./types";

import { buildQuery } from "@/utils/functions/queryBuilder";

export const agentApis = {
  // get agents
  getAgents: async (params: any) => {
    const response = await API.get<AgentResponse>(
      `/api/business/agents?businessCode=${params.businessCode}&pageSize=${params.pageSize}&pageNumber=${params.pageNumber}&businessCode=${params.businessCode}`
    );
    return response.data;
  },

  // create agent with params and payloads
  createAgent: async (params: any, payloads: any) => {
    const response = await API.post(
      `/api/business/register?userType=Agent&roleName=Agent&businessCode=${params.businessCode}&subAccountType=Agent&env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },
  // assign agent to signage
  assignAgent: async (params: any) => {
    const response = await API.post(
      `/api/business/assign-agent?agentId=${params.agentId}&cooperativeId=${params.cooperativeId}`
    );
    return response.data;
  },

  getOverviewSummary: async (params: {
    businessCode: string;
    organizationCode?: string;
    userId?: string;
  }) => {
    const query = buildQuery(params);

    const response = await API.get<OverviewSummaryResponse>(
      `api/business/agent/users/summary?${query}`
    );

    return response.data;
  },

  subscriptionByAgentForDistribution: async (params: {
    businessCode: string;
    env: string;
  }) => {
    const response = await API.get(
      `/api/InputFinancingManagement/paidsubscription-interests-byagent?businessCode=${params.businessCode}&env=${params.env}`
    );
    return response.data;
  },
  updateUserProfile: async (params: any, payloads: any) => {
    const response = await API.post(
      `api/Business/update-user-profile?UserId=${params.userId}&Env=${params.env}`,
      {
        ...payloads,
      }
    );
    return response.data;
  },

  assignSupervisor: async (params: any) => {
    const response = await API.post(
      `/api/business/assign-supervisor?agentId=${params.agentId}&supervisorId=${params.supervisorId}`
    );
    return response.data;
  },

  getLeaderboard: async (_params: any) => {
    // Mock leaderboard with top 5 agents
    return {
      data: [
        { name: "Agent A (North Hub)", points: 1250, rank: 1 },
        { name: "Agent B (Lagos Hub)", points: 1120, rank: 2 },
        { name: "Agent C (Abuja Hub)", points: 950, rank: 3 },
        { name: "Agent D (Kaduna Hub)", points: 870, rank: 4 },
        { name: "Agent E (Benue Hub)", points: 780, rank: 5 },
      ],
    };
  },

  getPerformanceTrend: async (_params: any) => {
    // Mock performance trend for 4 weeks
    return {
      data: [
        { week: "Week 1", points: 150 },
        { week: "Week 2", points: 200 },
        { week: "Week 3", points: 270 },
        { week: "Week 4", points: 310 },
      ],
    };
  },
};

export default agentApis;
