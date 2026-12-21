// Règles de validation des formulaires : fonctions pures (faciles à tester).
// Chaque validateur renvoie un message d'erreur en français, ou null si la valeur est valide.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN = 8;

// Accepte la virgule décimale (« 12,5 ») comme le point. Renvoie NaN si invalide.
export function parseNumber(value) {
  if (typeof value === 'number') return value;
  const text = String(value ?? '').trim().replace(',', '.');
  if (text === '') return NaN;
  return Number(text);
}

export function validateName(value) {
  const name = String(value ?? '').trim();
  if (!name) return 'Le nom est obligatoire.';
  if (name.length < 2) return 'Le nom doit contenir au moins 2 caractères.';
  if (name.length > 60) return 'Le nom est trop long (60 caractères maximum).';
  return null;
}

export function validateEmail(value) {
  const email = String(value ?? '').trim();
  if (!email) return "L'adresse e-mail est obligatoire.";
  if (!EMAIL_RE.test(email)) return 'Saisissez une adresse e-mail valide.';
  return null;
}

export function validatePassword(value) {
  const password = String(value ?? '');
  if (!password) return 'Le mot de passe est obligatoire.';
  if (password.length < PASSWORD_MIN) {
    return `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`;
  }
  return null;
}

export function validateConfirm(password, confirm) {
  if (!confirm) return 'Confirmez le mot de passe.';
  if (password !== confirm) return 'Les mots de passe ne correspondent pas.';
  return null;
}

// Niveau 0 (vide), 1 (faible), 2 (moyen), 3 (fort).
export function passwordStrength(value) {
  const password = String(value ?? '');
  if (!password) return { level: 0, label: '' };
  let score = 0;
  if (password.length >= PASSWORD_MIN) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (password.length < PASSWORD_MIN || score <= 1) return { level: 1, label: 'Faible' };
  if (score <= 3) return { level: 2, label: 'Moyen' };
  return { level: 3, label: 'Fort' };
}

// Valide un champ numérique. Options : label, min, max, required, integer.
export function validateNumber(value, { label = 'Cette valeur', min = 0, max, required = true, integer = false } = {}) {
  const isEmpty = String(value ?? '').trim() === '';
  if (isEmpty) return required ? `${label} : saisissez un nombre.` : null;
  const n = parseNumber(value);
  if (!Number.isFinite(n)) return `${label} : saisissez un nombre valide.`;
  if (integer && !Number.isInteger(n)) return `${label} doit être un nombre entier.`;
  if (n < min) return `${label} doit être supérieur ou égal à ${min}.`;
  if (max !== undefined && n > max) return `${label} ne peut pas dépasser ${max}.`;
  return null;
}

export function validateBarcode(value) {
  const code = String(value ?? '').trim();
  if (!code) return 'Saisissez un code-barres.';
  if (!/^\d{8,14}$/.test(code)) return 'Le code-barres doit contenir de 8 à 14 chiffres.';
  return null;
}

export function validateGrams(value) {
  return validateNumber(value, { label: 'La quantité', min: 1, max: 5000 });
}

export function validateWeight(value) {
  return validateNumber(value, { label: 'Le poids', min: 20, max: 400 });
}

// Ajout rapide : nom, calories, protéines (facultatives).
export function validateQuickAdd({ name, kcal, protein }) {
  const errors = {};
  const nameError = validateName(name);
  if (nameError) errors.name = nameError.replace('Le nom', "Le nom de l'aliment");
  const kcalError = validateNumber(kcal, { label: 'Les calories', min: 0, max: 5000 });
  if (kcalError) errors.kcal = kcalError;
  const proteinError = validateNumber(protein, { label: 'Les protéines', min: 0, max: 500, required: false });
  if (proteinError) errors.protein = proteinError;
  return errors;
}

// Création d'un produit : toutes les valeurs nutritionnelles sont pour 100 g.
export function validateProductForm(form) {
  const errors = {};
  const barcodeError = validateBarcode(form.barcode);
  if (barcodeError) errors.barcode = barcodeError;

  const name = String(form.name ?? '').trim();
  if (!name) errors.name = 'Le nom du produit est obligatoire.';
  else if (name.length > 80) errors.name = 'Le nom est trop long (80 caractères maximum).';

  const servingError = validateNumber(form.servingQuantity, { label: 'La portion', min: 1, max: 2000 });
  if (servingError) errors.servingQuantity = servingError;

  const kcalError = validateNumber(form.kcal, { label: 'Les calories', min: 0, max: 900 });
  if (kcalError) errors.kcal = kcalError;

  const per100 = { label: undefined, min: 0, max: 100 };
  const proteinError = validateNumber(form.protein, { ...per100, label: 'Les protéines' });
  if (proteinError) errors.protein = proteinError;
  const carbsError = validateNumber(form.carbs, { ...per100, label: 'Les glucides' });
  if (carbsError) errors.carbs = carbsError;
  const fatError = validateNumber(form.fat, { ...per100, label: 'Les lipides' });
  if (fatError) errors.fat = fatError;
  const sugarError = validateNumber(form.sugar, { ...per100, label: 'Le sucre', required: false });
  if (sugarError) errors.sugar = sugarError;
  const saltError = validateNumber(form.salt, { ...per100, label: 'Le sel', required: false });
  if (saltError) errors.salt = saltError;

  if (!proteinError && !carbsError && !fatError) {
    const total = parseNumber(form.protein) + parseNumber(form.carbs) + parseNumber(form.fat);
    if (total > 100) errors.macros = 'Protéines + glucides + lipides ne peuvent pas dépasser 100 g pour 100 g.';
  }
  if (!sugarError && !carbsError && String(form.sugar ?? '').trim() !== '') {
    if (parseNumber(form.sugar) > parseNumber(form.carbs)) {
      errors.sugar = 'Le sucre ne peut pas dépasser les glucides.';
    }
  }
  return errors;
}
