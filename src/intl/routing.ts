import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['vi', 'en'],
  defaultLocale: 'vi',
  localePrefix: 'as-needed' // URL sẽ không có prefix cho ngôn ngữ mặc định (vi)
});
