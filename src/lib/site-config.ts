export const OFFICE_PHONE_DISPLAY =
  process.env.NEXT_PUBLIC_OFFICE_PHONE || "+91 99522 04542";

export const OFFICE_PHONE_HREF = `tel:${OFFICE_PHONE_DISPLAY.replace(/[^+\d]/g, "")}`;

export const OFFICE_EMAIL =
  process.env.NEXT_PUBLIC_OFFICE_EMAIL || "support@galaxyinsurance.in";
