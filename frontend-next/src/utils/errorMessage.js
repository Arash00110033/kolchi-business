function containsPersian(value) {
  return typeof value === "string" && /[\u0600-\u06FF]/.test(value);
}

function flattenErrorValue(value) {
  if (Array.isArray(value)) {
    return value.flatMap(flattenErrorValue);
  }

  if (value && typeof value === "object") {
    return Object.values(value).flatMap(flattenErrorValue);
  }

  return typeof value === "string" ? [value] : [];
}

export function getLocalizedErrorMessage(error, t, fallbackKey) {
  const data = error?.data;

  const candidates = [
    ...(containsPersian(data?.detail) ? [data.detail] : []),
    ...(containsPersian(data) ? [data] : []),
    ...flattenErrorValue(data)
      .filter((value) => containsPersian(value)),
    ...(containsPersian(error?.message) ? [error.message] : []),
  ];

  const message = candidates.find(
    (value) => typeof value === "string" && value.trim()
  );

  if (message?.trim()) {
    return message.trim();
  }

  const raw = JSON.stringify(data || error?.message || "").toLowerCase();

  if (raw.includes("required")) {
    return "این فیلد الزامی است.";
  }

  if (raw.includes("already exists") || raw.includes("unique")) {
    return "این مقدار قبلاً ثبت شده است.";
  }

  if (raw.includes("email")) {
    return "ایمیل معتبر نیست.";
  }

  if (raw.includes("password")) {
    return "رمز عبور معتبر نیست.";
  }

  if (raw.includes("invalid")) {
    return "مقدار واردشده معتبر نیست.";
  }

  return t(fallbackKey);
}