// QA Task Types matching Zoho CRM QA_Tasks module
export interface QATask {
  id: string;
  Name: string; // Title
  Description?: string;
  Platform: 'Mac' | 'Windows' | 'Common' | '-None-';
  Module: 'Mail' | 'Streams' | 'Calendar' | 'Cliq' | 'Tasks' | 'Notes' | 'Contact' | 'General' | 'Settings' | 'NA' | '-None-';
  Priority: 'High' | 'Medium' | 'Low' | '-None-';
  Task: 'Testing' | 'Automation' | 'Case Preparation' | 'Reviews' | 'Documentation' | 'Privacy and Security' | 'AI Related' | 'Training' | 'Development' | '-None-';
  
  // DEPENDENT FIELDS - Shown based on Task selection
  // When Task = Testing
  Testing_Tasks?: 'Internal Build' | 'PR Build - Feature' | 'PR Build - Issues' | 'PR Build' | 'mProxy' | 'Debug Build' | 'Hotfix Build' | '-None-';
  Build_number?: number;
  
  // When Task = Automation
  Automation_Tasks?: 'Automation Case Prep & Review' | 'Code Generation and Review' | 'Other' | '-None-';
  
  // When Task = Reviews
  Review_Task?: 'UC Review' | 'TC Review' | 'Feature Analysis Doc Review' | 'Learn Doc Review' | 'DPIA Review' | 'Other Privacy Doc Review' | '-None-';
  
  // When Task = Documentation
  Documentation_Task?: 'Feature Analysis Doc' | 'Knowledge Transfer Doc' | 'Learn Doc' | 'CART Related' | '-None-';
  
  // When Task = Privacy and Security
  Privacy_Security_Task?: 'Security Audit' | 'DPIA Doc Prep' | 'DPIA Doc Review' | 'Privacy Doc Prep' | 'Privacy Doc Review' | 'Device Audit' | '-None-';
  
  // When Task = AI Related
  AI_Task?: 'AI Tool Creation' | 'AI Doc Prep' | '-None-';
  
  // When Task = Training
  Training_Task?: 'Resource Training' | 'KT' | '-None-';
  
  // When Task = Development
  Development_Task?: 'Bug Fix' | 'Feature Development' | 'Enhancements' | '-None-';
  
  // Platform-specific release fields (lookup references to MAC_Releases and Releases modules)
  Mac_Release_V?: { name: string; id: string } | null;
  Win_Release_Ver?: { name: string; id: string } | null;
  
  // Date fields (for Automation tasks)
  Start_Date?: string;
  End_Date?: string;
  
  // Common fields
  Feature?: string; // Required if not in workboard
  Comments?: string;
  Relevant_Link?: string; // General link field
  Relevant_Attachment?: string; // Image attachment URL
  Relevant_File?: string; // File attachment URL
  Associated_Workboard?: { name: string; id: string }; // Lookup to Backlogs
  Secondary_QA?: { name: string; id: string }; // Lookup to Members
  Work_Items?: string[]; // Selected work item titles from Mac Release
  Mac_Issues?: string[]; // Selected issues from Mac Release
  Win_Work_Items?: string[]; // Selected work item titles from Windows Release
  Win_Issues?: string[]; // Selected issues from Windows Release
  
  // System fields
  Record_Status__s: 'Available' | 'Draft' | 'Trash';
  Owner?: {
    name: string;
    id: string;
  };
  Created_Time?: string;
  Modified_Time?: string;
  
  // UI-specific status for Kanban
  status: 'yet-to-start' | 'in-progress' | 'on-hold' | 'completed';
}

export type ViewMode = 'kanban' | 'list';

export interface FilterState {
  platform: string;
  module: string;
  priority: string;
  task: string;
  search: string;
}

export const PLATFORMS = ['Mac', 'Windows', 'Common'] as const;
export const MODULES = ['Mail', 'Streams', 'Calendar', 'Cliq', 'Task', 'Notes', 'Contact', 'General', 'Settings', 'NA'] as const;
export const PRIORITIES = ['High', 'Medium', 'Low'] as const;
export const TASK_TYPES = ['Testing', 'Automation', 'Case Preparation', 'Reviews', 'Documentation', 'Privacy and Security', 'AI Related', 'Training', 'Development'] as const;
export const TESTING_TASKS = ['Internal Build', 'PR Build - Feature', 'PR Build - Issues', 'mProxy', 'Debug Build', 'Hotfix Build'] as const;
export const AUTOMATION_TASKS = ['Automation Case Prep & Review', 'Code Generation and Review', 'Other'] as const;
export const REVIEW_TASKS = ['UC Review', 'TC Review', 'Feature Analysis Doc Review', 'Learn Doc Review', 'DPIA Review', 'Other Privacy Doc Review'] as const;
export const DOCUMENTATION_TASKS = ['Feature Analysis Doc', 'Knowledge Transfer Doc', 'Learn Doc', 'CART Related'] as const;
export const PRIVACY_SECURITY_TASKS = ['Security Audit', 'DPIA Doc Prep', 'DPIA Doc Review', 'Privacy Doc Prep', 'Privacy Doc Review', 'Device Audit'] as const;
export const AI_TASKS = ['AI Tool Creation', 'AI Doc Prep'] as const;
export const TRAINING_TASKS = ['Resource Training', 'KT'] as const;
export const DEVELOPMENT_TASKS = ['Bug Fix', 'Feature Development', 'Enhancements'] as const;
export const STATUSES = ['yet-to-start', 'in-progress', 'on-hold', 'completed'] as const;

export const STATUS_LABELS: Record<string, string> = {
  'yet-to-start': 'Yet to start',
  'in-progress': 'In Progress',
  'on-hold': 'On Hold',
  'completed': 'Completed'
};
