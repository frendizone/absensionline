export function SkeletonCard({ isDark }) {
  const bg = isDark ? '#1e293b' : '#e2e8f0';
  return (
    <div style={{
      background: isDark ? '#1e293b' : 'white', padding: '20px',
      borderRadius: '16px', marginBottom: '12px', overflow: 'hidden'
    }}>
      {[1, 2, 3].map(i => (
        <div key={i} style={{
          height: '14px', background: bg, borderRadius: '6px', marginBottom: '10px',
          width: i === 1 ? '60%' : i === 2 ? '90%' : '40%',
          backgroundImage: `linear-gradient(90deg, ${bg} 0%, ${isDark ? '#334155' : '#f1f5f9'} 50%, ${bg} 100%)`,
          backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite'
        }} />
      ))}
    </div>
  );
}

export function SkeletonStat({ isDark }) {
  const bg = isDark ? '#1e293b' : '#e2e8f0';
  return (
    <div style={{
      flex: 1, height: '80px', borderRadius: '16px',
      backgroundImage: `linear-gradient(90deg, ${bg} 0%, ${isDark ? '#334155' : '#f1f5f9'} 50%, ${bg} 100%)`,
      backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite'
    }} />
  );
}