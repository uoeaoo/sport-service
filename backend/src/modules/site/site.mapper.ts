import type { BannerSlideDocument } from './schemas/banner.schema';
import type { FaqItemDocument } from './schemas/faq-item.schema';
import type { SiteSettingsDocument } from './schemas/site-settings.schema';

export function bannerView(banner: BannerSlideDocument) {
  return {
    id: banner._id.toString(),
    title: banner.title,
    subtitle: banner.subtitle ?? '',
    imageUrl: banner.imageUrl,
    imageAlt: banner.imageAlt ?? '',
    textColor: banner.textColor,
    badgeText: banner.badgeText ?? '',
    badgeTextColor: banner.badgeTextColor,
    badgeBackgroundColor: banner.badgeBackgroundColor,
    badgeBorderColor: banner.badgeBorderColor ?? '',
    buttons: (banner.buttons ?? []).map((button) => ({
      label: button.label,
      href: button.href,
      style: button.style,
    })),
    isActive: banner.isActive,
    sortOrder: banner.sortOrder,
  };
}

export function faqView(item: FaqItemDocument) {
  return {
    id: item._id.toString(),
    question: item.question,
    answer: item.answer,
    isActive: item.isActive,
    sortOrder: item.sortOrder,
  };
}

export function settingsView(settings: SiteSettingsDocument) {
  return {
    phones: settings.phones ?? [],
    emails: settings.emails ?? [],
    addresses: settings.addresses ?? [],
    schedule: settings.schedule ?? [],
    socials: settings.socials ?? [],
    mapAddress: settings.mapAddress ?? '',
  };
}
