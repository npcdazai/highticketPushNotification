export const maskPhone = (value, opts = {}) => {
  if (value === null || value === undefined) return "";
  const str = String(value).trim();
  if (!str) return "";

  const { keepStart = 2, keepEnd = 4, maskChar = "*" } = opts;

  const match = str.match(/^(\D*)(\d.*)$/);
  if (!match) return str;
  const prefix = match[1];
  const digitsPart = match[2];

  const digits = digitsPart.replace(/\D/g, "");
  if (digits.length <= keepStart + keepEnd) return str;

  const start = digits.slice(0, keepStart);
  const end = digits.slice(-keepEnd);
  const middleLen = digits.length - keepStart - keepEnd;
  return `${prefix}${start}${maskChar.repeat(middleLen)}${end}`;
};

export default maskPhone;