/**
 * Logo SOS Tenis Club: usa la imagen oficial (SOS con pelota en la O + TENIS CLUB).
 * La imagen está en src/assets para que se incluya en el build (también singlefile).
 */

import logoImage from '@/assets/logo.png';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  alt?: string;
}

const sizeClasses = {
  sm: 'h-8 w-auto',
  md: 'h-12 w-auto',
  lg: 'h-20 w-auto',
};

export function Logo({ size = 'md', className = '', alt = 'S-O-S TENIS CLUB' }: LogoProps) {
  return (
    <img
      src={logoImage}
      alt={alt}
      className={`${sizeClasses[size]} object-contain ${className}`}
    />
  );
}
