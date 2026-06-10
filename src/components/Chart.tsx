import { motion } from 'framer-motion';

interface ChartData {
  label: string;
  value: number;
  color: string;
}

interface ChartProps {
  title: string;
  data: ChartData[];
}

export default function Chart({ title, data }: ChartProps) {
  const maxValue = Math.max(...data.map(d => d.value), 1);
  
  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3 className="chart-title">{title}</h3>
      </div>
      <div className="chart-content">
        {data.map((item, index) => (
          <motion.div
            key={item.label}
            className="chart-bar"
            data-value={item.value}
            style={{
              background: item.color,
              height: `${(item.value / maxValue) * 100}%`,
              minHeight: item.value > 0 ? '20px' : '4px'
            }}
            initial={{ height: 0 }}
            animate={{ height: `${(item.value / maxValue) * 100}%` }}
            transition={{ delay: index * 0.1, duration: 0.5, ease: 'easeOut' }}
            title={`${item.label}: ${item.value}`}
          />
        ))}
      </div>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        marginTop: '12px',
        fontSize: '11px',
        color: 'var(--text-muted)'
      }}>
        {data.map(item => (
          <span key={item.label} style={{ flex: 1, textAlign: 'center' }}>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
