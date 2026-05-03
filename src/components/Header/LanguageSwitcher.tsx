'use client';
import React, { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, usePathname } from '@/intl/navigation';
import Image from 'next/image';

const flags: Record<string, string> = {
  vi: '🇻🇳',
  en: '🇬🇧',
};

const LanguageSwitcher = () => {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations('LanguageSwitcher');
  const [isOpen, setIsOpen] = useState(false);

  const switchLocale = (newLocale: string) => {
    router.replace(pathname, { locale: newLocale as 'vi' | 'en' });
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!(event.target as Element).closest('.lang-switcher')) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="lang-switcher relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 py-1 px-2 rounded-md border border-gray-3 bg-gray-1 hover:border-blue ease-out duration-200 text-custom-sm"
        aria-label="Switch Language"
      >
        <span className="text-base leading-none">{flags[locale]}</span>
        <span className="hidden sm:inline text-dark font-medium uppercase text-xs">
          {locale}
        </span>
        <svg
          className={`fill-current text-dark-4 w-3 h-3 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          viewBox="0 0 12 12"
        >
          <path d="M6 8.5L1 3.5h10L6 8.5z" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 bg-white rounded-md shadow-lg border border-gray-3 min-w-[130px] z-[99999] overflow-hidden">
          {(['vi', 'en'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => switchLocale(lang)}
              className={`flex items-center gap-2.5 w-full px-3.5 py-2.5 text-custom-sm hover:bg-gray-1 ease-out duration-150 ${
                locale === lang ? 'bg-blue/5 text-blue font-medium' : 'text-dark'
              }`}
            >
              <span className="text-base leading-none">{flags[lang]}</span>
              <span>{t(lang)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
