import { motion } from 'framer-motion';
import { X, Edit2, Trash2, User, Calendar, Tag, Layout, Link as LinkIcon, FileText, AlertTriangle, ExternalLink, CheckSquare } from 'lucide-react';
import { QATask, STATUS_LABELS } from '../types/QATask';

const SHOW_ISSUE_FIELDS = import.meta.env.VITE_SHOW_ISSUE_FIELDS === 'true';

// Declare ZOHO SDK types
declare const ZOHO: {
  CRM: {
    UI: {
      Record: {
        open: (params: { Entity: string; RecordID: string }) => Promise<void>;
      };
    };
  };
};

interface TaskDetailModalProps {
  task: QATask;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function TaskDetailModal({ task, onClose, onEdit, onDelete }: TaskDetailModalProps) {
  // Open any CRM record by entity and ID
  const openCrmRecord = (entity: string, recordId: string) => {
    if (typeof ZOHO !== 'undefined' && ZOHO.CRM?.UI?.Record?.open) {
      ZOHO.CRM.UI.Record.open({ Entity: entity, RecordID: recordId })
        .then(() => console.log(`[TaskDetailModal] Opened ${entity} record:`, recordId))
        .catch((err: Error) => console.error('[TaskDetailModal] Failed to open record:', err));
    } else {
      console.warn('[TaskDetailModal] ZOHO SDK not available');
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    const styles: Record<string, { bg: string; color: string }> = {
      'yet-to-start': { bg: '#0d9488', color: 'white' },
      'in-progress': { bg: '#3b82f6', color: 'white' },
      'on-hold': { bg: '#d97706', color: 'white' },
      'completed': { bg: '#16a34a', color: 'white' }
    };
    return styles[status] || styles['yet-to-start'];
  };

  const getPriorityStyle = (priority: string) => {
    if (priority === 'High') return { background: '#ef4444', color: 'white' };
    if (priority === 'Medium') return { background: '#f59e0b', color: 'white' };
    return { background: '#6b7280', color: 'white' };
  };

  const statusStyle = getStatusBadgeStyle(task.status);

  const DetailRow = ({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: React.ElementType }) => (
    <div className="detail-row">
      <div className="detail-label">
        {Icon && <Icon size={14} />}
        <span>{label}</span>
      </div>
      <div className="detail-value">{value || '-'}</div>
    </div>
  );

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="modal-content detail-modal"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <h2 className="modal-title">Task Details</h2>
          <div className="modal-header-actions">
            <motion.button
              className="icon-btn edit-btn"
              onClick={onEdit}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              title="Edit Task"
            >
              <Edit2 size={18} />
            </motion.button>
            <motion.button
              className="icon-btn delete-btn"
              onClick={onDelete}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              title="Delete Task"
            >
              <Trash2 size={18} />
            </motion.button>
            <motion.button
              className="modal-close"
              onClick={onClose}
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
            >
              <X size={20} />
            </motion.button>
          </div>
        </div>

        {/* Body */}
        <div className="modal-body detail-body">
          {/* Title Section */}
          <div className="detail-section title-section">
            <h3 className="task-detail-title">{task.Name}</h3>
            <span className="badge" style={{ background: statusStyle.bg, color: statusStyle.color }}>
              {STATUS_LABELS[task.status]}
            </span>
          </div>

          {/* Description */}
          {task.Description && (
            <div className="detail-section">
              <div className="detail-section-title">Description</div>
              <p className="task-detail-description">{task.Description}</p>
            </div>
          )}

          {/* Key Info Grid */}
          <div className="detail-section">
            <div className="detail-section-title">Task Information</div>
            <div className="detail-grid">
              <DetailRow label="Owner" value={task.Owner?.name} icon={User} />
              <DetailRow label="Platform" value={task.Platform !== '-None-' ? task.Platform : '-'} icon={Layout} />
              <DetailRow label="Module" value={task.Module !== '-None-' ? task.Module : '-'} icon={Tag} />
              <DetailRow label="Task Type" value={task.Task !== '-None-' ? task.Task : '-'} icon={FileText} />
              <DetailRow 
                label="Priority" 
                value={task.Priority && task.Priority !== '-None-' ? (
                  <span className="badge" style={{ ...getPriorityStyle(task.Priority), fontSize: '11px', padding: '2px 8px' }}>
                    {task.Priority}
                  </span>
                ) : '-'} 
                icon={AlertTriangle}
              />
            </div>
          </div>

          {/* Workboard & Feature */}
          {(task.Associated_Workboard || task.Feature) && (
            <div className="detail-section">
              <div className="detail-section-title">Associated Items</div>
              <div className="detail-grid">
                {task.Associated_Workboard && (
                  <div className="detail-row">
                    <div className="detail-label">
                      <Layout size={14} />
                      <span>Workboard</span>
                    </div>
                    <div className="detail-value workboard-value">
                      <span>{task.Associated_Workboard.name}</span>
                      {task.Associated_Workboard.id && (
                        <button
                          className="navigate-btn"
                          onClick={() => openCrmRecord('Backlogs', task.Associated_Workboard!.id)}
                          title="View Workboard item"
                        >
                          <ExternalLink size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {task.Feature && (
                  <DetailRow label="Feature" value={task.Feature} icon={Tag} />
                )}
              </div>
            </div>
          )}

          {/* Release Info */}
          {(task.Mac_Release_V || task.Win_Release_Ver) && (
            <div className="detail-section">
              <div className="detail-section-title">Release Information</div>
              <div className="detail-grid">
                {task.Mac_Release_V && typeof task.Mac_Release_V === 'object' && (
                  <div className="detail-row">
                    <div className="detail-label">
                      <Calendar size={14} />
                      <span>Mac Release</span>
                    </div>
                    <div className="detail-value workboard-value">
                      <span>{task.Mac_Release_V.name}</span>
                      {task.Mac_Release_V.id && (
                        <button
                          className="navigate-btn"
                          onClick={() => openCrmRecord('MAC_Releases', task.Mac_Release_V!.id)}
                          title="View Mac Release"
                        >
                          <ExternalLink size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {task.Win_Release_Ver && typeof task.Win_Release_Ver === 'object' && (
                  <div className="detail-row">
                    <div className="detail-label">
                      <Calendar size={14} />
                      <span>Windows Release</span>
                    </div>
                    <div className="detail-value workboard-value">
                      <span>{task.Win_Release_Ver.name}</span>
                      {task.Win_Release_Ver.id && (
                        <button
                          className="navigate-btn"
                          onClick={() => openCrmRecord('Releases', task.Win_Release_Ver!.id)}
                          title="View Windows Release"
                        >
                          <ExternalLink size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mac Work Items */}
          {task.Work_Items && task.Work_Items.length > 0 && (
            <div className="detail-section">
              <div className="detail-section-title">Mac Work Items ({task.Work_Items.length})</div>
              <div className={`work-items-list ${task.Work_Items.length > 5 ? 'scrollable' : ''}`}>
                {task.Work_Items.map((item, idx) => (
                  <div key={idx} className="work-item-tag">
                    <CheckSquare size={12} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mac Issues */}
          {SHOW_ISSUE_FIELDS && task.Mac_Issues && task.Mac_Issues.length > 0 && (
            <div className="detail-section">
              <div className="detail-section-title">Mac Issues ({task.Mac_Issues.length})</div>
              <div className={`work-items-list ${task.Mac_Issues.length > 5 ? 'scrollable' : ''}`}>
                {task.Mac_Issues.map((item, idx) => (
                  <div key={idx} className="work-item-tag issue-tag">
                    <AlertTriangle size={12} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Win Work Items */}
          {task.Win_Work_Items && task.Win_Work_Items.length > 0 && (
            <div className="detail-section">
              <div className="detail-section-title">Win Work Items ({task.Win_Work_Items.length})</div>
              <div className={`work-items-list ${task.Win_Work_Items.length > 5 ? 'scrollable' : ''}`}>
                {task.Win_Work_Items.map((item, idx) => (
                  <div key={idx} className="work-item-tag">
                    <CheckSquare size={12} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Win Issues */}
          {SHOW_ISSUE_FIELDS && task.Win_Issues && task.Win_Issues.length > 0 && (
            <div className="detail-section">
              <div className="detail-section-title">Win Issues ({task.Win_Issues.length})</div>
              <div className={`work-items-list ${task.Win_Issues.length > 5 ? 'scrollable' : ''}`}>
                {task.Win_Issues.map((item, idx) => (
                  <div key={idx} className="work-item-tag issue-tag">
                    <AlertTriangle size={12} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dates */}
          {(task.Start_Date || task.End_Date) && (
            <div className="detail-section">
              <div className="detail-section-title">Timeline</div>
              <div className="detail-grid">
                {task.Start_Date && <DetailRow label="Start Date" value={task.Start_Date} icon={Calendar} />}
                {task.End_Date && <DetailRow label="End Date" value={task.End_Date} icon={Calendar} />}
              </div>
            </div>
          )}

          {/* Links & Attachments */}
          {(task.Relevant_Link || task.Comments) && (
            <div className="detail-section">
              <div className="detail-section-title">Additional Information</div>
              <div className="detail-grid single-column">
                {task.Relevant_Link && (
                  <DetailRow 
                    label="Relevant Link" 
                    value={
                      <a href={task.Relevant_Link} target="_blank" rel="noopener noreferrer" className="detail-link">
                        {task.Relevant_Link}
                      </a>
                    } 
                    icon={LinkIcon} 
                  />
                )}
                {task.Comments && <DetailRow label="Comments" value={task.Comments} icon={FileText} />}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
