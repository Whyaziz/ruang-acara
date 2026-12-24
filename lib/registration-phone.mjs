import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export function normalizeRegistrationPhone(value) {
  const input = value.trim();
  if (!/^\+?[0-9 ()-]+$/.test(input)) return null;

  const digits = input.replace(/\D/g, "");
  const dialed = input.startsWith("+") || digits.startsWith("62") ? `+${digits}`
    : digits.startsWith("00") ? `+${digits.slice(2)}`
      : digits;
  const phone = parsePhoneNumberFromString(dialed, { defaultCountry: "ID", extract: false });
  return phone?.isValid() ? phone.number.slice(1) : null;
}
