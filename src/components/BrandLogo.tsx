import React, { useState } from 'react';
import { APP_CONFIG } from '../config/appConfig';

export interface BrandLogoProps {
  /**
   * "header": compacto horizontal (emblema 3D con placa sutil + texto IQ UIS).
   * "compact": solo emblema 3D cuadrado (ideal móvil o favicon in-app).
   * "full": logotipo 3D completo (engrane + ciclo hexagonal + matraz + texto IQ UIS).
   */
  variant?: 'header' | 'compact' | 'full';
  className?: string;
}

const FallbackMark: React.FC<{ sizeClass: string }> = ({ sizeClass }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={sizeClass}
  >
    <polygon
      points="32,4 56,18 56,46 32,60 8,46 8,18"
      stroke="#00A859"
      strokeWidth="4.5"
      fill="#0F172A"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="32" r="9" fill="#F59E0B" />
    <circle cx="32" cy="12" r="3.2" fill="#F59E0B" />
    <circle cx="49" cy="22" r="3.2" fill="#F59E0B" />
    <circle cx="49" cy="42" r="3.2" fill="#F59E0B" />
    <circle cx="32" cy="52" r="3.2" fill="#F59E0B" />
    <circle cx="15" cy="42" r="3.2" fill="#F59E0B" />
    <circle cx="15" cy="22" r="3.2" fill="#F59E0B" />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'header', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (variant === 'full') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl p-2 bg-white/95 dark:bg-slate-100/95 ring-1 ring-slate-200 dark:ring-amber-400/25 shadow-xs dark:shadow-[0_0_24px_rgba(0,168,89,0.22)] ${className}`}
      >
        {imgError ? (
          <div className="flex flex-col items-center gap-2 p-4">
            <FallbackMark sizeClass="w-16 h-16" />
            <span className="font-display font-bold tracking-wider text-slate-900">
              {APP_CONFIG.APP_NAME}
            </span>
          </div>
        ) : (
          <img
            src={APP_CONFIG.LOGO_FULL_PATH}
            alt="Logotipo 3D IQ UIS"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain"
          />
        )}
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <span
        className={`inline-flex items-center justify-center w-9 h-9 rounded-lg p-0.5 bg-white/95 dark:bg-slate-100/95 ring-1 ring-slate-200 dark:ring-amber-400/30 shadow-xs dark:shadow-[0_0_14px_rgba(0,168,89,0.28)] shrink-0 ${className}`}
      >
        {imgError ? (
          <FallbackMark sizeClass="w-7 h-7" />
        ) : (
          <img
            src={APP_CONFIG.LOGO_MARK_PATH}
            alt="IQ UIS"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain"
          />
        )}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl p-0.5 bg-white dark:bg-slate-100/95 ring-1 ring-slate-200/90 dark:ring-amber-400/30 shadow-xs dark:shadow-[0_0_16px_rgba(0,168,89,0.25)] shrink-0">
        {imgError ? (
          <FallbackMark sizeClass="w-8 h-8" />
        ) : (
          <img
            src={APP_CONFIG.LOGO_MARK_PATH}
            alt="Logotipo IQ UIS"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain"
          />
        )}
      </span>
      <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
        {APP_CONFIG.APP_NAME}
      </span>
    </span>
  );
};
