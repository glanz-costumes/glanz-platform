"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useAnimation, useMotionValue, animate } from "framer-motion";
import { Gift, CircleSlash } from "lucide-react";

export interface SpinWheelSlice {
  id: string;
  label: string;
  color: string;
  result_type: 'coupon' | 'no_win';
  coupon_id?: string;
}

interface SpinWheelProps {
  slices: SpinWheelSlice[];
  winningSliceId?: string | null;
  onFinished?: (slice: SpinWheelSlice) => void;
  size?: number;
  isSpinning?: boolean;
}

const SpinWheel: React.FC<SpinWheelProps> = ({
  slices,
  winningSliceId,
  onFinished,
  size = 400,
  isSpinning = false,
}) => {
  const controls = useAnimation();
  const rotation = useMotionValue(0);
  const [hasLanded, setHasLanded] = useState(false);
  const [colorSeed] = useState(() => Math.floor(Math.random() * 50));
  const totalSlices = slices.length;
  const anglePerSlice = 360 / totalSlices;

  const defaultPalette = [
    "#F26A6A",
    "#56C0BC",
    "#F1CE3E",
    "#68C07D",
    "#9157B5",
    "#5D9CEC",
    "#F39C3D",
    "#EC6FA9",
  ];

  const displaySlices = slices.map((slice, index) => ({
    ...slice,
    displayColor: defaultPalette[(index + colorSeed) % defaultPalette.length],
  }));

  const getTextColor = (hexColor: string) => {
    const hex = hexColor.replace("#", "");
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? "#1F2937" : "#FFFFFF";
  };

  // We want to animate from any current rotation to a new winning rotation
  useEffect(() => {
    if (isSpinning && winningSliceId) {
      setHasLanded(false);
      const winningIndex = displaySlices.findIndex((s) => s.id === winningSliceId);
      if (winningIndex === -1) return;

      // Calculate destination angle
      // 1. Minimum 5 full spins (1800 deg) for "excitement"
      // 2. The slice needs to land at the top (0 deg / 360 deg)
      // Since SVG rotates clockwise, a slice at index 'i' is located at angle: i * anglePerSlice to (i+1) * anglePerSlice
      // To bring it to the top (which is technically -90deg in some SVG coordinates, but let's assume 0 is top),
      // we need to rotate by: (360 - (winningIndex * anglePerSlice + anglePerSlice / 2))
      
      const extraSpins = 360 * 6; // 6 full rotations
      const winningAngle = 360 - (winningIndex * anglePerSlice + anglePerSlice / 2);
      const currentRotation = rotation.get();
      const targetRotation = currentRotation + extraSpins + (winningAngle - (currentRotation % 360));

      animate(rotation, targetRotation, {
        duration: 8,
        ease: [0.25, 0.1, 0.25, 1], // Ease-out cubic-bezier for a natural stop
        onComplete: () => {
          setHasLanded(true);
          if (onFinished) {
            onFinished(displaySlices[winningIndex]);
          }
        },
      });
    }
  }, [isSpinning, winningSliceId, displaySlices, rotation, onFinished, anglePerSlice]);

  const renderSlices = () => {
    return displaySlices.map((slice, i) => {
      const startAngle = i * anglePerSlice;
      const endAngle = (i + 1) * anglePerSlice;
      
      // Calculate SVG path for the arc
      const x1 = 50 + 50 * Math.cos((Math.PI * (startAngle - 90)) / 180);
      const y1 = 50 + 50 * Math.sin((Math.PI * (startAngle - 90)) / 180);
      const x2 = 50 + 50 * Math.cos((Math.PI * (endAngle - 90)) / 180);
      const y2 = 50 + 50 * Math.sin((Math.PI * (endAngle - 90)) / 180);

      const largeArcFlag = anglePerSlice > 180 ? 1 : 0;
      const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

      return (
        <g key={slice.id}>
          <path
            d={pathData}
            fill={slice.displayColor}
            stroke="#FFFFFF"
            strokeWidth="0.65"
            className="transition-colors duration-300"
          />
          <g transform={`rotate(${startAngle + anglePerSlice / 2}, 50, 50)`}>
             <text
                x="50"
                y="16"
                fill={getTextColor(slice.displayColor)}
                fontSize="4.3"
                fontWeight="bold"
                textAnchor="middle"
                style={{ userSelect: 'none' }}
                transform="rotate(0, 50, 15)"
              >
                {slice.label}
              </text>
              {slice.result_type === 'coupon' ? (
                 <text
                    x="50"
                    y="23"
                    textAnchor="middle"
                    fontSize="5"
                    style={{ userSelect: "none" }}
                  >
                    🎟️
                  </text>
              ) : (
                 <text
                    x="50"
                    y="23"
                    textAnchor="middle"
                    fontSize="5"
                    style={{ userSelect: "none" }}
                  >
                    🔁
                  </text>
              )}
          </g>
        </g>
      );
    });
  };

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: size, height: size }}>
      {/* Outer Ring */}
      <div 
        className="absolute inset-0 rounded-full border-[10px] border-purple-200/70"
        style={{ background: "radial-gradient(circle, #ffffff 55%, #f6ecff 100%)" }}
      />

      <div className="absolute inset-[5px] rounded-full border-[5px] border-white" />

      {/* Decorative dots */}
      {Array.from({ length: 20 }).map((_, i) => {
        const dotColors = ["#EC6FA9", "#5D9CEC", "#68C07D", "#F1CE3E", "#F39C3D", "#B65BDC"];
        const angle = (i / 20) * Math.PI * 2;
        const radius = size * 0.47;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        return (
          <span
            key={`dot-${i}`}
            className="absolute rounded-full"
            style={{
              width: 7,
              height: 7,
              left: `calc(50% + ${x}px - 3.5px)`,
              top: `calc(50% + ${y}px - 3.5px)`,
              backgroundColor: dotColors[i % dotColors.length],
              boxShadow: "0 0 0 2px #fff",
              zIndex: 20,
            }}
          />
        );
      })}

      {/* The Wheel */}
      <motion.svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-xl relative z-10"
        style={{ rotate: rotation }}
      >
        <circle cx="50" cy="50" r="50" fill="#FFFFFF" />
        
        {/* Slices */}
        {renderSlices()}
        
        {/* Center Cap */}
        <circle cx="50" cy="50" r="8.5" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="0.5" />
        <circle cx="50" cy="50" r="6.7" fill="#F9FAFB" />
        <text x="50" y="52.2" textAnchor="middle" fontSize="7">🎁</text>
      </motion.svg>

      {/* Pointer/Indicator */}
      <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-30">
        <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-b-[22px] border-l-transparent border-r-transparent border-b-pink-500 drop-shadow-[0_4px_10px_rgba(236,72,153,0.4)]" />
        <div className="mx-auto mt-1 w-2.5 h-2.5 rounded-full bg-purple-500" />
      </div>
    </div>
  );
};

export default SpinWheel;
