import React from 'react';
import { Bike, Car, Footprints } from 'lucide-react';
import { TravelMode } from '../../utils/routeUtils';

interface TravelModeIconProps {
  mode: TravelMode;
  size?: number;
  className?: string;
}

export function MotoIcon({
  size = 16,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="5.5" cy="17" r="3" />
      <circle cx="18.5" cy="17" r="3" />
      <path d="M5.5 17h4.5l3-6h3.5l2 6" />
      <path d="M9 11h4l1.5-3.5H17" />
      <path d="M12.5 11L9.5 9H6" />
    </svg>
  );
}

export function TravelModeIcon({
  mode,
  size = 16,
  className = '',
}: TravelModeIconProps) {
  switch (mode) {
    case 'motorcycle':
      return <MotoIcon size={size} className={className} />;
    case 'cycling':
      return <Bike size={size} className={className} />;
    case 'walking':
      return <Footprints size={size} className={className} />;
    default:
      return <Car size={size} className={className} />;
  }
}
