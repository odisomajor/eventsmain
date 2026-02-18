import React from 'react';

interface AdBannerProps {
  position?: 'header' | 'sidebar' | 'footer' | 'content';
  className?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({ position = 'content', className = '' }) => {
  const getSize = () => {
    switch (position) {
      case 'header':
        return 'h-24 w-full';
      case 'sidebar':
        return 'h-64 w-full';
      case 'footer':
        return 'h-32 w-full';
      case 'content':
      default:
        return 'h-32 w-full';
    }
  };

  return (
    <div className={`bg-gray-100 border border-gray-200 flex items-center justify-center my-4 ${getSize()} ${className}`}>
      <div className="text-center">
        <span className="text-xs text-gray-400 uppercase tracking-wider block mb-1">Advertisement</span>
        <p className="text-gray-500 font-medium">Place Ad Here</p>
      </div>
    </div>
  );
};
