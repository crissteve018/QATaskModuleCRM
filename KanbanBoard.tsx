import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, GripVertical } from 'lucide-react';
import { QATask, STATUSES, STATUS_LABELS, PLATFORMS, MODULES, PRIORITIES, TASK_TYPES } from '../types/QATask';
import TaskCard from './TaskCard';

export type KanbanGroupBy = 'status' | 'owner' | 'platform' | 'module' | 'priority' | 'task';

interface KanbanBoardProps {
  tasks: QATask[];
  onTaskEdit: (task: QATask) => void;
  onTaskDelete: (taskId: string) => void;
  onStatusChange: (taskId: string, newStatus: string) => void;
  onAddTask: () => void;
  groupBy?: KanbanGroupBy;
}

// Get column configuration based on groupBy
const getColumnConfig = (groupBy: KanbanGroupBy, tasks: QATask[]) => {
  switch (groupBy) {
    case 'status':
      return {
        columns: STATUSES as readonly string[],
        getLabel: (col: string) => STATUS_LABELS[col] || col,
        // Palette 4: High-Scannable Accent
        getColor: (col: string) => ({
          'yet-to-start': '#0d9488',
          'in-progress': '#3b82f6',
          'on-hold': '#d97706',
          'completed': '#16a34a'
        }[col] || '#0d9488'),
        getTaskValue: (task: QATask) => task.status
      };
    case 'owner':
      const owners = Array.from(new Set(tasks.map(t => t.Owner?.name || 'Unassigned'))).sort();
      return {
        columns: owners,
        getLabel: (col: string) => col,
        getColor: () => '#6b7280',
        getTaskValue: (task: QATask) => task.Owner?.name || 'Unassigned'
      };
    case 'platform':
      return {
        columns: [...PLATFORMS, 'None'] as string[],
        getLabel: (col: string) => col,
        getColor: () => '#6b7280',
        getTaskValue: (task: QATask) => task.Platform === '-None-' ? 'None' : (task.Platform || 'None')
      };
    case 'module':
      return {
        columns: [...MODULES] as string[],
        getLabel: (col: string) => col,
        getColor: () => '#64748b',
        getTaskValue: (task: QATask) => task.Module === '-None-' ? 'NA' : (task.Module || 'NA')
      };
    case 'priority':
      return {
        columns: [...PRIORITIES, 'None'] as string[],
        getLabel: (col: string) => col,
        // Palette 4: muted priority colors
        getColor: (col: string) => ({
          'High': '#78716c',
          'Medium': '#a3a3a3',
          'Low': '#a8a29e',
          'None': '#9ca3af'
        }[col] || '#9ca3af'),
        getTaskValue: (task: QATask) => task.Priority === '-None-' ? 'None' : (task.Priority || 'None')
      };
    case 'task':
      return {
        columns: [...TASK_TYPES] as string[],
        getLabel: (col: string) => col,
        getColor: () => '#0d9488',
        getTaskValue: (task: QATask) => task.Task === '-None-' ? 'Testing' : (task.Task || 'Testing')
      };
    default:
      return {
        columns: STATUSES as readonly string[],
        getLabel: (col: string) => STATUS_LABELS[col] || col,
        getColor: () => '#6b7280',
        getTaskValue: (task: QATask) => task.status
      };
  }
};

export default function KanbanBoard({ tasks, onTaskEdit, onTaskDelete, onStatusChange, onAddTask, groupBy = 'status' }: KanbanBoardProps) {
  const [draggedTask, setDraggedTask] = useState<QATask | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  
  // Column drag state
  const [draggedColumn, setDraggedColumn] = useState<string | null>(null);
  const [dragOverColumnTarget, setDragOverColumnTarget] = useState<string | null>(null);
  const [columnOrder, setColumnOrder] = useState<Record<string, string[]>>({});

  const config = useMemo(() => getColumnConfig(groupBy, tasks), [groupBy, tasks]);

  // Filter columns that have tasks (except for status which shows all)
  const activeColumns = useMemo(() => {
    if (groupBy === 'status') return [...config.columns];
    return config.columns.filter(col => 
      tasks.some(task => config.getTaskValue(task) === col)
    );
  }, [groupBy, config, tasks]);

  // Get ordered columns - use custom order if available, otherwise default
  const orderedColumns = useMemo(() => {
    const customOrder = columnOrder[groupBy];
    if (!customOrder) return activeColumns;
    
    // Filter custom order to only include active columns, then add any new ones
    const orderedActive = customOrder.filter(col => activeColumns.includes(col));
    const newCols = activeColumns.filter(col => !customOrder.includes(col));
    return [...orderedActive, ...newCols];
  }, [activeColumns, columnOrder, groupBy]);

  // Task drag handlers
  const handleDragStart = (e: React.DragEvent, task: QATask) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('type', 'task');
  };

  const handleDragOver = (e: React.DragEvent, column: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!draggedColumn) {
      setDragOverColumn(column);
    }
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = (e: React.DragEvent, column: string) => {
    e.preventDefault();
    if (draggedTask && groupBy === 'status' && draggedTask.status !== column) {
      onStatusChange(draggedTask.id, column);
    }
    setDraggedTask(null);
    setDragOverColumn(null);
  };

  const handleDragEnd = () => {
    setDraggedTask(null);
    setDragOverColumn(null);
  };

  // Column drag handlers
  const handleColumnDragStart = (e: React.DragEvent, column: string) => {
    e.stopPropagation();
    setDraggedColumn(column);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('type', 'column');
  };

  const handleColumnDragOver = (e: React.DragEvent, column: string) => {
    e.preventDefault();
    if (draggedColumn && draggedColumn !== column) {
      setDragOverColumnTarget(column);
    }
  };

  const handleColumnDragLeave = () => {
    setDragOverColumnTarget(null);
  };

  const handleColumnDrop = (e: React.DragEvent, targetColumn: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!draggedColumn || draggedColumn === targetColumn) {
      setDraggedColumn(null);
      setDragOverColumnTarget(null);
      return;
    }

    // Reorder columns
    const newOrder = [...orderedColumns];
    const draggedIndex = newOrder.indexOf(draggedColumn);
    const targetIndex = newOrder.indexOf(targetColumn);
    
    if (draggedIndex !== -1 && targetIndex !== -1) {
      newOrder.splice(draggedIndex, 1);
      newOrder.splice(targetIndex, 0, draggedColumn);
      setColumnOrder(prev => ({ ...prev, [groupBy]: newOrder }));
    }

    setDraggedColumn(null);
    setDragOverColumnTarget(null);
  };

  const handleColumnDragEnd = () => {
    setDraggedColumn(null);
    setDragOverColumnTarget(null);
  };

  return (
    <div className="kanban-board">
      {orderedColumns.map((column, columnIndex) => {
        const columnTasks = tasks.filter(task => config.getTaskValue(task) === column);
        const currentValue = draggedTask ? config.getTaskValue(draggedTask) : null;
        const isDropTarget = dragOverColumn === column && currentValue !== column;
        const isColumnDragTarget = dragOverColumnTarget === column;
        const isColumnDragging = draggedColumn === column;

        return (
          <motion.div
            key={column}
            className={`kanban-column ${isColumnDragging ? 'dragging' : ''} ${isColumnDragTarget ? 'column-drag-over' : ''}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: columnIndex * 0.05 }}
            onDragOver={(e) => {
              handleDragOver(e, column);
              handleColumnDragOver(e, column);
            }}
            onDragLeave={() => {
              handleDragLeave();
              handleColumnDragLeave();
            }}
            onDrop={(e) => {
              if (draggedColumn) {
                handleColumnDrop(e, column);
              } else {
                handleDrop(e, column);
              }
            }}
            style={{
              borderColor: isDropTarget ? 'var(--accent-primary)' : isColumnDragTarget ? 'var(--accent-secondary)' : undefined,
              boxShadow: isDropTarget || isColumnDragTarget ? 'var(--shadow-glow)' : undefined,
              opacity: isColumnDragging ? 0.5 : 1
            }}
          >
            <div 
              className="kanban-column-header"
              draggable
              onDragStart={(e) => handleColumnDragStart(e, column)}
              onDragEnd={handleColumnDragEnd}
            >
              <div className="kanban-column-drag-handle">
                <GripVertical size={14} />
              </div>
              <div className="kanban-column-title">
                <span>{config.getLabel(column)}</span>
              </div>
              <span className="task-count">{columnTasks.length}</span>
            </div>

            <div className="kanban-column-content">
              {columnTasks.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  index={index}
                  onEdit={() => onTaskEdit(task)}
                  onDelete={() => onTaskDelete(task.id)}
                  onDragStart={(e) => handleDragStart(e, task)}
                  onDragEnd={handleDragEnd}
                  isDragging={draggedTask?.id === task.id}
                  groupBy={groupBy}
                />
              ))}
              
              {columnTasks.length === 0 && (
                <div className="empty-state" style={{ padding: '24px 12px' }}>
                  <p className="empty-state-text">No tasks here</p>
                </div>
              )}
            </div>

            {groupBy === 'status' && (
              <button className="add-task-btn" onClick={onAddTask}>
                <Plus size={16} />
                Add Task
              </button>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
