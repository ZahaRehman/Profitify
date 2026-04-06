export const EXPENSE_CATEGORY_OPTIONS = [
  { value: "ad_spend_facebook", label: "Facebook Ads" },
  { value: "ad_spend_google", label: "Google Ads" },
  { value: "ad_spend_tiktok", label: "TikTok Ads" },
  { value: "ad_spend_other", label: "Other Ads" },
  { value: "software", label: "Software" },
  { value: "va_staff", label: "VA/Staff" },
  { value: "rent", label: "Rent" },
  { value: "other", label: "Other" }
];

export function expenseCategoryLabel(slug) {
  return EXPENSE_CATEGORY_OPTIONS.find((c) => c.value === slug)?.label ?? slug;
}
