import React from 'react';

export const SkeletonBlock = ({ style = {}, className = '' }) => (
  <div className={`app-skeleton ${className}`} style={style} aria-hidden="true" />
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div aria-label="Loading products" aria-busy="true">
    <style>{`
      @keyframes appSkeletonShimmer { 0% { background-position: -500px 0; } 100% { background-position: 500px 0; } }
      .app-skeleton { background: linear-gradient(90deg, var(--bg-secondary) 25%, var(--bg-tertiary) 50%, var(--bg-secondary) 75%); background-size: 1000px 100%; animation: appSkeletonShimmer 1.35s ease-in-out infinite; border-radius: 8px; }
      @media (prefers-reduced-motion: reduce) { .app-skeleton { animation: none; } }
    `}</style>
    <div className="grid grid-cols-4" style={{ gap: 20 }}>
      {Array.from({ length: count }, (_, i) => <div key={i} style={{ minWidth: 0, padding: 12, border: '1px solid var(--border-light)', borderRadius: 12, background: 'var(--bg-card)' }}>
        <SkeletonBlock style={{ width: '100%', aspectRatio: '1 / 1', marginBottom: 14 }} />
        <SkeletonBlock style={{ width: '82%', height: 14, marginBottom: 9 }} />
        <SkeletonBlock style={{ width: '55%', height: 12, marginBottom: 14 }} />
        <SkeletonBlock style={{ width: '42%', height: 17 }} />
      </div>)}
    </div>
  </div>
);

export const CategoryGridSkeleton = ({ count = 8 }) => (
  <div aria-label="Loading categories" aria-busy="true">
    <style>{`
      @keyframes appCategoryShimmer { 0% { background-position: -500px 0; } 100% { background-position: 500px 0; } }
      .app-skeleton { background: linear-gradient(90deg, var(--bg-secondary) 25%, var(--bg-tertiary) 50%, var(--bg-secondary) 75%); background-size: 1000px 100%; animation: appCategoryShimmer 1.35s ease-in-out infinite; border-radius: 8px; }
      @media (prefers-reduced-motion: reduce) { .app-skeleton { animation: none; } }
    `}</style>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 24, textAlign: 'center' }}>
      {Array.from({length:count},(_,i)=><div key={i} style={{display:'flex',alignItems:'center',flexDirection:'column',gap:12}}><SkeletonBlock style={{width:96,height:96,borderRadius:'50%'}}/><SkeletonBlock style={{width:82,height:14}}/></div>)}
    </div>
  </div>
);

export default SkeletonBlock;
