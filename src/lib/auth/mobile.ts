export const SHOP_PHONE = "9912367575";
export const toInternalEmail = (mobile: string) => `${mobile.replace(/\D/g, "")}@bismillah.shop.local`;
export const isIndianMobile = (mobile: string) => /^[6-9]\d{9}$/.test(mobile.replace(/\D/g, ""));
