import { useEffect, useState } from 'react';

const COLORS = ['#ffe600', '#ff2ec4', '#00f0ff', '#39ff14', '#b18cff'];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  drift: number;
}

/** Pixel confetti, triggered from anywhere with celebrate(). Hidden when the system asks for reduced motion. */
export default function Confetti() {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const burst = () => {
      const now = Date.now();
      setPieces(
        Array.from({ length: 70 }, (_, i) => ({
          id: now + i,
          left: Math.random() * 100,
          delay: Math.random() * 0.4,
          duration: 1.6 + Math.random() * 1.2,
          color: COLORS[i % COLORS.length],
          drift: (Math.random() - 0.5) * 160,
        })),
      );
      clearTimeout(timer);
      timer = setTimeout(() => setPieces([]), 3200);
    };
    window.addEventListener('afterhours:confetti', burst);
    return () => {
      window.removeEventListener('afterhours:confetti', burst);
      clearTimeout(timer);
    };
  }, []);

  if (pieces.length === 0) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            ['--drift' as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
