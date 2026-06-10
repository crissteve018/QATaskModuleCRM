import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Columns3, Check, ArrowUp, ArrowDown, ArrowUpDown, GripVertical, GripHorizontal, ChevronLeft, ChevronRight, List, Square, CheckSquare } from 'lucide-react';
import { QATask, STATUS_LABELS } from '../types/QATask';

interface TaskListProps {
  tasks: QATask[];
  onTaskClick: (task: QATask) => void;
  selectedTasks: Set<string>;
  onSelectionChange: (selected: Set<string>) => void;
}

// Define column interface
interface Column {
  id: string;
  label: string;
  required?: boolean;
  sortable?: boolean;
}

// Define sort configuration
type SortDirection = 'asc' | 'desc' | null;
interface SortConfig {
  column: string | null;
  direction: SortDirection;
}

// Define all available columns (default order)
const DEFAULT_COLUMNS: Column[] = [
  { id: 'workboard', label: 'Title', required: true, sortable: false },
  { id: 'owner', label: 'Owner', sortable: true },
  { id: 'platform', label: 'Platform', sortable: true },
  { id: 'module', label: 'Module', sortable: true },
  { id: 'priority', label: 'Priority', sortable: true },
  { id: 'status', label: 'Status', sortable: true },
  { id: 'task', label: 'Task', sortable: true },
  { id: 'description', label: 'Description', sortable: false },
];

const RECORDS_PER_PAGE_OPTIONS = [10, 20, 30, 40, 50, 100];

export default function TaskList({ tasks, onTaskClick, selectedTasks, onSelectionChange }: TaskListProps) {
  const [columnOrder, setColumnOrder] = useState<Column[]>(DEFAULT_COLUMNS);
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set(DEFAULT_COLUMNS.map(c => c.id))
  );
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [sortConfig, setSortConfig] = useState<SortConfig>({ column: null, direction: null });
  const [workboardWidth, setWorkboardWidth] = useState(200);
  const [descriptionWidth, setDescriptionWidth] = useState(250);
  const [resizingColumn, setResizingColumn] = useState<'workboard' | 'description' | null>(null);
  const [draggedColumn, setDraggedColumn] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(100);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  // Handle checkbox click
  const handleCheckboxClick = (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    onSelectionChange(newSelected);
  };

  // Column drag handlers
  const handleColumnDragStart = (e: React.DragEvent, columnId: string) => {
    setDraggedColumn(columnId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleColumnDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    if (draggedColumn && draggedColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleColumnDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleColumnDrop = (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault();
    if (!draggedColumn || draggedColumn === targetColumnId) {
      setDraggedColumn(null);
      setDragOverColumn(null);
      return;
    }

    const newOrder = [...columnOrder];
    const draggedIndex = newOrder.findIndex(c => c.id === draggedColumn);
    const targetIndex = newOrder.findIndex(c => c.id === targetColumnId);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      const [removed] = newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, removed);
      setColumnOrder(newOrder);
    }

    setDraggedColumn(null);
    setDragOverColumn(null);
  };

  const handleColumnDragEnd = () => {
    setDraggedColumn(null);
    setDragOverColumn(null);
  };

  // Handle column resize
  const handleResizeStart = useCallback((e: React.MouseEvent, column: 'workboard' | 'description') => {
    e.preventDefault();
    e.stopPropagation();
    setResizingColumn(column);
    startXRef.current = e.clientX;
    startWidthRef.current = column === 'workboard' ? workboardWidth : descriptionWidth;
  }, [workboardWidth, descriptionWidth]);

  useEffect(() => {
    if (!resizingColumn) return;

    const handleMouseMove = (e: MouseEvent) => {
      const diff = e.clientX - startXRef.current;
      const newWidth = Math.max(120, Math.min(500, startWidthRef.current + diff));
      if (resizingColumn === 'workboard') {
        setWorkboardWidth(newWidth);
      } else {
        setDescriptionWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setResizingColumn(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingColumn]);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowColumnMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleColumn = (columnId: string) => {
    const column = DEFAULT_COLUMNS.find(c => c.id === columnId);
    if (column?.required) return; // Can't hide required columns
    
    setVisibleColumns(prev => {
      const next = new Set(prev);
      if (next.has(columnId)) {
        next.delete(columnId);
      } else {
        next.add(columnId);
      }
      return next;
    });
  };

  const isColumnVisible = (columnId: string) => visibleColumns.has(columnId);

  const getStatusBadgeStyle = (status: string) => {
    // Palette 4: High-Scannable Accent - muted status badges
    const styles: Record<string, { bg: string; color: string }> = {
      'yet-to-start': { bg: '#0d9488', color: 'white' },
      'in-progress': { bg: '#3b82f6', color: 'white' },
      'on-hold': { bg: '#d97706', color: 'white' },
      'completed': { bg: '#16a34a', color: 'white' }
    };
    return styles[status] || styles['yet-to-start'];
  };

  // Handle sort
  const handleSort = (columnId: string) => {
    const column = DEFAULT_COLUMNS.find(c => c.id === columnId);
    if (!column?.sortable) return;
    
    setSortConfig(prev => {
      if (prev.column !== columnId) {
        return { column: columnId, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { column: columnId, direction: 'desc' };
      }
      return { column: null, direction: null };
    });
  };

  // Get sort icon for a column
  const getSortIcon = (columnId: string) => {
    const column = DEFAULT_COLUMNS.find(c => c.id === columnId);
    if (!column?.sortable) return null;
    
    if (sortConfig.column !== columnId) {
      return <ArrowUpDown size={12} className="sort-icon inactive" />;
    }
    if (sortConfig.direction === 'asc') {
      return <ArrowUp size={12} className="sort-icon active" />;
    }
    return <ArrowDown size={12} className="sort-icon active" />;
  };

  // Sort tasks
  const sortedTasks = useMemo(() => {
    if (!sortConfig.column || !sortConfig.direction) return tasks;
    
    const sorted = [...tasks].sort((a, b) => {
      let aVal: string = '';
      let bVal: string = '';
      
      switch (sortConfig.column) {
        case 'owner':
          aVal = a.Owner?.name || '';
          bVal = b.Owner?.name || '';
          break;
        case 'platform':
          aVal = a.Platform || '';
          bVal = b.Platform || '';
          break;
        case 'module':
          aVal = a.Module || '';
          bVal = b.Module || '';
          break;
        case 'priority':
          const priorityOrder: Record<string, number> = { 'High': 3, 'Medium': 2, 'Low': 1 };
          return sortConfig.direction === 'asc' 
            ? (priorityOrder[a.Priority || ''] || 0) - (priorityOrder[b.Priority || ''] || 0)
            : (priorityOrder[b.Priority || ''] || 0) - (priorityOrder[a.Priority || ''] || 0);
        case 'status':
          const statusOrder: Record<string, number> = { 'todo': 1, 'in-progress': 2, 'review': 3, 'done': 4 };
          return sortConfig.direction === 'asc' 
            ? (statusOrder[a.status] || 0) - (statusOrder[b.status] || 0)
            : (statusOrder[b.status] || 0) - (statusOrder[a.status] || 0);
        case 'task':
          aVal = a.Task || '';
          bVal = b.Task || '';
          break;
        default:
          return 0;
      }
      
      const comparison = aVal.localeCompare(bVal);
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
    
    return sorted;
  }, [tasks, sortConfig]);

  // Pagination calculations
  const totalRecords = sortedTasks.length;
  const totalPages = Math.ceil(totalRecords / recordsPerPage);
  const startRecord = totalRecords === 0 ? 0 : (currentPage - 1) * recordsPerPage + 1;
  const endRecord = Math.min(currentPage * recordsPerPage, totalRecords);

  // Paginated tasks
  const paginatedTasks = useMemo(() => {
    const start = (currentPage - 1) * recordsPerPage;
    return sortedTasks.slice(start, start + recordsPerPage);
  }, [sortedTasks, currentPage, recordsPerPage]);

  // Reset to page 1 when records per page changes or when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [recordsPerPage, tasks.length]);

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Generate dynamic grid template based on visible columns and order
  const gridTemplate = useMemo(() => {
    const columnWidths: Record<string, string> = {
      workboard: `var(--workboard-width)`,
      owner: '70px',
      platform: '90px',
      module: '90px',
      priority: '80px',
      severity: '80px',
      status: '100px',
      task: '120px',
      description: `var(--description-width)`
    };
    
    return columnOrder
      .filter(col => isColumnVisible(col.id))
      .map(col => columnWidths[col.id] || '100px')
      .join(' ');
  }, [columnOrder, visibleColumns]);

  return (
    <motion.div
      className="task-list"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Column Management Header */}
      <div className="task-list-toolbar">
        <div className="toolbar-left"></div>
        <div className="toolbar-right">
        <div className="column-manager" ref={menuRef}>
          <button 
            className="column-manager-btn"
            onClick={() => setShowColumnMenu(!showColumnMenu)}
          >
            <Columns3 size={16} />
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
                    className={`column-menu-item ${column.required ? 'disabled' : ''} ${draggedColumn === column.id ? 'dragging' : ''} ${dragOverColumn === column.id ? 'drag-over' : ''}`}
                  >
                    <span className="column-drag-handle">
                      <GripHorizontal size={14} />
                    </span>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={isColumnVisible(column.id)}
                        onChange={() => toggleColumn(column.id)}
                        disabled={column.required}
                      />
                      <span className="column-checkbox">
                        {isColumnVisible(column.id) && <Check size={12} />}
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
        </div>
      </div>

      <div className="task-list-container" style={{ '--workboard-width': `${workboardWidth}px`, '--description-width': `${descriptionWidth}px`, '--grid-template': gridTemplate } as React.CSSProperties}>
        <div className="task-list-header">
          {columnOrder.map(column => {
            if (!isColumnVisible(column.id)) return null;
            
            switch (column.id) {
              case 'workboard':
                return (
                  <span key={column.id} className="col-workboard frozen" style={{ width: workboardWidth }}>
                    Title
                    <span className="resize-handle" onMouseDown={(e) => handleResizeStart(e, 'workboard')}>
                      <GripVertical size={12} />
                    </span>
                  </span>
                );
              case 'description':
                return (
                  <span key={column.id} className="col-description" style={{ width: descriptionWidth }}>
                    Description
                    <span className="resize-handle" onMouseDown={(e) => handleResizeStart(e, 'description')}>
                      <GripVertical size={12} />
                    </span>
                  </span>
                );
              default:
                return (
                  <span key={column.id} className="col-sortable" onClick={() => handleSort(column.id)}>
                    {column.label} {getSortIcon(column.id)}
                  </span>
                );
            }
          })}
        </div>
      
      {paginatedTasks.map((task, index) => {
        const statusStyle = getStatusBadgeStyle(task.status);
        const isSelected = selectedTasks.has(task.id);
        const showCheckbox = hoveredRow === task.id || isSelected;
        
        return (
          <motion.div
            key={task.id}
            className={`task-list-row ${isSelected ? 'selected' : ''}`}
            onClick={() => onTaskClick(task)}
            onMouseEnter={() => setHoveredRow(task.id)}
            onMouseLeave={() => setHoveredRow(null)}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.02 }}
            style={{ cursor: 'pointer' }}
          >
            {columnOrder.map(column => {
              if (!isColumnVisible(column.id)) return null;
              
              switch (column.id) {
                case 'workboard':
                  return (
                    <span key={column.id} className="task-list-workboard frozen" style={{ width: workboardWidth, maxWidth: workboardWidth }}>
                      <span 
                        className={`row-checkbox ${showCheckbox ? 'visible' : ''}`}
                        onClick={(e) => handleCheckboxClick(e, task.id)}
                      >
                        {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                      </span>
                      <span className="workboard-content">
                        {task.Name || '-'}
                      </span>
                    </span>
                  );
                case 'owner':
                  return <span key={column.id} className="task-list-owner">{task.Owner?.name || '-'}</span>;
                case 'platform':
                  return (
                    <span key={column.id} className="task-list-text">
                      {task.Platform && task.Platform !== '-None-' ? task.Platform : '-'}
                    </span>
                  );
                case 'module':
                  return (
                    <span key={column.id} className="task-list-text">
                      {task.Module && task.Module !== '-None-' ? task.Module : '-'}
                    </span>
                  );
                case 'priority':
                  return (
                    <span key={column.id}>
                      {task.Priority && task.Priority !== '-None-' ? (
                        task.Priority === 'High' ? (
                          <span className="badge priority-high">{task.Priority}</span>
                        ) : (
                          <span className="task-list-text">{task.Priority}</span>
                        )
                      ) : '-'}
                    </span>
                  );
                case 'status':
                  return (
                    <span key={column.id}>
                      {task.status === 'in-progress' ? (
                        <span className="badge" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                          {STATUS_LABELS[task.status]}
                        </span>
                      ) : (
                        <span className="task-list-text">{STATUS_LABELS[task.status]}</span>
                      )}
                    </span>
                  );
                case 'task':
                  return (
                    <span key={column.id} className="task-list-text">
                      {task.Task && task.Task !== '-None-' ? task.Task : '-'}
                    </span>
                  );
                case 'description':
                  return (
                    <span key={column.id} className="task-list-description" style={{ width: descriptionWidth, maxWidth: descriptionWidth }}>
                      {task.Description || '-'}
                    </span>
                  );
                default:
                  return null;
              }
            })}
          </motion.div>
        );
      })}
      </div>

      {/* Footer with Pagination */}
      <div className="task-list-footer">
        <div className="footer-left">
          <span className="total-records">Total Records {totalRecords}</span>
        </div>
        <div className="footer-right">
          <div className="records-per-page">
            <List size={14} />
            <span>Records Per Page</span>
            <select
              value={recordsPerPage}
              onChange={(e) => setRecordsPerPage(Number(e.target.value))}
              className="records-select"
            >
              {RECORDS_PER_PAGE_OPTIONS.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          
          <div className="page-navigation">
            <button
              className="page-nav-btn"
              onClick={handlePrevPage}
              disabled={currentPage === 1}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="page-info">{startRecord} to {endRecord}</span>
            <button
              className="page-nav-btn"
              onClick={handleNextPage}
              disabled={currentPage >= totalPages}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {paginatedTasks.length === 0 && (
        <div className="empty-state">
          <p className="empty-state-title">No tasks found</p>
          <p className="empty-state-text">Try adjusting your filters or create a new task.</p>
        </div>
      )}
    </motion.div>
  );
}
