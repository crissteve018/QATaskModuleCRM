/**
 * Zoho CRM API Service
 * Uses the embedded Widget SDK (ZOHO.CRM.API) to interact with CRM
 * 
 * IMPORTANT: Only operates on the QA_Tasks module (ID: 1018140000047281133)
 */

// Import to ensure ZOHO types are available (types are declared in useZohoUser.ts)
import '../hooks/useZohoUser';

// QA_Tasks module API name - ONLY module we operate on
const QA_TASKS_MODULE = 'QA_Tasks';

export interface QATaskCRMData {
  Name: string; // Required - title field
  Platform?: string;
  Module?: string;
  Priority?: string;
  Task?: string;
  Description?: string;
  // Dependent fields
  Testing_Tasks?: string;
  Automation_Tasks?: string;
  Review_Task?: string;
  Documentation_Task?: string;
  Privacy_Security_Task?: string;
  AI_Task?: string;
  Training_Task?: string;
  Development_Task?: string;
  // Release lookups
  Mac_Release_V?: { id: string };
  Win_Release_Ver?: { id: string };
  // Date fields
  Start_Date?: string;
  End_Date?: string;
  // Common fields
  Feature?: string;
  Comments?: string;
  Relevant_Link?: string;
  Relevant_Attachment?: string;
  Relevant_File?: string;
  // Lookups
  Associated_Workboard?: { id: string };
  Secondary_QA?: { id: string };
  Owner?: { id: string };
  // Work Items (stored as JSON array of titles)
  Work_Items?: string;
  // Mac Issues (stored as JSON array of titles)
  Mac_Issues?: string;
  // Windows Work Items (stored as JSON array of titles) - CRM API name
  Windows_Work_Items?: string;
  // Windows Issues (stored as JSON array of titles) - CRM API name
  Windows_Issues?: string;
  // Status
  Record_Status__s?: 'Available' | 'Draft' | 'Trash';
}

// Track SDK initialization state
let sdkInitialized = false;
let sdkInitPromise: Promise<boolean> | null = null;

/**
 * Check if Zoho CRM SDK is available
 */
export function isZohoSDKAvailable(): boolean {
  return !!(typeof window !== 'undefined' && 
         window.ZOHO && 
         window.ZOHO.CRM && 
         window.ZOHO.CRM.API);
}

/**
 * Initialize the Zoho SDK - must be called before any API operations
 */
export async function initZohoSDK(): Promise<boolean> {
  // Return existing promise if initialization is in progress
  if (sdkInitPromise) {
    return sdkInitPromise;
  }
  
  // Already initialized
  if (sdkInitialized) {
    return true;
  }
  
  sdkInitPromise = (async () => {
    try {
      if (!window.ZOHO?.embeddedApp) {
        console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
        return false;
      }
      
      console.log('[CRM API] Initializing Zoho SDK...');
      await window.ZOHO.embeddedApp.init();
      sdkInitialized = true;
      console.log('[CRM API] Zoho SDK initialized successfully');
      return true;
    } catch (error) {
      console.error('[CRM API] Failed to initialize Zoho SDK:', error);
      return false;
    } finally {
      sdkInitPromise = null;
    }
  })();
  
  return sdkInitPromise;
}

/**
 * Create a new QA Task record in Zoho CRM
 * @param taskData - The task data to insert
 * @returns The created record ID or null on failure
 */
export async function createQATaskInCRM(taskData: QATaskCRMData): Promise<string | null> {
  // Ensure SDK is initialized
  const initialized = await initZohoSDK();
  if (!initialized || !isZohoSDKAvailable()) {
    console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
    return null;
  }

  try {
    // Clean up the data - remove -None- values and null lookups
    const apiData: Record<string, unknown> = {};
    
    // Required field
    apiData.Name = taskData.Name;
    
    // Picklist fields - only include if not -None-
    if (taskData.Platform && taskData.Platform !== '-None-') {
      apiData.Platform = taskData.Platform;
    }
    if (taskData.Module && taskData.Module !== '-None-') {
      apiData.Module = taskData.Module;
    }
    if (taskData.Priority && taskData.Priority !== '-None-') {
      apiData.Priority = taskData.Priority;
    }
    if (taskData.Task && taskData.Task !== '-None-') {
      apiData.Task = taskData.Task;
    }
    
    // Text fields
    if (taskData.Description) {
      apiData.Description = taskData.Description;
    }
    if (taskData.Feature) {
      apiData.Feature = taskData.Feature;
    }
    if (taskData.Comments) {
      apiData.Comments = taskData.Comments;
    }
    if (taskData.Relevant_Link) {
      apiData.Relevant_Link = taskData.Relevant_Link;
    }
    
    // Dependent picklists - only include if not -None-
    if (taskData.Testing_Tasks && taskData.Testing_Tasks !== '-None-') {
      apiData.Testing_Tasks = taskData.Testing_Tasks;
    }
    if (taskData.Automation_Tasks && taskData.Automation_Tasks !== '-None-') {
      apiData.Automation_Tasks = taskData.Automation_Tasks;
    }
    if (taskData.Review_Task && taskData.Review_Task !== '-None-') {
      apiData.Review_Task = taskData.Review_Task;
    }
    if (taskData.Documentation_Task && taskData.Documentation_Task !== '-None-') {
      apiData.Documentation_Task = taskData.Documentation_Task;
    }
    if (taskData.Privacy_Security_Task && taskData.Privacy_Security_Task !== '-None-') {
      apiData.Privacy_Security_Task = taskData.Privacy_Security_Task;
    }
    if (taskData.AI_Task && taskData.AI_Task !== '-None-') {
      apiData.AI_Task = taskData.AI_Task;
    }
    if (taskData.Training_Task && taskData.Training_Task !== '-None-') {
      apiData.Training_Task = taskData.Training_Task;
    }
    if (taskData.Development_Task && taskData.Development_Task !== '-None-') {
      apiData.Development_Task = taskData.Development_Task;
    }
    
    // Date fields
    if (taskData.Start_Date) {
      apiData.Start_Date = taskData.Start_Date;
    }
    if (taskData.End_Date) {
      apiData.End_Date = taskData.End_Date;
    }
    
    // Lookup fields - only include if they have an ID
    if (taskData.Mac_Release_V?.id) {
      apiData.Mac_Release_V = { id: taskData.Mac_Release_V.id };
    }
    if (taskData.Win_Release_Ver?.id) {
      apiData.Win_Release_Ver = { id: taskData.Win_Release_Ver.id };
    }
    if (taskData.Associated_Workboard?.id) {
      apiData.Associated_Workboard = { id: taskData.Associated_Workboard.id };
    }
    if (taskData.Secondary_QA?.id) {
      apiData.Secondary_QA = { id: taskData.Secondary_QA.id };
    }
    
    // Work Items - stored as JSON string in Multi-Line Text field
    if (taskData.Work_Items) {
      apiData.Work_Items = taskData.Work_Items;
    }
    
    // Mac Issues - stored as JSON string in Multi-Line Text field
    if (taskData.Mac_Issues) {
      apiData.Mac_Issues = taskData.Mac_Issues;
    }
    
    // Windows Work Items - stored as JSON string in Multi-Line Text field
    if (taskData.Windows_Work_Items) {
      apiData.Windows_Work_Items = taskData.Windows_Work_Items;
    }
    
    // Windows Issues - stored as JSON string in Multi-Line Text field
    if (taskData.Windows_Issues) {
      apiData.Windows_Issues = taskData.Windows_Issues;
    }
    
    // Record status
    if (taskData.Record_Status__s) {
      apiData.Record_Status__s = taskData.Record_Status__s;
    }

    console.log('[CRM API] Creating QA Task with data:', apiData);

    const response = await window.ZOHO!.CRM.API.insertRecord({
      Entity: QA_TASKS_MODULE,
      APIData: apiData,
      Trigger: ['workflow', 'blueprint']
    });

    console.log('[CRM API] Insert response:', response);

    if (response?.data?.[0]?.code === 'SUCCESS') {
      const recordId = response.data[0].details.id;
      console.log('[CRM API] QA Task created with ID:', recordId);
      return recordId;
    } else {
      console.error('[CRM API] Failed to create QA Task:', response?.data?.[0]?.message);
      return null;
    }
  } catch (error) {
    console.error('[CRM API] Error creating QA Task:', error);
    return null;
  }
}

/**
 * Update an existing QA Task record in Zoho CRM
 * @param recordId - The CRM record ID to update
 * @param taskData - The updated task data
 * @returns True on success, false on failure
 */
export async function updateQATaskInCRM(recordId: string, taskData: Partial<QATaskCRMData>): Promise<boolean> {
  // Ensure SDK is initialized
  const initialized = await initZohoSDK();
  if (!initialized || !isZohoSDKAvailable()) {
    console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
    return false;
  }

  try {
    const apiData: Record<string, unknown> = {
      id: recordId  // ID must be inside APIData for Widget SDK updateRecord
    };
    
    // Only include fields with actual values
    // Skip: undefined, null, empty string, '-None-'
    Object.entries(taskData).forEach(([key, value]) => {
      // Skip empty/null/undefined
      if (value === undefined || value === null || value === '' || value === '-None-') {
        return;
      }
      // For lookup objects, only include if they have an id
      if (typeof value === 'object' && 'id' in value) {
        if (value.id) {
          apiData[key] = { id: value.id };
        }
        return;
      }
      // Include all other values
      apiData[key] = value;
    });

    console.log('[CRM API] Updating QA Task:', recordId);
    console.log('[CRM API] API data:', JSON.stringify(apiData));

    const response = await window.ZOHO!.CRM.API.updateRecord({
      Entity: QA_TASKS_MODULE,
      RecordID: recordId,
      APIData: apiData,
      Trigger: ['workflow', 'blueprint']
    });

    console.log('[CRM API] Update response:', JSON.stringify(response));

    // Check for success
    if (response?.data?.[0]?.code === 'SUCCESS') {
      return true;
    }
    
    // Log detailed error info
    if (response?.data?.[0]) {
      console.error('[CRM API] Update failed:', response.data[0].code, '-', response.data[0].message);
      console.error('[CRM API] Error details:', JSON.stringify(response.data[0].details));
    }
    
    return false;
  } catch (error: unknown) {
    console.error('[CRM API] Error updating QA Task:', error);
    // Try to extract more error details
    if (error && typeof error === 'object') {
      const err = error as Record<string, unknown>;
      if (err.data) console.error('[CRM API] Error data:', JSON.stringify(err.data));
      if (err.message) console.error('[CRM API] Error message:', err.message);
      if (err.response) console.error('[CRM API] Error response:', JSON.stringify(err.response));
    }
    return false;
  }
}

/**
 * Delete a QA Task record from Zoho CRM
 * @param recordId - The CRM record ID to delete
 * @returns True on success, false on failure
 */
export async function deleteQATaskFromCRM(recordId: string): Promise<boolean> {
  // Ensure SDK is initialized
  const initialized = await initZohoSDK();
  if (!initialized || !isZohoSDKAvailable()) {
    console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
    return false;
  }

  try {
    console.log('[CRM API] Deleting QA Task:', recordId);

    const response = await window.ZOHO!.CRM.API.deleteRecord({
      Entity: QA_TASKS_MODULE,
      RecordID: recordId
    });

    console.log('[CRM API] Delete response:', response);

    return response?.data?.[0]?.code === 'SUCCESS';
  } catch (error) {
    console.error('[CRM API] Error deleting QA Task:', error);
    return false;
  }
}

/**
 * Fetch all QA Tasks from Zoho CRM
 * @returns Array of QA Task records or empty array on failure
 */
export async function fetchAllQATasksFromCRM(): Promise<Array<Record<string, unknown>>> {
  // Ensure SDK is initialized
  const initialized = await initZohoSDK();
  if (!initialized || !isZohoSDKAvailable()) {
    console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
    return [];
  }

  try {
    console.log('[CRM API] Fetching all QA Tasks...');
    
    const allRecords: Array<Record<string, unknown>> = [];
    let page = 1;
    let hasMoreRecords = true;
    
    // Fetch all pages of records
    while (hasMoreRecords) {
      const response = await window.ZOHO!.CRM.API.getAllRecords({
        Entity: QA_TASKS_MODULE,
        sort_order: 'desc',
        per_page: 200,
        page: page
      });
      
      console.log(`[CRM API] Fetch page ${page} response:`, response);
      
      if (response?.data && Array.isArray(response.data)) {
        allRecords.push(...response.data);
        hasMoreRecords = response.info?.more_records || false;
        page++;
      } else {
        hasMoreRecords = false;
      }
      
      // Safety limit - don't fetch more than 5 pages (1000 records)
      if (page > 5) {
        console.warn('[CRM API] Reached page limit, stopping fetch');
        break;
      }
    }
    
    console.log(`[CRM API] Fetched ${allRecords.length} QA Tasks`);
    return allRecords;
  } catch (error) {
    console.error('[CRM API] Error fetching QA Tasks:', error);
    return [];
  }
}

/**
 * Fetch all CRM users for Owner assignment
 * @returns Array of users with id, name, and email
 */
export async function fetchCRMUsers(): Promise<Array<{ id: string; name: string; email?: string }>> {
  // Ensure SDK is initialized
  const initialized = await initZohoSDK();
  if (!initialized || !isZohoSDKAvailable()) {
    console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
    return [];
  }

  try {
    console.log('[CRM API] Fetching CRM users...');
    
    const response = await window.ZOHO!.CRM.API.getAllUsers({
      Type: 'AllUsers'
    });
    
    console.log('[CRM API] Users response:', response);
    
    if (response?.users && Array.isArray(response.users)) {
      const users = response.users
        .filter((user: Record<string, unknown>) => user.status === 'active')
        .map((user: Record<string, unknown>) => ({
          id: String(user.id),
          name: String(user.full_name || user.name || 'Unknown'),
          email: user.email ? String(user.email) : undefined
        }));
      console.log(`[CRM API] Found ${users.length} active users`);
      return users;
    }
    
    return [];
  } catch (error) {
    console.error('[CRM API] Error fetching users:', error);
    return [];
  }
}

/**
 * Fetch related work items from a MAC_Releases or Releases record
 * @param entity - 'MAC_Releases' or 'Releases'
 * @param recordId - The release record ID
 * @param relatedList - The related list API name (e.g., 'Assocated_Work_Items' or 'Merged_Dev_Tasks')
 * @returns Array of work item titles
 */
export async function fetchRelatedWorkItems(entity: string, recordId: string, relatedList: string = 'Assocated_Work_Items'): Promise<string[]> {
  // Ensure SDK is initialized
  const initialized = await initZohoSDK();
  if (!initialized || !isZohoSDKAvailable()) {
    console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
    return [];
  }

  try {
    console.log(`[CRM API] Fetching related work items from ${entity}/${recordId} (${relatedList})...`);
    
    const response = await window.ZOHO!.CRM.API.getRelatedRecords({
      Entity: entity,
      RecordID: recordId,
      RelatedList: relatedList,
      per_page: 200
    });
    
    console.log('[CRM API] Related work items response:', response);
    
    if (response?.data && Array.isArray(response.data)) {
      const titles = response.data
        .map((item: Record<string, unknown>) => String(item.Title || item.Name || ''))
        .filter((title) => title.trim() !== '');
      console.log(`[CRM API] Found ${titles.length} work items`);
      return titles;
    }
    
    return [];
  } catch (error) {
    console.error('[CRM API] Error fetching related work items:', error);
    return [];
  }
}

/**
 * Fetch related issues from a MAC_Releases or Releases record
 * @param entity - 'MAC_Releases' or 'Releases'
 * @param recordId - The release record ID
 * @param relatedList - The related list API name (e.g., 'Associated_Issues' or 'Merged_Issues')
 * @returns Array of issue titles
 */
export async function fetchRelatedIssues(entity: string, recordId: string, relatedList: string = 'Associated_Issues'): Promise<string[]> {
  // Ensure SDK is initialized
  const initialized = await initZohoSDK();
  if (!initialized || !isZohoSDKAvailable()) {
    console.warn('[CRM API] Zoho SDK not available - running outside CRM context');
    return [];
  }

  try {
    console.log(`[CRM API] Fetching related issues from ${entity}/${recordId} (${relatedList})...`);
    
    const response = await window.ZOHO!.CRM.API.getRelatedRecords({
      Entity: entity,
      RecordID: recordId,
      RelatedList: relatedList,
      per_page: 200
    });
    
    console.log('[CRM API] Related issues response:', response);
    
    if (response?.data && Array.isArray(response.data)) {
      const titles = response.data
        .map((item: Record<string, unknown>) => String(item.Title || item.Name || ''))
        .filter((title) => title.trim() !== '');
      console.log(`[CRM API] Found ${titles.length} issues`);
      return titles;
    }
    
    return [];
  } catch (error) {
    console.error('[CRM API] Error fetching related issues:', error);
    return [];
  }
}
