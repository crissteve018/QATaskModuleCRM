import { QATask } from '../types/QATask';

// Mock tasks for local development (when CRM SDK is not available)
export const mockTasks: QATask[] = [
  {
    id: 'mock-1',
    Name: 'Test API Integration',
    Description: 'Test the new API integration for attachments',
    Platform: 'Mac',
    Module: 'Mail',
    Priority: 'High',
    Task: 'Testing',
    Testing_Tasks: 'Internal Build',
    status: 'in-progress',
    Record_Status__s: 'Available',
    Owner: { name: 'Steve Fernando', id: 'mock-owner-1' },
    Created_Time: new Date().toISOString(),
    Associated_Workboard: { name: 'API Integration Q2', id: 'mock-wb-1' }
  },
  {
    id: 'mock-2',
    Name: 'Review Code Changes',
    Description: 'Review PR #1234 for performance improvements',
    Platform: 'Windows',
    Module: 'Calendar',
    Priority: 'Medium',
    Task: 'Reviews',
    Review_Task: 'UC Review',
    status: 'yet-to-start',
    Record_Status__s: 'Available',
    Owner: { name: 'Steve Fernando', id: 'mock-owner-1' },
    Created_Time: new Date().toISOString(),
  },
  {
    id: 'mock-3',
    Name: 'Document New Features',
    Description: 'Write documentation for the new widget features',
    Platform: 'Mac',
    Module: 'Mail',
    Priority: 'Low',
    Task: 'Documentation',
    Documentation_Task: 'Feature Analysis Doc',
    status: 'completed',
    Record_Status__s: 'Available',
    Owner: { name: 'Steve Fernando', id: 'mock-owner-1' },
    Created_Time: new Date().toISOString(),
  }
];

// Helper functions
export function getTasksByStatus(tasks: QATask[], status: string): QATask[] {
  return tasks.filter(task => task.status === status);
}

export function filterTasks(tasks: QATask[], filters: Record<string, string>): QATask[] {
  return tasks.filter(task => {
    if (filters.owner && filters.owner !== 'all' && task.Owner?.name !== filters.owner) return false;
    if (filters.platform && filters.platform !== 'all' && task.Platform !== filters.platform) return false;
    if (filters.module && filters.module !== 'all' && task.Module !== filters.module) return false;
    if (filters.priority && filters.priority !== 'all' && task.Priority !== filters.priority) return false;
    if (filters.status && filters.status !== 'all' && task.status !== filters.status) return false;
    if (filters.task && filters.task !== 'all' && task.Task !== filters.task) return false;
    if (filters.search && !task.Name.toLowerCase().includes(filters.search.toLowerCase())) return false;
    return true;
  });
}

export function getStats(tasks: QATask[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return {
    total: tasks.length,
    yetToStart: tasks.filter(t => t.status === 'yet-to-start').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    onHold: tasks.filter(t => t.status === 'on-hold').length,
    done: tasks.filter(t => t.status === 'completed').length,
    highPriority: tasks.filter(t => t.Priority === 'High').length,
    highInProgress: tasks.filter(t => t.Priority === 'High' && t.status === 'in-progress').length,
    highOnHold: tasks.filter(t => t.Priority === 'High' && t.status === 'on-hold').length,
    highOverdue: tasks.filter(t => {
      if (t.Priority !== 'High' || t.status === 'completed') return false;
      if (!t.End_Date) return false;
      const endDate = new Date(t.End_Date);
      return endDate < today;
    }).length
  };
}

// Workboard Module Data (Backlogs module)
export interface WorkboardItem {
  id: string;
  name: string;
  description?: string;
  module?: string | null;
}

// Mock workboard items - empty, will be populated from CRM API
const mockWorkboardItems: WorkboardItem[] = [];

// Catalyst function base URL - update this after deploying the function
// Catalyst function URL - use full URL for CRM widget, relative for Slate
const CATALYST_FUNCTION_URL = 'https://trident-qa-tasks-60073202098.development.catalystserverless.in/server/workboard_api';

// Release Item interface (for Mac Releases and Win Releases)
export interface ReleaseItem {
  id: string;
  name: string;
}

// Mock release items - empty, will be populated from CRM API
const mockMacReleases: ReleaseItem[] = [];
const mockWinReleases: ReleaseItem[] = [];

/**
 * Generic fetch function for CRM modules via Catalyst API
 */
async function fetchFromCRMModule<T>(moduleName: string, searchQuery: string, mockData: T[]): Promise<T[]> {
  const isZohoEnv = window.location.hostname.includes('zoho') || 
                    window.location.hostname.includes('catalystserverless') || 
                    window.location.hostname.includes('onslate.in');

  if (isZohoEnv) {
    try {
      const params = new URLSearchParams({ module: moduleName });
      if (searchQuery.trim()) {
        params.set('q', searchQuery);
      }
      
      const url = `${CATALYST_FUNCTION_URL}?${params.toString()}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
      
      console.warn(`${moduleName} API returned unexpected format:`, data);
      return [];
    } catch (error) {
      console.error(`Failed to fetch from ${moduleName}, using mock data:`, error);
    }
  }

  // Local development or API failure: use mock data
  await new Promise(resolve => setTimeout(resolve, 300));
  
  if (!searchQuery.trim()) {
    return mockData;
  }
  
  const query = searchQuery.toLowerCase();
  return mockData.filter((item: any) => 
    item.name?.toLowerCase().includes(query)
  );
}

/**
 * Fetch workboard items from Catalyst function (with mock fallback)
 * 
 * In production (CRM widget or Catalyst):
 *   - Calls the workboard_api function which fetches from Zoho CRM
 * 
 * In development (localhost):
 *   - Falls back to mock data
 */
export async function fetchWorkboardItems(searchQuery: string): Promise<WorkboardItem[]> {
  return fetchFromCRMModule('Backlogs', searchQuery, mockWorkboardItems);
}

/**
 * Fetch Mac Releases from MAC_Releases module
 */
export async function fetchMacReleases(searchQuery: string): Promise<ReleaseItem[]> {
  return fetchFromCRMModule('MAC_Releases', searchQuery, mockMacReleases);
}

/**
 * Fetch Windows Releases from Releases module
 */
export async function fetchWinReleases(searchQuery: string): Promise<ReleaseItem[]> {
  return fetchFromCRMModule('Releases', searchQuery, mockWinReleases);
}
