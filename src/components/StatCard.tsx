import { motion } from 'framer-motion';

interface StatCardProps {
  label: string;
  value: number;
  variant: 'primary' | 'success' | 'warning' | 'danger' | 'high';
  onClick?: () => void;
  active?: boolean;
}

export default function StatCard({ label, value, variant, onClick, active }: StatCardProps) {
  return (
    <motion.div
      className={`stat-card ${variant} ${onClick ? 'clickable' : ''} ${active ? 'active' : ''}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, scale: onClick ? 1.02 : 1 }}
      whileTap={onClick ? { scale: 0.98 } : {}}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </motion.div>
  );
}
