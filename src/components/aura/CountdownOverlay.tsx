"use client";

import { useEffect, useState } from "react";

interface CountdownOverlayProps {
  onComplete: () => void;
}

export function CountdownOverlay({ onComplete }: CountdownOverlayProps) {
  const [count, setCount] = useState(3);

  useEffect(() => {
    const showTwo = window.setTimeout(() => setCount(2), 1000);
    const showOne = window.setTimeout(() => setCount(1), 2000);
    const complete = window.setTimeout(onComplete, 3000);

    return () => {
      window.clearTimeout(showTwo);
      window.clearTimeout(showOne);
      window.clearTimeout(complete);
    };
  }, [onComplete]);

  return (
    <div className="countdown-overlay" aria-live="assertive">
      <p>保持此刻</p>
      <strong key={count}>{count}</strong>
    </div>
  );
}
