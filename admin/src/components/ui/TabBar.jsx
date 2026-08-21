import { useRef, useState, useEffect, useLayoutEffect } from 'react';

/**
 * Animated tab bar with sliding background indicator.
 *
 * @param {Array<{key: string, label: string, icon?: React.ComponentType, count?: number}>} tabs
 * @param {string}   activeKey  - Currently active tab key
 * @param {function} onChange   - Called with new key
 */
export default function TabBar({ tabs = [], activeKey, onChange }) {
  const containerRef = useRef(null);
  const tabRefs = useRef({});
  const [indicatorStyle, setIndicatorStyle] = useState({});

  const updateIndicator = () => {
    const container = containerRef.current;
    const activeTab = tabRefs.current[activeKey];
    if (!container || !activeTab) return;

    const containerRect = container.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();

    setIndicatorStyle({
      left: tabRect.left - containerRect.left,
      top: tabRect.top - containerRect.top,
      width: tabRect.width,
      height: tabRect.height,
    });
  };

  useLayoutEffect(() => {
    updateIndicator();
  }, [activeKey]);

  useEffect(() => {
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeKey]);

  return (
    <div className="tab-bar" ref={containerRef}>
      {/* Sliding indicator */}
      <div
        className="tab-bar-indicator"
        style={{
          ...indicatorStyle,
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />

      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            ref={el => tabRefs.current[tab.key] = el}
            onClick={() => onChange(tab.key)}
            className={`tab-bar-item ${isActive ? 'active' : ''}`}
          >
            <span className="inline-flex items-center gap-1.5">
              {Icon && <Icon size={15} />}
              {tab.label}
              {tab.count !== undefined && (
                <span className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                  isActive ? 'bg-ink text-paper' : 'bg-surface-3 text-muted'
                }`}>
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
