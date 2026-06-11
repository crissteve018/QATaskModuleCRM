import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus, Filter, Grid3X3, List, Moon, Sun,
  CheckCircle, Check, BarChart3, RotateCcw, Edit2, Trash2, X, Columns3, GripHorizontal
} from 'lucide-react';
import { QATask, ViewMode, PLATFORMS, MODULES, PRIORITIES, TASK_TYPES, STATUSES, STATUS_LABELS } from './types/QATask';
import { filterTasks, getStats } from './data/mockData';
import KanbanBoard, { KanbanGroupBy } from './components/KanbanBoard';
import TaskList, { Column, DEFAULT_COLUMNS } from './components/TaskList';
import TaskModal from './components/TaskModal';
import TaskDetailModal from './components/TaskDetailModal';
import StatCard from './components/StatCard';
import { createQATaskInCRM, updateQATaskInCRM, deleteQATaskFromCRM, fetchAllQATasksFromCRM, QATaskCRMData } from './services/crmApi';

// Available filter options
const FILTER_OPTIONS = [
  { id: 'owner', label: 'Owner' },
  { id: 'platform', label: 'Platform' },
  { id: 'module', label: 'Module' },
  { id: 'priority', label: 'Priority' },
  { id: 'status', label: 'Status' },
  { id: 'task', label: 'Task' },
  { id: 'overdue', label: 'Overdue' },
];

// Available stat options
const STAT_OPTIONS = [
  { id: 'total', label: 'Total Tasks', variant: 'primary' as const, getValue: (s: ReturnType<typeof getStats>) => s.total, filterKey: null, filterValue: null },
  { id: 'inProgress', label: 'In Progress', variant: 'warning' as const, getValue: (s: ReturnType<typeof getStats>) => s.inProgress, filterKey: 'status', filterValue: 'in-progress' },
  { id: 'completed', label: 'Completed', variant: 'success' as const, getValue: (s: ReturnType<typeof getStats>) => s.done, filterKey: 'status', filterValue: 'completed' },
  { id: 'highPriority', label: 'High Priority', variant: 'high' as const, getValue: (s: ReturnType<typeof getStats>) => s.highPriority, filterKey: 'priority', filterValue: 'High' },
  { id: 'highInProgress', label: 'High & Active', variant: 'warning' as const, getValue: (s: ReturnType<typeof getStats>) => s.highInProgress, filterKey: 'highInProgress', filterValue: 'combo' },
  { id: 'highOnHold', label: 'High & On Hold', variant: 'danger' as const, getValue: (s: ReturnType<typeof getStats>) => s.highOnHold, filterKey: 'highOnHold', filterValue: 'combo' },
  { id: 'highOverdue', label: 'High & Overdue', variant: 'danger' as const, getValue: (s: ReturnType<typeof getStats>) => s.highOverdue, filterKey: 'highOverdue', filterValue: 'combo' },
];

function App() {
  const [tasks, setTasks] = useState<QATask[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [view, setView] = useState<ViewMode>('kanban');
  const activeNav = 'dashboard';
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<QATask | null>(null);
  const [viewingTask, setViewingTask] = useState<QATask | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
  const [visibleFilters, setVisibleFilters] = useState<Set<string>>(new Set(['platform', 'module', 'priority']));
  const [showFilterSettings, setShowFilterSettings] = useState(false);
  const filterSettingsRef = useRef<HTMLDivElement>(null);
  const [visibleStats, setVisibleStats] = useState<Set<string>>(new Set(['total', 'inProgress', 'completed', 'highPriority', 'highInProgress', 'highOnHold', 'highOverdue']));
  const [showStatSettings, setShowStatSettings] = useState(false);
  const statSettingsRef = useRef<HTMLDivElement>(null);
  const [columnOrder, setColumnOrder] = useState<Column[]>(DEFAULT_COLUMNS);
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set(DEFAULT_COLUMNS.map(c => c.id)));
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [draggedColumnId, setDraggedColumnId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const columnMenuRef = useRef<HTMLDivElement>(null);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [kanbanGroupBy, setKanbanGroupBy] = useState<KanbanGroupBy>('status');
  const [activeComboFilter, setActiveComboFilter] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    owner: 'all',
    platform: 'all',
    module: 'all',
    priority: 'all',
    status: 'all',
    task: 'all',
    overdue: 'all'
  });

  const resetFilters = () => {
    setFilters({
      owner: 'all',
      platform: 'all',
      module: 'all',
      priority: 'all',
      status: 'all',
      task: 'all',
      overdue: 'all'
    });
    setSearchQuery('');
    setActiveComboFilter(null);
  };

  const toggleColumn = (columnId: string) => {
    const column = DEFAULT_COLUMNS.find(c => c.id === columnId);
    if (column?.required) return;
    setVisibleColumns(prev => {
      const next = new Set(prev);
      if (next.has(columnId)) { next.delete(columnId); } else { next.add(columnId); }
      return next;
    });
  };

  const handleColumnDragStart = (e: React.DragEvent, columnId: string) => {
    setDraggedColumnId(columnId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleColumnDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    if (draggedColumnId && draggedColumnId !== columnId) {
      setDragOverColumnId(columnId);
    }
  };

  const handleColumnDragLeave = () => { setDragOverColumnId(null); };

  const handleColumnDrop = (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault();
    if (!draggedColumnId || draggedColumnId === targetColumnId) {
      setDraggedColumnId(null); setDragOverColumnId(null); return;
    }
    const newOrder = [...columnOrder];
    const draggedIndex = newOrder.findIndex(c => c.id === draggedColumnId);
    const targetIndex = newOrder.findIndex(c => c.id === targetColumnId);
    if (draggedIndex !== -1 && targetIndex !== -1) {
      const [removed] = newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, removed);
      setColumnOrder(newOrder);
    }
    setDraggedColumnId(null); setDragOverColumnId(null);
  };

  const handleColumnDragEnd = () => { setDraggedColumnId(null); setDragOverColumnId(null); };

  // Get unique owners from tasks
  const uniqueOwners = useMemo(() => {
    const owners = new Set<string>();
    tasks.forEach(task => {
      if (task.Owner?.name) owners.add(task.Owner.name);
    });
    return Array.from(owners).sort();
  }, [tasks]);

  // Close filter settings when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterSettingsRef.current && !filterSettingsRef.current.contains(event.target as Node)) {
        setShowFilterSettings(false);
      }
      if (statSettingsRef.current && !statSettingsRef.current.contains(event.target as Node)) {
        setShowStatSettings(false);
      }
      if (columnMenuRef.current && !columnMenuRef.current.contains(event.target as Node)) {
        setShowColumnMenu(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global search results - searches ALL tasks regardless of filters
  const globalSearchResults = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return [];
    const query = searchQuery.toLowerCase().trim();
    return tasks.filter(task => {
      const searchableFields = [
        task.Name,
        task.Feature,
        task.Description,
        task.Associated_Workboard?.name,
        task.Module,
        task.Platform,
        task.Priority,
        task.Task,
        task.Comments
      ];
      return searchableFields.some(field => 
        field && field.toLowerCase().includes(query)
      );
    }).slice(0, 10); // Limit to 10 results
  }, [tasks, searchQuery]);

  const toggleFilterVisibility = (filterId: string) => {
    setVisibleFilters(prev => {
      const next = new Set(prev);
      if (next.has(filterId)) {
        next.delete(filterId);
      } else {
        next.add(filterId);
      }
      return next;
    });
  };

  const toggleStatVisibility = (statId: string) => {
    setVisibleStats(prev => {
      const next = new Set(prev);
      if (next.has(statId)) {
        next.delete(statId);
      } else {
        next.add(statId);
      }
      return next;
    });
  };

  const filteredTasks = useMemo(() => {
    let result = filterTasks(tasks, { ...filters, search: searchQuery });
    
    // Apply overdue filter
    if (filters.overdue !== 'all') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      result = result.filter(t => {
        if (t.status === 'completed') return filters.overdue === 'no';
        if (!t.End_Date) return filters.overdue === 'no';
        const endDate = new Date(t.End_Date);
        const isOverdue = endDate < today;
        return filters.overdue === 'yes' ? isOverdue : !isOverdue;
      });
    }
    
    // Apply combo filters
    if (activeComboFilter === 'highInProgress') {
      result = result.filter(t => t.Priority === 'High' && t.status === 'in-progress');
    } else if (activeComboFilter === 'highOnHold') {
      result = result.filter(t => t.Priority === 'High' && t.status === 'on-hold');
    } else if (activeComboFilter === 'highOverdue') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      result = result.filter(t => {
        if (t.Priority !== 'High' || t.status === 'completed') return false;
        if (!t.End_Date) return false;
        const endDate = new Date(t.End_Date);
        return endDate < today;
      });
    }
    
    return result;
  }, [tasks, filters, searchQuery, activeComboFilter]);

  const stats = useMemo(() => getStats(tasks), [tasks]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Load tasks from CRM on startup
  useEffect(() => {
    async function loadTasksFromCRM() {
      setTasksLoading(true);
      try {
        const crmRecords = await fetchAllQATasksFromCRM();
        
        // Map CRM records to QATask format
        const loadedTasks: QATask[] = crmRecords.map((record: Record<string, unknown>) => ({
          id: String(record.id || ''),
          Name: String(record.Name || 'Untitled'),
          Description: record.Description as string | undefined,
          Platform: (record.Platform as QATask['Platform']) || '-None-',
          Module: (record.Module as QATask['Module']) || '-None-',
          Priority: (record.Priority as QATask['Priority']) || '-None-',
          Task: (record.Task as QATask['Task']) || '-None-',
          Testing_Tasks: record.Testing_Tasks as QATask['Testing_Tasks'],
          Automation_Tasks: record.Automation_Tasks as QATask['Automation_Tasks'],
          Review_Task: record.Review_Task as QATask['Review_Task'],
          Documentation_Task: record.Documentation_Task as QATask['Documentation_Task'],
          Privacy_Security_Task: record.Privacy_Security_Task as QATask['Privacy_Security_Task'],
          AI_Task: record.AI_Task as QATask['AI_Task'],
          Training_Task: record.Training_Task as QATask['Training_Task'],
          Development_Task: record.Development_Task as QATask['Development_Task'],
          Mac_Release_V: record.Mac_Release_V as { name: string; id: string } | null,
          Win_Release_Ver: record.Win_Release_Ver as { name: string; id: string } | null,
          Start_Date: record.Start_Date as string | undefined,
          End_Date: record.End_Date as string | undefined,
          Feature: record.Feature as string | undefined,
          Comments: record.Comments as string | undefined,
          Relevant_Link: record.Relevant_Link as string | undefined,
          Relevant_Attachment: record.Relevant_Attachment as string | undefined,
          Relevant_File: record.Relevant_File as string | undefined,
          Associated_Workboard: record.Associated_Workboard as { name: string; id: string } | undefined,
          Secondary_QA: record.Secondary_QA as { name: string; id: string } | undefined,
          Work_Items: (() => {
            try {
              const raw = record.Work_Items as string | undefined;
              return raw ? JSON.parse(raw) : [];
            } catch { return []; }
          })(),
          Mac_Issues: (() => {
            try {
              const raw = record.Mac_Issues as string | undefined;
              return raw ? JSON.parse(raw) : [];
            } catch { return []; }
          })(),
          Win_Work_Items: (() => {
            try {
              const raw = record.Windows_Work_Items as string | undefined;
              return raw ? JSON.parse(raw) : [];
            } catch { return []; }
          })(),
          Win_Issues: (() => {
            try {
              const raw = record.Windows_Issues as string | undefined;
              return raw ? JSON.parse(raw) : [];
            } catch { return []; }
          })(),
          Record_Status__s: (record.Record_Status__s as QATask['Record_Status__s']) || 'Available',
          Owner: record.Owner as { name: string; id: string } | undefined,
          Created_Time: record.Created_Time as string | undefined,
          Modified_Time: record.Modified_Time as string | undefined,
          // Default status for UI - could be mapped from a CRM field if needed
          status: 'yet-to-start' as const
        }));
        
        setTasks(loadedTasks);
        console.log(`[App] Loaded ${loadedTasks.length} tasks from CRM`);
      } catch (error) {
        console.error('[App] Error loading tasks from CRM:', error);
      } finally {
        setTasksLoading(false);
      }
    }
    
    loadTasksFromCRM();
  }, []);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  const handleTaskUpdate = async (taskId: string, updates: Partial<QATask>): Promise<boolean> => {
    // Update local state
    setTasks(prev => prev.map(task => 
      task.id === taskId ? { ...task, ...updates } : task
    ));
    
    // Sync to CRM (taskId is the CRM record ID if created via CRM)
    // Only sync if it looks like a CRM ID (numeric string with many digits)
    if (taskId.length > 10) {
      const crmUpdates: Partial<QATaskCRMData> = {};
      
      // Map widget fields to CRM fields - check if key exists in updates
      if ('Platform' in updates) crmUpdates.Platform = updates.Platform;
      if ('Module' in updates) crmUpdates.Module = updates.Module;
      if ('Priority' in updates) crmUpdates.Priority = updates.Priority;
      if ('Task' in updates) crmUpdates.Task = updates.Task;
      if ('Description' in updates) crmUpdates.Description = updates.Description;
      if ('Testing_Tasks' in updates) crmUpdates.Testing_Tasks = updates.Testing_Tasks;
      if ('Automation_Tasks' in updates) crmUpdates.Automation_Tasks = updates.Automation_Tasks;
      if ('Review_Task' in updates) crmUpdates.Review_Task = updates.Review_Task;
      if ('Documentation_Task' in updates) crmUpdates.Documentation_Task = updates.Documentation_Task;
      if ('Privacy_Security_Task' in updates) crmUpdates.Privacy_Security_Task = updates.Privacy_Security_Task;
      if ('AI_Task' in updates) crmUpdates.AI_Task = updates.AI_Task;
      if ('Training_Task' in updates) crmUpdates.Training_Task = updates.Training_Task;
      if ('Development_Task' in updates) crmUpdates.Development_Task = updates.Development_Task;
      if ('Feature' in updates) crmUpdates.Feature = updates.Feature;
      if ('Comments' in updates) crmUpdates.Comments = updates.Comments;
      if ('Relevant_Link' in updates) crmUpdates.Relevant_Link = updates.Relevant_Link;
      if ('Start_Date' in updates) crmUpdates.Start_Date = updates.Start_Date;
      if ('End_Date' in updates) crmUpdates.End_Date = updates.End_Date;
      if ('Mac_Release_V' in updates && updates.Mac_Release_V) crmUpdates.Mac_Release_V = { id: updates.Mac_Release_V.id };
      if ('Win_Release_Ver' in updates && updates.Win_Release_Ver) crmUpdates.Win_Release_Ver = { id: updates.Win_Release_Ver.id };
      if ('Associated_Workboard' in updates && updates.Associated_Workboard) crmUpdates.Associated_Workboard = { id: updates.Associated_Workboard.id };
      if ('Owner' in updates && updates.Owner) crmUpdates.Owner = { id: updates.Owner.id };
      if ('Work_Items' in updates && updates.Work_Items) crmUpdates.Work_Items = JSON.stringify(updates.Work_Items);
      if ('Mac_Issues' in updates && updates.Mac_Issues) crmUpdates.Mac_Issues = JSON.stringify(updates.Mac_Issues);
      if ('Win_Work_Items' in updates && updates.Win_Work_Items) crmUpdates.Windows_Work_Items = JSON.stringify(updates.Win_Work_Items);
      if ('Win_Issues' in updates && updates.Win_Issues) crmUpdates.Windows_Issues = JSON.stringify(updates.Win_Issues);
      if ('Name' in updates) crmUpdates.Name = updates.Name;
      
      console.log('[App] Updating CRM task:', taskId);
      console.log('[App] Updates received:', JSON.stringify(updates));
      console.log('[App] CRM updates to send:', JSON.stringify(crmUpdates));
      
      if (Object.keys(crmUpdates).length > 0) {
        const success = await updateQATaskInCRM(taskId, crmUpdates);
        console.log('[App] CRM update result:', success);
        return success;
      }
      return true; // No updates needed
    } else {
      console.log('[App] Skipping CRM sync - taskId not a CRM ID:', taskId);
      return true;
    }
  };

  const handleTaskCreate = async (newTask: Omit<QATask, 'id'>) => {
    // Determine the Name field value for CRM:
    // Priority: Associated_Workboard name > Feature > Task type
    const crmName = newTask.Associated_Workboard?.name || 
                    newTask.Feature || 
                    (newTask.Task !== '-None-' ? newTask.Task : 'Untitled Task');
    
    // Prepare CRM data
    const crmData: QATaskCRMData = {
      Name: crmName,
      Platform: newTask.Platform,
      Module: newTask.Module,
      Priority: newTask.Priority,
      Task: newTask.Task,
      Description: newTask.Description,
      Testing_Tasks: newTask.Testing_Tasks,
      Automation_Tasks: newTask.Automation_Tasks,
      Review_Task: newTask.Review_Task,
      Documentation_Task: newTask.Documentation_Task,
      Privacy_Security_Task: newTask.Privacy_Security_Task,
      AI_Task: newTask.AI_Task,
      Training_Task: newTask.Training_Task,
      Development_Task: newTask.Development_Task,
      Mac_Release_V: newTask.Mac_Release_V ? { id: newTask.Mac_Release_V.id } : undefined,
      Win_Release_Ver: newTask.Win_Release_Ver ? { id: newTask.Win_Release_Ver.id } : undefined,
      Start_Date: newTask.Start_Date,
      End_Date: newTask.End_Date,
      Feature: newTask.Feature,
      Comments: newTask.Comments,
      Relevant_Link: newTask.Relevant_Link,
      Associated_Workboard: newTask.Associated_Workboard ? { id: newTask.Associated_Workboard.id } : undefined,
      Work_Items: newTask.Work_Items ? JSON.stringify(newTask.Work_Items) : undefined,
      Mac_Issues: newTask.Mac_Issues ? JSON.stringify(newTask.Mac_Issues) : undefined,
      Windows_Work_Items: newTask.Win_Work_Items ? JSON.stringify(newTask.Win_Work_Items) : undefined,
      Windows_Issues: newTask.Win_Issues ? JSON.stringify(newTask.Win_Issues) : undefined,
      Record_Status__s: newTask.Record_Status__s || 'Available'
    };

    // Try to create in CRM first
    const crmRecordId = await createQATaskInCRM(crmData);
    
    // Create local task with CRM ID (or fallback to timestamp)
    const task: QATask = {
      ...newTask,
      id: crmRecordId || Date.now().toString()
    };
    
    setTasks(prev => [...prev, task]);
    setShowModal(false);
    
    // Show toast with appropriate message
    if (crmRecordId) {
      setToast({ message: 'Task Created & Synced to CRM', visible: true });
    } else {
      setToast({ message: 'Task Created (CRM sync pending)', visible: true });
    }
    setTimeout(() => setToast({ message: '', visible: false }), 3000);
  };

  const handleTaskEdit = (task: QATask) => {
    setEditingTask(task);
    setViewingTask(null);
    setShowModal(true);
  };

  const handleTaskClick = (task: QATask) => {
    // Open detail view instead of edit
    setViewingTask(task);
  };

  const handleTaskDelete = async (taskIds: string[]) => {
    // Delete from CRM first (for IDs that look like CRM record IDs)
    for (const taskId of taskIds) {
      if (taskId.length > 10) {
        await deleteQATaskFromCRM(taskId);
      }
    }
    
    // Update local state
    setTasks(prev => prev.filter(task => !taskIds.includes(task.id)));
    setSelectedTasks(new Set());
    setShowDeleteConfirm(false);
    setViewingTask(null);
    // Show toast
    setToast({ message: `${taskIds.length} task${taskIds.length > 1 ? 's' : ''} deleted`, visible: true });
    setTimeout(() => setToast({ message: '', visible: false }), 3000);
  };

  const handleBulkDelete = () => {
    setShowDeleteConfirm(true);
  };

  const handleBulkEdit = () => {
    const taskId = Array.from(selectedTasks)[0];
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      handleTaskEdit(task);
      setSelectedTasks(new Set());
    }
  };

  const clearSelection = () => {
    setSelectedTasks(new Set());
  };

  const handleTaskSave = async (taskData: Omit<QATask, 'id'>) => {
    if (editingTask) {
      console.log('[App] Saving edited task:', editingTask.id);
      console.log('[App] Task data:', JSON.stringify(taskData));
      const success = await handleTaskUpdate(editingTask.id, taskData);
      setEditingTask(null);
      setShowModal(false);
      if (success) {
        setToast({ message: 'Task Updated', visible: true });
      } else {
        setToast({ message: 'Task Updated Locally (CRM sync failed)', visible: true });
      }
      setTimeout(() => setToast({ message: '', visible: false }), 3000);
    } else {
      await handleTaskCreate(taskData);
      // handleTaskCreate already handles showModal and toast
    }
  };

  const handleStatusChange = (taskId: string, newStatus: string) => {
    handleTaskUpdate(taskId, { status: newStatus as QATask['status'] });
  };

  return (
    <div className="app-container no-sidebar">
      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="header">
          <div className="header-left">
            <h1 className="header-title">
              Trident QA Tasks
            </h1>
            <div className="search-container" ref={searchContainerRef}>
              <div className="search-bar">
                <Search size={18} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search all tasks..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchResults(true);
                  }}
                  onFocus={() => setShowSearchResults(true)}
                />
                {searchQuery && (
                  <button 
                    className="search-clear-btn" 
                    onClick={() => { setSearchQuery(''); setShowSearchResults(false); }}
                    title="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              {showSearchResults && globalSearchResults.length > 0 && (
                <div className="search-results-dropdown">
                  {globalSearchResults.map(task => (
                    <div 
                      key={task.id} 
                      className="search-result-item"
                      onClick={() => {
                        setViewingTask(task);
                        setShowSearchResults(false);
                      }}
                    >
                      <div className="search-result-name">{task.Name}</div>
                      <div className="search-result-meta">
                        <span className={`priority-badge priority-${task.Priority?.toLowerCase()}`}>
                          {task.Priority}
                        </span>
                        <span className="search-result-module">{task.Module}</span>
                        {task.Owner?.name && <span className="search-result-owner">{task.Owner.name}</span>}
                        {task.Feature && <span className="search-result-feature">{task.Feature}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          <div className="header-right">
            <motion.button 
              className="btn btn-primary"
              onClick={() => { setEditingTask(null); setShowModal(true); }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Plus size={18} />
              New Task
            </motion.button>
            <motion.button 
              className="header-btn"
              onClick={toggleTheme}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </motion.button>
          </div>
        </header>

        {/* Content Area */}
        <div className="content-area">
          {activeNav === 'dashboard' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* Stats Grid */}
              <div className="stats-section">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <div className="stats-grid" style={{ flex: 1 }}>
                  {STAT_OPTIONS.filter(stat => visibleStats.has(stat.id)).map(stat => (
                    <StatCard
                      key={stat.id}
                      label={stat.label}
                      value={stat.getValue(stats)}
                      variant={stat.variant}
                      onClick={() => {
                        if (stat.filterValue === 'combo') {
                          // Combo filter (High & On Hold, High & Overdue)
                          if (activeComboFilter === stat.id) {
                            // Toggle off
                            setActiveComboFilter(null);
                          } else {
                            // Reset regular filters and activate combo filter
                            setFilters({
                              owner: 'all',
                              platform: 'all',
                              module: 'all',
                              priority: 'all',
                              status: 'all',
                              task: 'all',
                              overdue: 'all'
                            });
                            setActiveComboFilter(stat.id);
                          }
                        } else if (stat.filterKey && stat.filterValue) {
                          // Single filter
                          setActiveComboFilter(null);
                          const currentValue = filters[stat.filterKey as keyof typeof filters];
                          if (currentValue === stat.filterValue) {
                            setFilters(prev => ({ ...prev, [stat.filterKey!]: 'all' }));
                          } else {
                            setFilters({
                              owner: 'all',
                              platform: 'all',
                              module: 'all',
                              priority: 'all',
                              status: 'all',
                              task: 'all',
                              overdue: 'all',
                              [stat.filterKey]: stat.filterValue
                            });
                          }
                        } else {
                          // Total Tasks - reset all filters
                          resetFilters();
                        }
                      }}
                      active={
                        stat.filterValue === 'combo'
                          ? activeComboFilter === stat.id
                          : stat.filterKey && stat.filterValue
                            ? filters[stat.filterKey as keyof typeof filters] === stat.filterValue && !activeComboFilter
                            : Object.values(filters).every(v => v === 'all') && !searchQuery && !activeComboFilter
                      }
                    />
                  ))}
                  </div>
                  {/* Manage Stats inline button */}
                  <div className="filter-settings" ref={statSettingsRef} style={{ marginLeft: 0, paddingRight: '16px', flexShrink: 0 }}>
                    <button 
                      className="filter-settings-btn"
                      onClick={() => setShowStatSettings(!showStatSettings)}
                    >
                      <BarChart3 size={14} />
                      Manage Stats
                    </button>
                    <AnimatePresence>
                      {showStatSettings && (
                        <motion.div 
                          className="filter-settings-menu"
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          <div className="filter-settings-header">Manage Stats</div>
                          {STAT_OPTIONS.map(stat => (
                            <label key={stat.id} className="filter-settings-item">
                              <input
                                type="checkbox"
                                checked={visibleStats.has(stat.id)}
                                onChange={() => toggleStatVisibility(stat.id)}
                              />
                              <span className="filter-settings-checkbox">
                                {visibleStats.has(stat.id) && <Check size={12} />}
                              </span>
                              <span>{stat.label}</span>
                            </label>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* View Toggle & Filters */}
              <div className="filters-section">
                <div className="filters-section-header">
                  <div className="view-toggle">
                    <button
                      className={`view-toggle-btn ${view === 'kanban' ? 'active' : ''}`}
                      onClick={() => setView('kanban')}
                    >
                      <Grid3X3 size={16} />
                      Kanban
                    </button>
                    <button
                      className={`view-toggle-btn ${view === 'list' ? 'active' : ''}`}
                      onClick={() => setView('list')}
                    >
                      <List size={16} />
                      List
                    </button>
                  </div>
                  
                  {view === 'kanban' && (
                    <div className="filter-group" style={{ marginLeft: 'auto' }}>
                      <span className="filter-label">Group By:</span>
                      <select
                        className="filter-select"
                        value={kanbanGroupBy}
                        onChange={(e) => setKanbanGroupBy(e.target.value as KanbanGroupBy)}
                      >
                        <option value="status">Status</option>
                        <option value="owner">Owner</option>
                        <option value="platform">Platform</option>
                        <option value="module">Module</option>
                        <option value="priority">Priority</option>
                        <option value="task">Task</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Filters */}
                <div className="filters-bar">
                <Filter size={16} color="var(--text-muted)" />
                
                {visibleFilters.has('owner') && (
                  <div className="filter-group">
                    <span className="filter-label">Owner:</span>
                    <select
                      className="filter-select"
                      value={filters.owner}
                      onChange={(e) => setFilters(f => ({ ...f, owner: e.target.value }))}
                    >
                      <option value="all">All</option>
                      {uniqueOwners.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                )}

                {visibleFilters.has('platform') && (
                  <div className="filter-group">
                    <span className="filter-label">Platform:</span>
                    <select
                      className="filter-select"
                      value={filters.platform}
                      onChange={(e) => setFilters(f => ({ ...f, platform: e.target.value }))}
                    >
                      <option value="all">All</option>
                      {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                )}

                {visibleFilters.has('module') && (
                  <div className="filter-group">
                    <span className="filter-label">Module:</span>
                    <select
                      className="filter-select"
                      value={filters.module}
                      onChange={(e) => setFilters(f => ({ ...f, module: e.target.value }))}
                    >
                      <option value="all">All</option>
                      {MODULES.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                )}

                {visibleFilters.has('priority') && (
                  <div className="filter-group">
                    <span className="filter-label">Priority:</span>
                    <select
                      className="filter-select"
                      value={filters.priority}
                      onChange={(e) => setFilters(f => ({ ...f, priority: e.target.value }))}
                    >
                      <option value="all">All</option>
                      {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                )}

                {visibleFilters.has('status') && (
                  <div className="filter-group">
                    <span className="filter-label">Status:</span>
                    <select
                      className="filter-select"
                      value={filters.status}
                      onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
                    >
                      <option value="all">All</option>
                      {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                    </select>
                  </div>
                )}

                {visibleFilters.has('task') && (
                  <div className="filter-group">
                    <span className="filter-label">Task:</span>
                    <select
                      className="filter-select"
                      value={filters.task}
                      onChange={(e) => setFilters(f => ({ ...f, task: e.target.value }))}
                    >
                      <option value="all">All</option>
                      {TASK_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                )}

                {visibleFilters.has('overdue') && (
                  <div className="filter-group">
                    <span className="filter-label">Overdue:</span>
                    <select
                      className="filter-select"
                      value={filters.overdue}
                      onChange={(e) => setFilters(f => ({ ...f, overdue: e.target.value }))}
                    >
                      <option value="all">All</option>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </div>
                )}

                {/* Filter Settings */}
                <div className="filter-settings" ref={filterSettingsRef}>
                  <button 
                    className="filter-settings-btn"
                    onClick={() => setShowFilterSettings(!showFilterSettings)}
                  >
                    <Filter size={14} />
                    Manage Filters
                  </button>
                  <AnimatePresence>
                    {showFilterSettings && (
                      <motion.div 
                        className="filter-settings-menu"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                      >
                        <div className="filter-settings-header">Manage Filters</div>
                        {FILTER_OPTIONS.map(filter => (
                          <label key={filter.id} className="filter-settings-item">
                            <input
                              type="checkbox"
                              checked={visibleFilters.has(filter.id)}
                              onChange={() => toggleFilterVisibility(filter.id)}
                            />
                            <span className="filter-settings-checkbox">
                              {visibleFilters.has(filter.id) && <Check size={12} />}
                            </span>
                            <span>{filter.label}</span>
                          </label>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Reset Filters Button */}
                <button 
                  className="filter-settings-btn reset-btn"
                  onClick={resetFilters}
                >
                  <RotateCcw size={14} />
                  Reset Filters
                </button>

                {/* Manage Columns (List view only) */}
                {view === 'list' && (
                  <div className="column-manager" ref={columnMenuRef}>
                    <button
                      className="column-manager-btn"
                      onClick={() => setShowColumnMenu(!showColumnMenu)}
                    >
                      <Columns3 size={14} />
                      Manage Columns
                    </button>
                    <AnimatePresence>
                      {showColumnMenu && (
                        <motion.div
                          className="column-menu"
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          <div className="column-menu-header">Drag to reorder columns</div>
                          {columnOrder.map(column => (
                            <div
                              key={column.id}
                              draggable
                              onDragStart={(e) => handleColumnDragStart(e, column.id)}
                              onDragOver={(e) => handleColumnDragOver(e, column.id)}
                              onDragLeave={handleColumnDragLeave}
                              onDrop={(e) => handleColumnDrop(e, column.id)}
                              onDragEnd={handleColumnDragEnd}
                              className={`column-menu-item ${column.required ? 'disabled' : ''} ${draggedColumnId === column.id ? 'dragging' : ''} ${dragOverColumnId === column.id ? 'drag-over' : ''}`}
                            >
                              <span className="column-drag-handle">
                                <GripHorizontal size={14} />
                              </span>
                              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={visibleColumns.has(column.id)}
                                  onChange={() => toggleColumn(column.id)}
                                  disabled={column.required}
                                />
                                <span className="column-checkbox">
                                  {visibleColumns.has(column.id) && <Check size={12} />}
                                </span>
                                <span>{column.label}</span>
                              </label>
                              {column.required && <span className="required-tag">Required</span>}
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
              </div>

              {/* Task Views */}
              {tasksLoading ? (
                <div className="loading-container" style={{ 
                  display: 'flex', 
                  justifyContent: 'center', 
                  alignItems: 'center', 
                  padding: '4rem',
                  color: 'var(--text-muted)'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div className="loading-spinner" style={{
                      width: '40px',
                      height: '40px',
                      border: '3px solid var(--border-color)',
                      borderTopColor: 'var(--primary)',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite',
                      margin: '0 auto 1rem'
                    }} />
                    <p>Loading tasks from CRM...</p>
                  </div>
                </div>
              ) : (
              <AnimatePresence mode="wait">
                {view === 'kanban' ? (
                  <motion.div
                    key="kanban"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <KanbanBoard
                      tasks={filteredTasks}
                      onTaskEdit={handleTaskClick}
                      onTaskDelete={(taskId) => handleTaskDelete([taskId])}
                      onStatusChange={handleStatusChange}
                      onAddTask={() => { setEditingTask(null); setShowModal(true); }}
                      groupBy={kanbanGroupBy}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="list"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* Bulk Action Bar */}
                    {selectedTasks.size > 0 && (
                      <motion.div
                        className="bulk-action-bar"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                      >
                        <div className="bulk-action-left">
                          <span className="selection-count">{selectedTasks.size} selected</span>
                          <button className="bulk-action-clear" onClick={clearSelection}>
                            <X size={14} />
                            Clear
                          </button>
                        </div>
                        <div className="bulk-action-right">
                          {selectedTasks.size === 1 && (
                            <button className="bulk-action-btn edit" onClick={handleBulkEdit}>
                              <Edit2 size={14} />
                              Edit
                            </button>
                          )}
                          <button className="bulk-action-btn delete" onClick={handleBulkDelete}>
                            <Trash2 size={14} />
                            Delete{selectedTasks.size > 1 ? ` (${selectedTasks.size})` : ''}
                          </button>
                        </div>
                      </motion.div>
                    )}
                    <TaskList
                      tasks={filteredTasks}
                      onTaskClick={handleTaskClick}
                      selectedTasks={selectedTasks}
                      onSelectionChange={setSelectedTasks}
                      columnOrder={columnOrder}
                      visibleColumns={visibleColumns}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              )}
            </motion.div>
          )}

        </div>
      </main>

      {/* Task Modal */}
      <AnimatePresence>
        {showModal && (
          <TaskModal
            task={editingTask}
            onClose={() => { setShowModal(false); setEditingTask(null); }}
            onSave={handleTaskSave}
          />
        )}
      </AnimatePresence>

      {/* Task Detail Modal */}
      <AnimatePresence>
        {viewingTask && (
          <TaskDetailModal
            task={viewingTask}
            onClose={() => setViewingTask(null)}
            onEdit={() => {
              handleTaskEdit(viewingTask);
            }}
            onDelete={() => {
              setSelectedTasks(new Set([viewingTask.id]));
              setShowDeleteConfirm(true);
            }}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              className="confirm-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="confirm-dialog-icon">
                <Trash2 size={32} />
              </div>
              <h3 className="confirm-dialog-title">Delete Task{selectedTasks.size > 1 ? 's' : ''}?</h3>
              <p className="confirm-dialog-message">
                Are you sure you want to delete {selectedTasks.size} task{selectedTasks.size > 1 ? 's' : ''}? This action cannot be undone.
              </p>
              <div className="confirm-dialog-actions">
                <button 
                  className="confirm-btn cancel"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </button>
                <button 
                  className="confirm-btn delete"
                  onClick={() => handleTaskDelete(Array.from(selectedTasks))}
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast.visible && (
          <motion.div
            className="toast"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={{ duration: 0.3 }}
          >
            <CheckCircle size={18} />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
