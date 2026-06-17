import React from 'react';

interface EvaClubLogoProps {
  className?: string;
  centered?: boolean;
}

export const EvaClubLogo: React.FC<EvaClubLogoProps> = ({ className = "h-10 w-auto", centered = false }) => {
  return (
    <svg
      className={className}
      viewBox="0 0 160 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x={centered ? "50%" : "0"}
        textAnchor={centered ? "middle" : "start"}
        y="27"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontWeight="900"
        fontSize="28"
        letterSpacing="-0.03em"
      >
        <tspan fill="#ffffff">EVA</tspan>
        <tspan fill="#2563eb">club</tspan>
      </text>
    </svg>
  );
};
