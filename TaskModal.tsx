import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Link as LinkIcon, User, Upload, Image, Paperclip, Calendar, Layout, Tag, AlertTriangle, CheckSquare, Square, Loader2 } from 'lucide-react';
import { QATask, PLATFORMS, MODULES, PRIORITIES, TASK_TYPES, TESTING_TASKS, AUTOMATION_TASKS, REVIEW_TASKS, DOCUMENTATION_TASKS, PRIVACY_SECURITY_TASKS, AI_TASKS, TRAINING_TASKS, DEVELOPMENT_TASKS, STATUSES, STATUS_LABELS } from '../types/QATask';
import { useZohoUser } from '../hooks/useZohoUser';
import LookupField from './LookupField';
import { fetchWorkboardItems, fetchMacReleases, fetchWinReleases, WorkboardItem, ReleaseItem } from '../data/mockData';
import { fetchCRMUsers, fetchRelatedWorkItems, fetchRelatedIssues } from '../services/crmApi';

const SHOW_ISSUE_FIELDS = import.meta.env.VITE_SHOW_ISSUE_FIELDS === 'true';

interface TaskModalProps {
  task: QATask | null;
  onClose: () => void;
  onSave: (task: Omit<QATask, 'id'>) => void;
}

export default function TaskModal({ task, onClose, onSave }: TaskModalProps) {
  // Get current logged-in user from Zoho CRM
  const { user: currentUser, loading: userLoading } = useZohoUser();

  const [formData, setFormData] = useState({
    Name: '',
    Description: '',
    Platform: '-None-' as QATask['Platform'],
    Module: '-None-' as QATask['Module'],
    Priority: '-None-' as QATask['Priority'],
    Task: '-None-' as QATask['Task'],
    // Dependent fields
    Testing_Tasks: '-None-' as QATask['Testing_Tasks'],
    Build_number: undefined as number | undefined,
    Automation_Tasks: '-None-' as QATask['Automation_Tasks'],
    Review_Task: '-None-' as QATask['Review_Task'],
    Documentation_Task: '-None-' as QATask['Documentation_Task'],
    Privacy_Security_Task: '-None-' as QATask['Privacy_Security_Task'],
    AI_Task: '-None-' as QATask['AI_Task'],
    Training_Task: '-None-' as QATask['Training_Task'],
    Development_Task: '-None-' as QATask['Development_Task'],
    // Release fields (now lookup objects)
    Mac_Release_V: null as { name: string; id: string } | null,
    Win_Release_Ver: null as { name: string; id: string } | null,
    // Date fields (for Automation)
    Start_Date: '',
    End_Date: '',
    // Common fields
    Feature: '',
    Comments: '',
    Relevant_Link: '',
    Relevant_Attachment: '',
    Relevant_File: '',
    Associated_Workboard: null as { name: string; id: string } | null,
    Owner: null as { name: string; id: string } | null,
    Work_Items: [] as string[],
    Mac_Issues: [] as string[],
    Win_Work_Items: [] as string[],
    Win_Issues: [] as string[],
    status: 'yet-to-start' as QATask['status'],
    Record_Status__s: 'Available' as QATask['Record_Status__s']
  });

  // File upload states
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [regularFile, setRegularFile] = useState<File | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  
  // Mac Work items state (for Mac Work Items dropdown)
  const [workItemOptions, setWorkItemOptions] = useState<string[]>([]);
  const [workItemsLoading, setWorkItemsLoading] = useState(false);
  const [showWorkItemsDropdown, setShowWorkItemsDropdown] = useState(false);
  
  // Mac Issues state (for Mac Issues dropdown)
  const [issueOptions, setIssueOptions] = useState<string[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(false);
  const [showIssuesDropdown, setShowIssuesDropdown] = useState(false);
  
  // Win Work items state (for Win Work Items dropdown)
  const [winWorkItemOptions, setWinWorkItemOptions] = useState<string[]>([]);
  const [winWorkItemsLoading, setWinWorkItemsLoading] = useState(false);
  const [showWinWorkItemsDropdown, setShowWinWorkItemsDropdown] = useState(false);
  
  // Win Issues state (for Win Issues dropdown)
  const [winIssueOptions, setWinIssueOptions] = useState<string[]>([]);
  const [winIssuesLoading, setWinIssuesLoading] = useState(false);
  const [showWinIssuesDropdown, setShowWinIssuesDropdown] = useState(false);

  const isReleaseBuild = (value: string | number | undefined) =>
    value === 'PR Build - Feature' ||
    value === 'PR Build - Issues' ||
    value === 'PR Build' || // legacy value in existing records
    value === 'Hotfix Build';

  const showsWorkItemsForBuild = (value: string | number | undefined) =>
    value === 'PR Build - Feature' ||
    value === 'PR Build' || // legacy value in existing records
    value === 'Hotfix Build';

  useEffect(() => {
    if (task) {
      setFormData({
        Name: task.Name,
        Description: task.Description || '',
        Platform: task.Platform,
        Module: task.Module,
        Priority: task.Priority,
        Task: task.Task,
        Testing_Tasks: task.Testing_Tasks || '-None-',
        Build_number: task.Build_number,
        Automation_Tasks: task.Automation_Tasks || '-None-',
        Review_Task: task.Review_Task || '-None-',
        Documentation_Task: task.Documentation_Task || '-None-',
        Privacy_Security_Task: task.Privacy_Security_Task || '-None-',
        AI_Task: task.AI_Task || '-None-',
        Training_Task: task.Training_Task || '-None-',
        Development_Task: task.Development_Task || '-None-',
        // Handle release fields as lookup objects
        Mac_Release_V: typeof task.Mac_Release_V === 'object' ? task.Mac_Release_V : 
          (task.Mac_Release_V ? { name: task.Mac_Release_V, id: '' } : null),
        Win_Release_Ver: typeof task.Win_Release_Ver === 'object' ? task.Win_Release_Ver : 
          (task.Win_Release_Ver ? { name: task.Win_Release_Ver, id: '' } : null),
        Start_Date: task.Start_Date || '',
        End_Date: task.End_Date || '',
        Feature: task.Feature || '',
        Comments: task.Comments || '',
        Relevant_Link: task.Relevant_Link || '',
        Relevant_Attachment: task.Relevant_Attachment || '',
        Relevant_File: task.Relevant_File || '',
        Associated_Workboard: task.Associated_Workboard || null,
        Owner: task.Owner || null,
        Work_Items: task.Work_Items || [],
        Mac_Issues: task.Mac_Issues || [],
        Win_Work_Items: task.Win_Work_Items || [],
        Win_Issues: task.Win_Issues || [],
        status: task.status,
        Record_Status__s: task.Record_Status__s
      });
    }
  }, [task]);

  // Memoized fetch function for workboard lookup
  const handleFetchWorkboards = useCallback(async (query: string): Promise<WorkboardItem[]> => {
    return await fetchWorkboardItems(query);
  }, []);

  // Memoized fetch functions for release lookups
  const handleFetchMacReleases = useCallback(async (query: string): Promise<ReleaseItem[]> => {
    return await fetchMacReleases(query);
  }, []);

  const handleFetchWinReleases = useCallback(async (query: string): Promise<ReleaseItem[]> => {
    return await fetchWinReleases(query);
  }, []);

  // Memoized fetch function for users lookup
  const handleFetchUsers = useCallback(async (): Promise<Array<{ id: string; name: string; description?: string }>> => {
    const users = await fetchCRMUsers();
    return users.map(u => ({
      id: u.id,
      name: u.name,
      description: u.email
    }));
  }, []);

  // Set default Owner to current user for new tasks
  useEffect(() => {
    if (!task && currentUser && !userLoading && !formData.Owner) {
      setFormData(prev => ({
        ...prev,
        Owner: { name: currentUser.name, id: currentUser.memberId || currentUser.id || '' }
      }));
    }
  }, [task, currentUser, userLoading, formData.Owner]);

  // Fetch Mac Work Items when Mac Release is selected
  useEffect(() => {
    async function loadMacWorkItems() {
      if (formData.Mac_Release_V?.id) {
        setWorkItemsLoading(true);
        try {
          const items = await fetchRelatedWorkItems('MAC_Releases', formData.Mac_Release_V.id, 'Assocated_Work_Items');
          setWorkItemOptions(items);
        } catch (error) {
          console.error('Failed to fetch Mac work items:', error);
          setWorkItemOptions([]);
        } finally {
          setWorkItemsLoading(false);
        }
      } else {
        setWorkItemOptions([]);
        // Don't clear Work_Items here - only clear when user explicitly removes release
      }
    }
    loadMacWorkItems();
  }, [formData.Mac_Release_V?.id]);

  // Fetch Mac Issues when Mac Release is selected
  useEffect(() => {
    async function loadMacIssues() {
      if (!SHOW_ISSUE_FIELDS) {
        setIssueOptions([]);
        return;
      }
      if (formData.Mac_Release_V?.id) {
        setIssuesLoading(true);
        try {
          const items = await fetchRelatedIssues('MAC_Releases', formData.Mac_Release_V.id, 'Associated_Issues');
          setIssueOptions(items);
        } catch (error) {
          console.error('Failed to fetch Mac issues:', error);
          setIssueOptions([]);
        } finally {
          setIssuesLoading(false);
        }
      } else {
        setIssueOptions([]);
        // Don't clear Mac_Issues here - only clear when user explicitly removes release
      }
    }
    loadMacIssues();
  }, [formData.Mac_Release_V?.id]);

  // Fetch Win Work Items when Windows Release is selected
  useEffect(() => {
    async function loadWinWorkItems() {
      if (formData.Win_Release_Ver?.id) {
        setWinWorkItemsLoading(true);
        try {
          const items = await fetchRelatedWorkItems('Releases', formData.Win_Release_Ver.id, 'Merged_Dev_Tasks');
          setWinWorkItemOptions(items);
        } catch (error) {
          console.error('Failed to fetch Win work items:', error);
          setWinWorkItemOptions([]);
        } finally {
          setWinWorkItemsLoading(false);
        }
      } else {
        setWinWorkItemOptions([]);
        // Don't clear Win_Work_Items here - only clear when user explicitly removes release
      }
    }
    loadWinWorkItems();
  }, [formData.Win_Release_Ver?.id]);

  // Fetch Win Issues when Windows Release is selected
  useEffect(() => {
    async function loadWinIssues() {
      if (!SHOW_ISSUE_FIELDS) {
        setWinIssueOptions([]);
        return;
      }
      if (formData.Win_Release_Ver?.id) {
        setWinIssuesLoading(true);
        try {
          const items = await fetchRelatedIssues('Releases', formData.Win_Release_Ver.id, 'Merged_Issues');
          setWinIssueOptions(items);
        } catch (error) {
          console.error('Failed to fetch Win issues:', error);
          setWinIssueOptions([]);
        } finally {
          setWinIssuesLoading(false);
        }
      } else {
        setWinIssueOptions([]);
        // Don't clear Win_Issues here - only clear when user explicitly removes release
      }
    }
    loadWinIssues();
  }, [formData.Win_Release_Ver?.id]);

  // Toggle Mac Work Item selection
  const toggleWorkItem = (title: string) => {
    setFormData(prev => {
      const current = prev.Work_Items || [];
      if (current.includes(title)) {
        return { ...prev, Work_Items: current.filter(t => t !== title) };
      } else {
        return { ...prev, Work_Items: [...current, title] };
      }
    });
  };

  // Toggle Mac Issue selection
  const toggleIssue = (title: string) => {
    setFormData(prev => {
      const current = prev.Mac_Issues || [];
      if (current.includes(title)) {
        return { ...prev, Mac_Issues: current.filter(t => t !== title) };
      } else {
        return { ...prev, Mac_Issues: [...current, title] };
      }
    });
  };

  // Toggle Win Work Item selection
  const toggleWinWorkItem = (title: string) => {
    setFormData(prev => {
      const current = prev.Win_Work_Items || [];
      if (current.includes(title)) {
        return { ...prev, Win_Work_Items: current.filter(t => t !== title) };
      } else {
        return { ...prev, Win_Work_Items: [...current, title] };
      }
    });
  };

  // Toggle Win Issue selection
  const toggleWinIssue = (title: string) => {
    setFormData(prev => {
      const current = prev.Win_Issues || [];
      if (current.includes(title)) {
        return { ...prev, Win_Issues: current.filter(t => t !== title) };
      } else {
        return { ...prev, Win_Issues: [...current, title] };
      }
    });
  };

  // Validation function - returns array of invalid field IDs
  const validateForm = (): string[] => {
    const errors: string[] = [];
    
    // Core mandatory fields (1-6)
    if (formData.Platform === '-None-') errors.push('field-platform');
    if (formData.Module === '-None-') errors.push('field-module');
    if (formData.Priority === '-None-') errors.push('field-priority');
    if (formData.Task === '-None-') errors.push('field-task');
    if (!formData.Description?.trim()) errors.push('field-description');
    
    // Dependent fields - only mandatory when shown (7-14)
    if (formData.Task === 'Testing' && (formData.Testing_Tasks === '-None-' || !formData.Testing_Tasks)) {
      errors.push('field-testing-tasks');
    }
    if (formData.Task === 'Automation' && (formData.Automation_Tasks === '-None-' || !formData.Automation_Tasks)) {
      errors.push('field-automation-tasks');
    }
    if (formData.Task === 'Reviews' && (formData.Review_Task === '-None-' || !formData.Review_Task)) {
      errors.push('field-review-task');
    }
    if (formData.Task === 'Documentation' && (formData.Documentation_Task === '-None-' || !formData.Documentation_Task)) {
      errors.push('field-documentation-task');
    }
    if (formData.Task === 'Privacy and Security' && (formData.Privacy_Security_Task === '-None-' || !formData.Privacy_Security_Task)) {
      errors.push('field-privacy-security-task');
    }
    if (formData.Task === 'AI Related' && (formData.AI_Task === '-None-' || !formData.AI_Task)) {
      errors.push('field-ai-task');
    }
    if (formData.Task === 'Training' && (formData.Training_Task === '-None-' || !formData.Training_Task)) {
      errors.push('field-training-task');
    }
    if (formData.Task === 'Development' && (formData.Development_Task === '-None-' || !formData.Development_Task)) {
      errors.push('field-development-task');
    }
    
    // Release fields - mandatory when shown (15-16)
    if (showMacRelease && !formData.Mac_Release_V) {
      errors.push('field-mac-release');
    }
    if (showWinRelease && !formData.Win_Release_Ver) {
      errors.push('field-win-release');
    }
    
    // Date fields - mandatory (17-18)
    if (!formData.Start_Date) errors.push('field-start-date');
    if (!formData.End_Date) errors.push('field-end-date');
    
    // Comments mandatory when status is On Hold
    if (formData.status === 'on-hold' && !formData.Comments?.trim()) {
      errors.push('field-comments');
    }
    
    return errors;
  };
  
  // Focus on the first error field and highlight it
  const focusOnError = (errors: string[]) => {
    if (errors.length === 0) return;
    
    const fieldId = errors[0];
    const element = document.getElementById(fieldId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.focus();
      element.classList.add('field-error');
      // Remove error class after animation
      setTimeout(() => element.classList.remove('field-error'), 2000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    const errors = validateForm();
    
    if (errors.length > 0) {
      focusOnError(errors);
      return;
    }
    
    // Name is always derived from Associated_Workboard name > Feature > Task type
    const derivedName = formData.Associated_Workboard?.name || 
                        formData.Feature || 
                        (formData.Task !== '-None-' ? formData.Task : 'Untitled Task');
    
    onSave({
      ...formData,
      Name: derivedName,
      Owner: formData.Owner || { name: currentUser?.name || 'Unknown', id: currentUser?.memberId || currentUser?.id || '' },
      Created_Time: task?.Created_Time || new Date().toISOString(),
      Associated_Workboard: formData.Associated_Workboard || undefined
    });
  };

  const handleChange = (field: string, value: string | number | undefined) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Clear dependent fields when Task changes
      if (field === 'Task') {
        // Clear Testing fields when not Testing
        if (value !== 'Testing') {
          newData.Testing_Tasks = '-None-';
          newData.Build_number = undefined;
          // Clear release fields since they depend on Testing + PR/Hotfix build types
          newData.Mac_Release_V = null;
          newData.Win_Release_Ver = null;
        }
        // Clear Automation fields when not Automation
        if (value !== 'Automation') {
          newData.Automation_Tasks = '-None-';
          newData.Start_Date = '';
          newData.End_Date = '';
        }
        // Clear Reviews field when not Reviews
        if (value !== 'Reviews') {
          newData.Review_Task = '-None-';
        }
        // Clear Documentation field when not Documentation
        if (value !== 'Documentation') {
          newData.Documentation_Task = '-None-';
        }
        // Clear Privacy and Security field when not Privacy and Security
        if (value !== 'Privacy and Security') {
          newData.Privacy_Security_Task = '-None-';
        }
        // Clear AI field when not AI Related
        if (value !== 'AI Related') {
          newData.AI_Task = '-None-';
        }
        // Clear Training field when not Training
        if (value !== 'Training') {
          newData.Training_Task = '-None-';
        }
        // Clear Development field when not Development
        if (value !== 'Development') {
          newData.Development_Task = '-None-';
        }
      }
      // Clear platform-specific release fields when Platform changes
      if (field === 'Platform') {
        if (value !== 'Mac') newData.Mac_Release_V = null;
        if (value !== 'Windows') newData.Win_Release_Ver = null;
      }
      // Clear release fields when Testing_Tasks changes to non-release-build values
      if (field === 'Testing_Tasks') {
        if (!isReleaseBuild(value)) {
          newData.Mac_Release_V = null;
          newData.Win_Release_Ver = null;
        }

        if (!showsWorkItemsForBuild(value)) {
          newData.Work_Items = [];
          newData.Win_Work_Items = [];
        }
      }
      
      return newData;
    });
  };

  // Field dependency helpers - based on MCP field data
  const showTestingFields = formData.Task === 'Testing';
  const showAutomationFields = formData.Task === 'Automation';
  const showReviewFields = formData.Task === 'Reviews';
  const showDocumentationFields = formData.Task === 'Documentation';
  const showPrivacySecurityFields = formData.Task === 'Privacy and Security';
  const showAIFields = formData.Task === 'AI Related';
  const showTrainingFields = formData.Task === 'Training';
  const showDevelopmentFields = formData.Task === 'Development';
  // Release version fields only show for Testing + PR/Hotfix build types
  const showMacRelease = formData.Platform === 'Mac' && formData.Task === 'Testing' && 
    isReleaseBuild(formData.Testing_Tasks);
  const showWinRelease = formData.Platform === 'Windows' && formData.Task === 'Testing' && 
    isReleaseBuild(formData.Testing_Tasks);
  const showMacWorkItems = showsWorkItemsForBuild(formData.Testing_Tasks);
  const showWinWorkItems = showsWorkItemsForBuild(formData.Testing_Tasks);

  // Confirm before closing to prevent data loss
  const handleClose = () => {
    setShowCancelConfirm(true);
  };

  const confirmClose = () => {
    setShowCancelConfirm(false);
    onClose();
  };

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="modal modal-large"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{task ? 'Edit Task' : 'Create New Task'}</h2>
          <button className="modal-close" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Form Fields */}
            <div className="section-content" style={{ padding: '20px' }}>
                    {/* Row 1: Task Owner + Platform */}
                    <div className="form-row">
                      <div className="form-group">
                        <LookupField
                          label="Task Owner"
                          value={formData.Owner}
                          onChange={(item) => setFormData(prev => ({ ...prev, Owner: item }))}
                          placeholder={userLoading ? 'Loading...' : 'Select owner...'}
                          icon={<User size={14} />}
                          fetchItems={handleFetchUsers}
                          hint="Assign task to a user"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Platform <span className="required">*</span></label>
                        <select
                          id="field-platform"
                          className="form-select"
                          value={formData.Platform}
                          onChange={(e) => handleChange('Platform', e.target.value)}
                        >
                          <option value="-None-">Select Platform</option>
                          {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* Row 2: Module */}
                    <div className="form-group">
                      <label className="form-label">Module <span className="required">*</span></label>
                      <select
                        id="field-module"
                        className="form-select"
                        value={formData.Module}
                        onChange={(e) => {
                          // Clear Associated Workboard when Module changes
                          setFormData(prev => ({
                            ...prev,
                            Module: e.target.value as QATask['Module'],
                            Associated_Workboard: null
                          }));
                        }}
                      >
                        <option value="-None-">Select Module</option>
                        {MODULES.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>

                    {/* Row 3: Associated Workboard Lookup */}
                    <LookupField
                      label="Associated Workboard"
                      value={formData.Associated_Workboard}
                      onChange={(item) => {
                        if (item) {
                          // Auto-fill Module if workboard has a module and Module is not selected
                          if (item.module && formData.Module === '-None-') {
                            setFormData(prev => ({ 
                              ...prev, 
                              Associated_Workboard: { name: item.name, id: item.id },
                              Module: item.module as QATask['Module']
                            }));
                          } else {
                            setFormData(prev => ({ 
                              ...prev, 
                              Associated_Workboard: { name: item.name, id: item.id }
                            }));
                          }
                        } else {
                          // Clear workboard AND reset Module
                          setFormData(prev => ({ 
                            ...prev, 
                            Associated_Workboard: null,
                            Module: '-None-' as QATask['Module']
                          }));
                        }
                      }}
                      placeholder="Search workboards..."
                      icon={<Layout size={14} />}
                      fetchItems={handleFetchWorkboards}
                      filterByModule={formData.Module !== '-None-' ? formData.Module : null}
                      hint="Link to a workboard (Backlogs module)"
                    />

                    {/* Feature field - required if no workboard selected */}
                    <div className="form-group">
                      <label className="form-label">Feature</label>
                      <textarea
                        className="form-textarea"
                        placeholder="Feature being worked on..."
                        value={formData.Feature}
                        onChange={(e) => handleChange('Feature', e.target.value)}
                        rows={2}
                      />
                      <span className="form-hint">Required if item is not in workboard</span>
                    </div>

                    {/* Row 4: Task */}
                    <div className="form-group">
                      <label className="form-label">Task <span className="required">*</span></label>
                      <select
                        id="field-task"
                        className="form-select"
                        value={formData.Task}
                        onChange={(e) => handleChange('Task', e.target.value)}
                      >
                        <option value="-None-">Select Task</option>
                        {TASK_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>

                    {/* TESTING DEPENDENT FIELDS - shown when Task = Testing */}
                    <AnimatePresence mode="popLayout">
                      {showTestingFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Testing Task <span className="required">*</span></label>
                            <select
                              id="field-testing-tasks"
                              className="form-select"
                              value={formData.Testing_Tasks}
                              onChange={(e) => handleChange('Testing_Tasks', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {TESTING_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* AUTOMATION DEPENDENT FIELDS - shown when Task = Automation */}
                    <AnimatePresence mode="popLayout">
                      {showAutomationFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Automation Task <span className="required">*</span></label>
                            <select
                              id="field-automation-tasks"
                              className="form-select"
                              value={formData.Automation_Tasks}
                              onChange={(e) => handleChange('Automation_Tasks', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {AUTOMATION_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* REVIEWS DEPENDENT FIELDS - shown when Task = Reviews */}
                    <AnimatePresence mode="popLayout">
                      {showReviewFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Review Task <span className="required">*</span></label>
                            <select
                              id="field-review-task"
                              className="form-select"
                              value={formData.Review_Task}
                              onChange={(e) => handleChange('Review_Task', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {REVIEW_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* DOCUMENTATION DEPENDENT FIELDS - shown when Task = Documentation */}
                    <AnimatePresence mode="popLayout">
                      {showDocumentationFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Documentation Task <span className="required">*</span></label>
                            <select
                              id="field-documentation-task"
                              className="form-select"
                              value={formData.Documentation_Task}
                              onChange={(e) => handleChange('Documentation_Task', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {DOCUMENTATION_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* PRIVACY AND SECURITY DEPENDENT FIELDS */}
                    <AnimatePresence mode="popLayout">
                      {showPrivacySecurityFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Privacy & Security Task <span className="required">*</span></label>
                            <select
                              id="field-privacy-security-task"
                              className="form-select"
                              value={formData.Privacy_Security_Task}
                              onChange={(e) => handleChange('Privacy_Security_Task', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {PRIVACY_SECURITY_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* AI RELATED DEPENDENT FIELDS */}
                    <AnimatePresence mode="popLayout">
                      {showAIFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">AI Task <span className="required">*</span></label>
                            <select
                              id="field-ai-task"
                              className="form-select"
                              value={formData.AI_Task}
                              onChange={(e) => handleChange('AI_Task', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {AI_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* TRAINING DEPENDENT FIELDS */}
                    <AnimatePresence mode="popLayout">
                      {showTrainingFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Training Task <span className="required">*</span></label>
                            <select
                              id="field-training-task"
                              className="form-select"
                              value={formData.Training_Task}
                              onChange={(e) => handleChange('Training_Task', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {TRAINING_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* DEVELOPMENT DEPENDENT FIELDS */}
                    <AnimatePresence mode="popLayout">
                      {showDevelopmentFields && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "hidden" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Development Task <span className="required">*</span></label>
                            <select
                              id="field-development-task"
                              className="form-select"
                              value={formData.Development_Task}
                              onChange={(e) => handleChange('Development_Task', e.target.value)}
                            >
                              <option value="-None-">-None-</option>
                              {DEVELOPMENT_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Platform-dependent Release Version fields */}
                    <AnimatePresence mode="popLayout">
                      {showMacRelease && (
                        <motion.div
                          key="mac-release-field"
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "visible" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <LookupField
                            key="mac-release-lookup"
                            label="Mac Release Version"
                            value={formData.Mac_Release_V}
                            onChange={(item) => {
                              setFormData(prev => ({
                                ...prev,
                                Mac_Release_V: item ? { name: item.name, id: item.id } : null,
                                // Clear Mac work items and issues when release is cleared
                                ...(item ? {} : { Work_Items: [], Mac_Issues: [] })
                              }));
                            }}
                            placeholder="Select Mac release..."
                            icon={<Tag size={14} />}
                            fetchItems={handleFetchMacReleases}
                            hint="Select from MAC_Releases module"
                            required
                            id="field-mac-release"
                            onOpen={() => { setShowWorkItemsDropdown(false); setShowIssuesDropdown(false); setShowWinWorkItemsDropdown(false); setShowWinIssuesDropdown(false); }}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <AnimatePresence mode="popLayout">
                      {showWinRelease && (
                        <motion.div
                          key="win-release-field"
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "visible" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 20 }}
                        >
                          <LookupField
                            key="win-release-lookup"
                            label="Windows Release Version"
                            value={formData.Win_Release_Ver}
                            onChange={(item) => {
                              setFormData(prev => ({
                                ...prev,
                                Win_Release_Ver: item ? { name: item.name, id: item.id } : null,
                                // Clear Win work items and issues when release is cleared
                                ...(item ? {} : { Win_Work_Items: [], Win_Issues: [] })
                              }));
                            }}
                            placeholder="Select Windows release..."
                            icon={<Tag size={14} />}
                            fetchItems={handleFetchWinReleases}
                            hint="Select from Releases module"
                            required
                            id="field-win-release"
                            onOpen={() => { setShowWorkItemsDropdown(false); setShowIssuesDropdown(false); setShowWinWorkItemsDropdown(false); setShowWinIssuesDropdown(false); }}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                    
                    {/* Mac Work Items & Issues - shown when Mac release is selected */}
                    <AnimatePresence mode="popLayout">
                      {formData.Mac_Release_V && (
                        <motion.div
                          key="mac-work-items-issues-fields"
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "visible" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 16 }}
                        >
                          {/* Mac Work Items - Multi-select dropdown */}
                          {showMacWorkItems && (
                            <div className="form-group">
                              <label className="form-label">
                                <CheckSquare size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                                Mac Work Items
                              </label>
                              <div className="work-items-dropdown">
                                <div 
                                  className="work-items-trigger"
                                  onClick={() => setShowWorkItemsDropdown(!showWorkItemsDropdown)}
                                >
                                  {workItemsLoading ? (
                                    <span className="work-items-placeholder">
                                      <Loader2 size={14} className="spin" style={{ marginRight: 8 }} />
                                      Loading work items...
                                    </span>
                                  ) : formData.Work_Items.length > 0 ? (
                                    <div className="work-items-trigger-content">
                                      <span className="work-items-selected">
                                        {formData.Work_Items.length} item{formData.Work_Items.length > 1 ? 's' : ''} selected
                                      </span>
                                      {showWorkItemsDropdown && (
                                        <button
                                          type="button"
                                          className="work-items-done-btn"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setShowWorkItemsDropdown(false);
                                          }}
                                        >
                                          Done
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="work-items-placeholder">Select work items...</span>
                                  )}
                                </div>
                                
                                {showWorkItemsDropdown && !workItemsLoading && (
                                  <div className="work-items-options">
                                    {workItemOptions.length === 0 ? (
                                      <div className="work-items-empty">No work items found</div>
                                    ) : (
                                      workItemOptions.map((title, idx) => (
                                        <div 
                                          key={idx}
                                          className={`work-item-option ${formData.Work_Items.includes(title) ? 'selected' : ''}`}
                                          onClick={() => toggleWorkItem(title)}
                                        >
                                          {formData.Work_Items.includes(title) ? (
                                            <CheckSquare size={16} className="work-item-checkbox" />
                                          ) : (
                                            <Square size={16} className="work-item-checkbox" />
                                          )}
                                          <span className="work-item-title">{title}</span>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                )}
                              </div>
                              <span className="form-hint">Select work items from Mac release</span>
                            </div>
                          )}
                          
                          {/* Mac Issues - Multi-select dropdown */}
                          {SHOW_ISSUE_FIELDS && (
                            <div className="form-group" style={{ marginTop: 16 }}>
                              <label className="form-label">
                                <AlertTriangle size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                                Mac Issues
                              </label>
                              <div className="work-items-dropdown">
                                <div 
                                  className="work-items-trigger"
                                  onClick={() => setShowIssuesDropdown(!showIssuesDropdown)}
                                >
                                  {issuesLoading ? (
                                    <span className="work-items-placeholder">
                                      <Loader2 size={14} className="spin" style={{ marginRight: 8 }} />
                                      Loading issues...
                                    </span>
                                  ) : formData.Mac_Issues.length > 0 ? (
                                    <div className="work-items-trigger-content">
                                      <span className="work-items-selected">
                                        {formData.Mac_Issues.length} issue{formData.Mac_Issues.length > 1 ? 's' : ''} selected
                                      </span>
                                      {showIssuesDropdown && (
                                        <button
                                          type="button"
                                          className="work-items-done-btn"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setShowIssuesDropdown(false);
                                          }}
                                        >
                                          Done
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="work-items-placeholder">Select issues...</span>
                                  )}
                                </div>
                                
                                {showIssuesDropdown && !issuesLoading && (
                                  <div className="work-items-options">
                                    {issueOptions.length === 0 ? (
                                      <div className="work-items-empty">No issues found</div>
                                    ) : (
                                      issueOptions.map((title, idx) => (
                                        <div 
                                          key={idx}
                                          className={`work-item-option ${formData.Mac_Issues.includes(title) ? 'selected' : ''}`}
                                          onClick={() => toggleIssue(title)}
                                        >
                                          {formData.Mac_Issues.includes(title) ? (
                                            <CheckSquare size={16} className="work-item-checkbox" />
                                          ) : (
                                            <Square size={16} className="work-item-checkbox" />
                                          )}
                                          <span className="work-item-title">{title}</span>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                )}
                              </div>
                              <span className="form-hint">Select issues from Mac release</span>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                    
                    {/* Win Work Items & Issues - shown when Windows release is selected */}
                    <AnimatePresence mode="popLayout">
                      {formData.Win_Release_Ver && (
                        <motion.div
                          key="win-work-items-issues-fields"
                          initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                          animate={{ height: "auto", opacity: 1, overflow: "visible" }}
                          exit={{ height: 0, opacity: 0, overflow: "hidden" }} transition={{ duration: 0.15, ease: "easeOut" }}
                          style={{ marginTop: 16 }}
                        >
                          {/* Win Work Items - Multi-select dropdown */}
                          {showWinWorkItems && (
                            <div className="form-group">
                              <label className="form-label">
                                <CheckSquare size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                                Win Work Items
                              </label>
                              <div className="work-items-dropdown">
                                <div 
                                  className="work-items-trigger"
                                  onClick={() => setShowWinWorkItemsDropdown(!showWinWorkItemsDropdown)}
                                >
                                  {winWorkItemsLoading ? (
                                    <span className="work-items-placeholder">
                                      <Loader2 size={14} className="spin" style={{ marginRight: 8 }} />
                                      Loading work items...
                                    </span>
                                  ) : formData.Win_Work_Items.length > 0 ? (
                                    <div className="work-items-trigger-content">
                                      <span className="work-items-selected">
                                        {formData.Win_Work_Items.length} item{formData.Win_Work_Items.length > 1 ? 's' : ''} selected
                                      </span>
                                      {showWinWorkItemsDropdown && (
                                        <button
                                          type="button"
                                          className="work-items-done-btn"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setShowWinWorkItemsDropdown(false);
                                          }}
                                        >
                                          Done
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="work-items-placeholder">Select work items...</span>
                                  )}
                                </div>
                                
                                {showWinWorkItemsDropdown && !winWorkItemsLoading && (
                                  <div className="work-items-options">
                                    {winWorkItemOptions.length === 0 ? (
                                      <div className="work-items-empty">No work items found</div>
                                    ) : (
                                      winWorkItemOptions.map((title, idx) => (
                                        <div 
                                          key={idx}
                                          className={`work-item-option ${formData.Win_Work_Items.includes(title) ? 'selected' : ''}`}
                                          onClick={() => toggleWinWorkItem(title)}
                                        >
                                          {formData.Win_Work_Items.includes(title) ? (
                                            <CheckSquare size={16} className="work-item-checkbox" />
                                          ) : (
                                            <Square size={16} className="work-item-checkbox" />
                                          )}
                                          <span className="work-item-title">{title}</span>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                )}
                              </div>
                              <span className="form-hint">Select work items from Windows release</span>
                            </div>
                          )}
                          
                          {/* Win Issues - Multi-select dropdown */}
                          {SHOW_ISSUE_FIELDS && (
                            <div className="form-group" style={{ marginTop: 16 }}>
                              <label className="form-label">
                                <AlertTriangle size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                                Win Issues
                              </label>
                              <div className="work-items-dropdown">
                                <div 
                                  className="work-items-trigger"
                                  onClick={() => setShowWinIssuesDropdown(!showWinIssuesDropdown)}
                                >
                                  {winIssuesLoading ? (
                                    <span className="work-items-placeholder">
                                      <Loader2 size={14} className="spin" style={{ marginRight: 8 }} />
                                      Loading issues...
                                    </span>
                                  ) : formData.Win_Issues.length > 0 ? (
                                    <div className="work-items-trigger-content">
                                      <span className="work-items-selected">
                                        {formData.Win_Issues.length} issue{formData.Win_Issues.length > 1 ? 's' : ''} selected
                                      </span>
                                      {showWinIssuesDropdown && (
                                        <button
                                          type="button"
                                          className="work-items-done-btn"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setShowWinIssuesDropdown(false);
                                          }}
                                        >
                                          Done
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="work-items-placeholder">Select issues...</span>
                                  )}
                                </div>
                                
                                {showWinIssuesDropdown && !winIssuesLoading && (
                                  <div className="work-items-options">
                                    {winIssueOptions.length === 0 ? (
                                      <div className="work-items-empty">No issues found</div>
                                    ) : (
                                      winIssueOptions.map((title, idx) => (
                                        <div 
                                          key={idx}
                                          className={`work-item-option ${formData.Win_Issues.includes(title) ? 'selected' : ''}`}
                                          onClick={() => toggleWinIssue(title)}
                                        >
                                          {formData.Win_Issues.includes(title) ? (
                                            <CheckSquare size={16} className="work-item-checkbox" />
                                          ) : (
                                            <Square size={16} className="work-item-checkbox" />
                                          )}
                                          <span className="work-item-title">{title}</span>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                )}
                              </div>
                              <span className="form-hint">Select issues from Windows release</span>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="form-row three-cols">
                      <div className="form-group">
                        <label className="form-label">Priority <span className="required">*</span></label>
                        <select
                          id="field-priority"
                          className="form-select"
                          value={formData.Priority}
                          onChange={(e) => handleChange('Priority', e.target.value)}
                        >
                          <option value="-None-">Select Priority</option>
                          {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Status</label>
                        <select
                          className="form-select"
                          value={formData.status}
                          onChange={(e) => handleChange('status', e.target.value)}
                        >
                          {STATUSES.map(s => (
                            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Relevant Link */}
                    <div className="form-group">
                      <label className="form-label">
                        <LinkIcon size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                        Relevant Link
                      </label>
                      <input
                        type="url"
                        className="form-input"
                        placeholder="https://..."
                        value={formData.Relevant_Link}
                        onChange={(e) => handleChange('Relevant_Link', e.target.value)}
                      />
                    </div>

                    {/* Description */}
                    <div className="form-group">
                      <label className="form-label">Description <span className="required">*</span></label>
                      <textarea
                        id="field-description"
                        className="form-textarea"
                        placeholder="Describe the task in detail..."
                        value={formData.Description}
                        onChange={(e) => handleChange('Description', e.target.value)}
                        rows={3}
                      />
                    </div>

                    {/* Comments */}
                    <div className="form-group">
                      <label className="form-label">
                        Comments
                        {formData.status === 'on-hold' && <span className="required"> *</span>}
                      </label>
                      <textarea
                        id="field-comments"
                        className="form-textarea"
                        placeholder="Additional notes or comments..."
                        value={formData.Comments}
                        onChange={(e) => handleChange('Comments', e.target.value)}
                        rows={3}
                      />
                      {formData.status === 'on-hold' && (
                        <span className="form-hint">Required when status is On Hold</span>
                      )}
                    </div>

                    {/* Start Date and End Date */}
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">
                          <Calendar size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                          Start Date <span className="required">*</span>
                        </label>
                        <input
                          id="field-start-date"
                          type="date"
                          className="form-input"
                          value={formData.Start_Date}
                          onChange={(e) => handleChange('Start_Date', e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">
                          <Calendar size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                          End Date <span className="required">*</span>
                        </label>
                        <input
                          id="field-end-date"
                          type="date"
                          className="form-input"
                          value={formData.End_Date}
                          onChange={(e) => handleChange('End_Date', e.target.value)}
                        />
                      </div>
                    </div>

                    {/* File Upload Fields */}
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">
                          <Image size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                          Relevant Attachment (Image)
                        </label>
                        <div className="file-upload-wrapper">
                          <input
                            type="file"
                            id="attachment-upload"
                            accept="image/*"
                            className="file-input-hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null;
                              setAttachmentFile(file);
                              if (file) handleChange('Relevant_Attachment', file.name);
                            }}
                          />
                          <label htmlFor="attachment-upload" className="file-upload-btn">
                            <Upload size={16} />
                            <span>{attachmentFile ? attachmentFile.name : 'Choose Image'}</span>
                          </label>
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">
                          <Paperclip size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                          Relevant File
                        </label>
                        <div className="file-upload-wrapper">
                          <input
                            type="file"
                            id="file-upload"
                            className="file-input-hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null;
                              setRegularFile(file);
                              if (file) handleChange('Relevant_File', file.name);
                            }}
                          />
                          <label htmlFor="file-upload" className="file-upload-btn">
                            <Upload size={16} />
                            <span>{regularFile ? regularFile.name : 'Choose File'}</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <motion.button
              type="submit"
              className="btn btn-primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {task ? 'Save Changes' : 'Create Task'}
            </motion.button>
          </div>
        </form>
      </motion.div>

      {/* Cancel Confirmation Dialog */}
      <AnimatePresence mode="popLayout">
        {showCancelConfirm && (
          <motion.div
            className="confirm-dialog-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCancelConfirm(false)}
          >
            <motion.div
              className="confirm-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="confirm-dialog-icon warning">
                <AlertTriangle size={32} />
              </div>
              <h3 className="confirm-dialog-title">Discard Changes?</h3>
              <p className="confirm-dialog-message">
                Are you sure you want to close? Any unsaved changes will be lost.
              </p>
              <div className="confirm-dialog-actions">
                <button 
                  className="confirm-btn cancel"
                  onClick={() => setShowCancelConfirm(false)}
                >
                  Keep Editing
                </button>
                <button 
                  className="confirm-btn discard"
                  onClick={confirmClose}
                >
                  Discard
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
