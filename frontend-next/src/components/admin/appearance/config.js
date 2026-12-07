const PAGES = {
  home: "خانه",
  categories: "دسته‌بندی‌ها",
  products: "محصولات",
  product: "محصول",
  cart: "سبد خرید",
};

const DEVICES = {
  desktop: "دسکتاپ",
  tablet: "تبلت",
  mobile: "موبایل",
};

const HIGHLIGHT_MAP = {
  primary: {
    label: "رنگ اصلی",
    description: "دکمه‌ها و عناصر اصلی فروشگاه",
  },
  primaryHover: {
    label: "رنگ حالت شناور",
    description: "رنگ دکمه‌ها و لینک‌ها هنگام قرار گرفتن نشانگر",
  },
  secondary: {
    label: "رنگ فرعی",
    description: "نشان‌ها و عناصر تأکیدی فروشگاه",
  },
  hero: {
    label: "رنگ بخش اصلی",
    description: "بخش اصلی و برجسته صفحه فروشگاه",
  },
  background: {
    label: "پس‌زمینه",
    description: "پس‌زمینه اصلی صفحات فروشگاه",
  },
  surface: {
    label: "سطح",
    description: "سربرگ، کارت‌ها و سطوح اصلی",
  },
  surfaceMuted: {
    label: "سطح کم‌رنگ",
    description: "بخش‌های فرعی و نواحی آرام‌تر",
  },
  foreground: {
    label: "رنگ متن",
    description: "متن اصلی فروشگاه",
  },
  border: {
    label: "حاشیه",
    description: "خطوط دور کارت‌ها و اجزای فروشگاه",
  },
  muted: {
    label: "متن کم‌رنگ",
    description: "توضیحات و متن‌های فرعی",
  },
  radius: {
    label: "گردی گوشه‌ها",
    description: "گردی گوشه کارت‌ها، دکمه‌ها و اجزای فروشگاه",
  },
  cardStyle: {
    label: "سبک کارت",
    description: "ظاهر کارت‌های محصول",
  },
  buttonStyle: {
    label: "سبک دکمه",
    description: "ظاهر دکمه‌های فروشگاه",
  },
};

const COLOR_FIELDS = [
  ["primary", "رنگ اصلی", "دکمه‌ها، لینک‌ها و عناصر مهم"],
  ["primaryHover", "رنگ حالت شناور", "رنگ دکمه هنگام قرار گرفتن موس"],
  ["secondary", "رنگ مکمل", "برچسب، تأکیدها و جزئیات"],
  ["hero", "رنگ بخش شعار", "پس‌زمینه بخش اصلی و پیام اصلی صفحه"],
  ["background", "پس‌زمینه", "فضای اصلی اطراف محتوا"],
  ["surface", "سطح کارت‌ها", "کارت، منو و پنل‌های اصلی"],
  ["surfaceMuted", "سطح ملایم", "بخش‌های فرعی و پس‌زمینه‌های نرم"],
  ["foreground", "رنگ متن", "عنوان‌ها و متن‌های اصلی"],
  ["border", "رنگ حاشیه", "خطوط و مرز کارت‌ها"],
  ["muted", "متن کم‌رنگ", "توضیحات و متن‌های فرعی"],
];

export { PAGES, DEVICES, HIGHLIGHT_MAP, COLOR_FIELDS };
