'use client';

export function Loader({ className = '' }: { className?: string }) {
  return (
    <div className={`loader-container ${className}`}>
      <div className="loader-orbital">
        <div className="loader-slice"><span className="loader-dot loader-dot-a1" /><span className="loader-dot loader-dot-a2" /></div>
        <div className="loader-slice"><span className="loader-dot loader-dot-b1" /><span className="loader-dot loader-dot-b2" /></div>
        <div className="loader-slice"><span className="loader-dot loader-dot-c1" /><span className="loader-dot loader-dot-c2" /></div>
        <div className="loader-slice"><span className="loader-dot loader-dot-d1" /><span className="loader-dot loader-dot-d2" /></div>
        <div className="loader-slice"><span className="loader-dot loader-dot-e1" /><span className="loader-dot loader-dot-e2" /></div>
        <div className="loader-slice"><span className="loader-dot loader-dot-f1" /><span className="loader-dot loader-dot-f2" /></div>
      </div>
      <style>{`
        .loader-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .loader-orbital {
          --uib-size: 45px;
          --uib-speed: 2.5s;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: var(--uib-size);
          width: var(--uib-size);
        }
        .loader-slice {
          position: relative;
          height: calc(var(--uib-size) / 6);
          width: 100%;
        }
        .loader-dot {
          position: absolute;
          top: 0;
          left: calc(50% - var(--uib-size) / 12);
          height: 100%;
          width: calc(100% / 6);
          border-radius: 50%;
          background-color: #1e40af;
          flex-shrink: 0;
          animation: loader-orbit var(--uib-speed) linear infinite;
        }
        .loader-dot-a1, .loader-dot-b1, .loader-dot-c1, .loader-dot-d1, .loader-dot-e1, .loader-dot-f1 {
          animation-delay: calc(var(--uib-speed) / -6 * 0);
        }
        .loader-dot-a2, .loader-dot-b2, .loader-dot-c2, .loader-dot-d2, .loader-dot-e2, .loader-dot-f2 {
          animation-delay: calc(var(--uib-speed) / -2 + var(--uib-speed) / -6 * 0);
        }
        .loader-dot-b1 { animation-delay: calc(var(--uib-speed) / -6 * 1); }
        .loader-dot-b2 { animation-delay: calc(var(--uib-speed) / -2 + var(--uib-speed) / -6 * 1); }
        .loader-dot-c1 { animation-delay: calc(var(--uib-speed) / -6 * 2); }
        .loader-dot-c2 { animation-delay: calc(var(--uib-speed) / -2 + var(--uib-speed) / -6 * 2); }
        .loader-dot-d1 { animation-delay: calc(var(--uib-speed) / -6 * 3); }
        .loader-dot-d2 { animation-delay: calc(var(--uib-speed) / -2 + var(--uib-speed) / -6 * 3); }
        .loader-dot-e1 { animation-delay: calc(var(--uib-speed) / -6 * 4); }
        .loader-dot-e2 { animation-delay: calc(var(--uib-speed) / -2 + var(--uib-speed) / -6 * 4); }
        .loader-dot-f1 { animation-delay: calc(var(--uib-speed) / -6 * 5); }
        .loader-dot-f2 { animation-delay: calc(var(--uib-speed) / -2 + var(--uib-speed) / -6 * 5); }
        @keyframes loader-orbit {
          0%   { transform: translateX(calc(var(--uib-size) * 0.25)) scale(0.73684); opacity: 0.65; }
          25%  { transform: translateX(0%) scale(0.47368); opacity: 0.3; }
          50%  { transform: translateX(calc(var(--uib-size) * -0.25)) scale(0.73684); opacity: 0.65; }
          75%  { transform: translateX(0%) scale(1); opacity: 1; }
          100% { transform: translateX(calc(var(--uib-size) * 0.25)) scale(0.73684); opacity: 0.65; }
        }
      `}</style>
    </div>
  );
}
