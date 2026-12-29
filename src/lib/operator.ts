// Platform operator details (Impressum, AGB, AVV). Fill these via environment variables before go-live.
export const OPERATOR = {
  name: process.env.NEXT_PUBLIC_OPERATOR_NAME || 'Frankenberger Media',
  owner: process.env.NEXT_PUBLIC_OPERATOR_OWNER || 'Burim Shkreta',
  street: process.env.NEXT_PUBLIC_OPERATOR_STREET || '[Straße Hausnummer]',
  city: process.env.NEXT_PUBLIC_OPERATOR_CITY || '[PLZ] Mechernich',
  email: process.env.NEXT_PUBLIC_OPERATOR_EMAIL || '[E-Mail]',
  phone: process.env.NEXT_PUBLIC_OPERATOR_PHONE || '[Telefon]',
  vat: process.env.NEXT_PUBLIC_OPERATOR_VAT || '[USt-IdNr. oder Kleinunternehmer-Hinweis]',
};
