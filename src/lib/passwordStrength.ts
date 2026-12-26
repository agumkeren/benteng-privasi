export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barColor: string;
  textColor: string;
  tip: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return {
      score: 0,
      label: "Belum diisi",
      barColor: "bg-slate-200",
      textColor: "text-slate-500",
      tip: "Gunakan minimal 8 karakter (campuran huruf & angka).",
    };
  }

  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^a-zA-Z0-9]/.test(password)) points += 1;

  if (password.length < 8) {
    return {
      score: 1,
      label: "Terlalu Pendek",
      barColor: "bg-rose-500",
      textColor: "text-rose-700",
      tip: "Tambahkan hingga minimal 8 karakter.",
    };
  }

  if (points <= 2) {
    return {
      score: 2,
      label: "Lemah",
      barColor: "bg-amber-500",
      textColor: "text-amber-800",
      tip: "Tambahkan huruf besar, angka, atau simbol agar lebih sulit ditebak.",
    };
  }

  if (points === 3) {
    return {
      score: 3,
      label: "Cukup Kuat",
      barColor: "bg-teal-500",
      textColor: "text-teal-800",
      tip: "Sudah baik! Lebih kuat lagi jika 12+ karakter atau memakai simbol.",
    };
  }

  return {
    score: 4,
    label: "Sangat Kuat",
    barColor: "bg-emerald-600",
    textColor: "text-emerald-800",
    tip: "Kombinasi password sangat kuat untuk enkripsi lokal.",
  };
}
