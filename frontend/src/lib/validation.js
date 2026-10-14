export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v) => /^[6-9]\d{9}$/.test(v.trim());
export const isStrongPassword = (v) => /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(v);
export const isRegNo = (v) => /^[A-Za-z0-9]{6,15}$/.test(v.trim());
export const isCgpa = (v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 10;

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export function validateFile(file) {
  if (!file) return 'Please choose a file.';
  if (!ACCEPTED_FILE_TYPES.includes(file.type)) return 'Only PDF, JPG or PNG files are accepted.';
  if (file.size >= MAX_FILE_BYTES) return 'File must be smaller than 5 MB.';
  return null;
}

export const hasErrors = (errors) => Object.values(errors).some(Boolean);

export function validatePassword(values, errors) {
  if (!values.password) errors.password = 'Password is required.';
  else if (!isStrongPassword(values.password))
    errors.password = 'Use at least 8 characters with a letter and a number.';
  if (values.confirm !== values.password) errors.confirm = 'Passwords do not match.';
}
