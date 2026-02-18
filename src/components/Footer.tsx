import React from 'react';
import { useTranslation } from 'react-i18next';

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between">
          <div className="flex justify-center space-x-6 md:order-2">
            <a href="#" className="text-gray-400 hover:text-gray-500">
              {t('footer.about')}
            </a>
            <a href="#" className="text-gray-400 hover:text-gray-500">
              {t('footer.contact')}
            </a>
            <a href="#" className="text-gray-400 hover:text-gray-500">
              {t('footer.privacy')}
            </a>
            <a href="#" className="text-gray-400 hover:text-gray-500">
              {t('footer.terms')}
            </a>
          </div>
          <div className="mt-8 md:mt-0 md:order-1">
            <p className="text-center text-base text-gray-400">
              {t('footer.copyright')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
