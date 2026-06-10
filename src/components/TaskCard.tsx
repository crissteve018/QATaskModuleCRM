import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MoreHorizontal, Calendar, MessageSquare, User, Pencil, Trash2 } from 'lucide-react';
import { QATask } from '../types/QATask';
import { format } from 'date-fns';

type KanbanGroupBy = 'status' | 'owner' | 'platform' | 'module' | 'priority' | 'task';

interface TaskCardProps {
  task: QATask;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  isDragging: boolean;
  groupBy?: KanbanGroupBy;
}

export default function TaskCard({ task, index, onEdit, onDelete, onDragStart, onDragEnd, isDragging, groupBy = 'status' }: TaskCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  return (
    <div
      className={`task-card ${isDragging ? 'dragging' : ''}`}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onEdit}
    >
    <motion.div
      className="task-card-inner"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ scale: 1.02 }}
      layout
    >
      <div className="task-card-header">
        <h4 className="task-title">{task.Name}</h4>
        <div className="task-menu-wrapper" ref={menuRef}>
          <button 
            className="task-menu-btn" 
            onClick={(e) => { 
              e.stopPropagation(); 
              setShowMenu(!showMenu);
            }}
          >
            <MoreHorizontal size={16} />
          </button>
          {showMenu && (
            <div className="task-dropdown-menu">
              <button 
                className="task-dropdown-item"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                  onEdit();
                }}
              >
                <Pencil size={14} />
                Edit
              </button>
              <button 
                className="task-dropdown-item task-dropdown-item-danger"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                  if (window.confirm(`Are you sure you want to delete "${task.Name}"?`)) {
                    onDelete();
                  }
                }}
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {task.Description && (
        <p className="task-description">{task.Description}</p>
      )}

      <div className="task-footer">
        <div className="task-meta">
          {task.Created_Time && (
            <span className="task-meta-item">
              <Calendar size={12} />
              {format(new Date(task.Created_Time), 'MMM d')}
            </span>
          )}
          {groupBy !== 'task' && task.Task && task.Task !== '-None-' && (
            <span className="task-meta-item">
              <MessageSquare size={12} />
              {task.Task}
            </span>
          )}
          {groupBy !== 'owner' && task.Owner && (
            <span className="task-meta-item">
              <User size={12} />
              {task.Owner.name}
            </span>
          )}
        </div>
      </div>
    </motion.div>
    </div>
  );
}
