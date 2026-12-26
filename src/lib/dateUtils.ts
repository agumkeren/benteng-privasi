export function formatTanggalIndonesia(date: Date = new Date()): string {
  const bulan = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const d = String(date.getDate()).padStart(2, "0");
  const m = bulan[date.getMonth()];
  const y = date.getFullYear();
  return `${d} ${m} ${y}`;
}

export function formatTanggalPendek(date: Date = new Date()): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function formatTanggalFile(date: Date = new Date()): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${y}-${m}-${d}`;
}

export function formatTanggalISOInput(date: Date = new Date()): string {
  return formatTanggalFile(date);
}

export function getExpiryStatus(expiryDate?: string): {
  label: string;
  tone: "normal" | "warning" | "danger";
} | null {
  if (!expiryDate) return null;
  const parsed = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.ceil(
    (parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return {
      label: `Kedaluwarsa ${Math.abs(diffDays)} hari lalu`,
      tone: "danger",
    };
  }
  if (diffDays === 0) {
    return {
      label: "Kedaluwarsa hari ini",
      tone: "danger",
    };
  }
  if (diffDays <= 30) {
    return {
      label: `Kedaluwarsa dalam ${diffDays} hari`,
      tone: "warning",
    };
  }
  return {
    label: `Berlaku s/d ${formatTanggalIndonesia(parsed)}`,
    tone: "normal",
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
