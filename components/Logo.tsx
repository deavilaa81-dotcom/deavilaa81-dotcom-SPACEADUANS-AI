
import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'full' | 'icon';
  color?: 'white' | 'blue';
  src?: string;
}

const Logo: React.FC<LogoProps> = ({ className = '', size = 'md', variant = 'full', color = 'blue', src }) => {
  const sizes = {
    sm: 'h-6',
    md: 'h-10',
    lg: 'h-16'
  };

  if (src) {
    return (
      <div className={`flex items-center ${className}`}>
        <img src={src} alt="Logo" className={`${sizes[size]} object-contain`} />
      </div>
    );
  }

  const textColor = color === 'white' ? 'text-white' : 'text-[#004797]';
  const primaryColor = color === 'white' ? 'fill-white' : 'fill-[#004797]';
  const secondaryColor = color === 'white' ? 'fill-white/60' : 'fill-[#808080]';

  return (
    <div className={`flex items-center ${className}`}>
      {variant === 'full' && (
        <span className={`font-black italic tracking-tighter uppercase ${textColor} ${size === 'lg' ? 'text-4xl' : size === 'md' ? 'text-2xl' : 'text-lg'} leading-none`}>
          Space
        </span>
      )}
      <svg 
        viewBox="0 0 100 100" 
        className={`${sizes[size]} ${variant === 'full' ? 'ml-1 mb-2' : ''}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Trapezoid shape */}
        <path 
          d="M10 20 L85 10 L95 70 L20 85 Z" 
          className={primaryColor}
        />
        {/* Grey wave/curve */}
        <path 
          d="M15 45 C 40 35, 60 55, 90 40 L92 55 C 60 70, 40 50, 18 60 Z" 
          className={secondaryColor}
        />
      </svg>
    </div>
  );
};

export default Logo;
