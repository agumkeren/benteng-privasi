export type RiskLevel = "rendah" | "waspada" | "tinggi";

export type IndicatorSeverity = "tinggi" | "sedang" | "info";

export interface RiskIndicator {
  id: string;
  category: "tautan" | "peniruan" | "pola_pesan";
  title: string;
  detail: string;
  evidence?: string;
  severity: IndicatorSeverity;
  points: number;
  cardSummary: string;
}

export interface ScamAnalysisResult {
  score: number;
  level: RiskLevel;
  headline: string;
  summary: string;
  indicators: RiskIndicator[];
  extractedUrls: string[];
  safetyActions: string[];
  cardPoints: string[];
}

export interface DemoCase {
  id: string;
  label: string;
  shortDesc: string;
  sampleText: string;
}

export const DEMO_CASES: DemoCase[] = [
  {
    id: "undangan-apk",
    label: "Undangan .apk",
    shortDesc: "Modus file aplikasi berkedok undangan nikah",
    sampleText:
      "Assalamualaikum Bapak/Ibu, kami mengundang kehadiran pada acara pernikahan putra kami minggu ini. Silakan buka detail lokasi & foto undangan digital di sini: https://undangan-nikah-resmi.xyz/Undangan_Pernikahan_Digital.apk Mohon segera dibuka ya, terima kasih.",
  },
  {
    id: "loker-klik-like",
    label: "Lowongan Kerja Klik-Like",
    shortDesc: "Modus tugas like/subscribe berbayar instan",
    sampleText:
      "Halo kak! Lowongan kerja part-time online dari HP, cukup kerjakan tugas like & subscribe YouTube/TikTok dibayar Rp 50.000 - Rp 500.000 per hari! Langsung cair ke DANA tanpa syarat ribet. Daftar segera sebelum kuota hari ini habis di https://bit.ly/kerja-like-cair24 atau hubungi admin WA 0812-0000-5678 (deposit tugas ke BCA 1234567890).",
  },
  {
    id: "phishing-bank",
    label: "Phishing Bank",
    shortDesc: "Modus perubahan tarif bank & minta OTP",
    sampleText:
      "PERINGATAN PENTING BANK BCA: Terdeteksi perubahan skema tarif transaksi Rp 150.000/bulan pada rekening Anda mulai hari ini. Jika tidak setuju, segera batalkan dan masukkan kode OTP pada formulir konfirmasi resmi di https://bca-klik-verifikasi.top/batal-tarif atau http://103.45.67.89/verifikasi sebelum akun diblokir otomatis dalam 1x24 jam.",
  },
];

const SHORTLINK_DOMAINS = [
  "bit.ly",
  "tinyurl.com",
  "s.id",
  "cutt.ly",
  "t.ly",
  "rb.gy",
  "shorturl.at",
  "rebrand.ly",
  "is.gd",
  "ow.ly",
  "goo.gl",
  "tiny.cc",
  "surl.li",
  "v.gd",
  "bitly.com",
  "linktr.ee",
  "clck.ru",
];

const RISKY_TLDS = [
  ".xyz",
  ".top",
  ".click",
  ".site",
  ".online",
  ".buzz",
  ".tk",
  ".ml",
  ".ga",
  ".cf",
  ".gq",
  ".icu",
  ".vip",
  ".pw",
  ".cc",
  ".loan",
  ".cam",
  ".work",
  ".shop",
  ".info",
  ".cfd",
  ".sbs",
  ".rest",
  ".monster",
];

interface BrandEntry {
  name: string;
  aliases: string[];
  officialDomains: string[];
}

const INDONESIAN_BRANDS: BrandEntry[] = [
  {
    name: "BCA",
    aliases: ["bca", "klikbca", "mybca", "halobca", "bcadigital"],
    officialDomains: ["bca.co.id", "klikbca.com", "bcadigital.co.id"],
  },
  {
    name: "BRI",
    aliases: ["bri", "brimo", "bankbri", "ib-bri"],
    officialDomains: ["bri.co.id"],
  },
  {
    name: "Mandiri",
    aliases: ["mandiri", "bankmandiri", "livin", "livinmandiri"],
    officialDomains: ["bankmandiri.co.id"],
  },
  {
    name: "BNI",
    aliases: ["bni", "bankbni", "wondr", "bnimobile"],
    officialDomains: ["bni.co.id"],
  },
  {
    name: "BSI",
    aliases: ["bsi", "bankbsi", "bsimobile", "byond"],
    officialDomains: ["bankbsi.co.id"],
  },
  {
    name: "BPJS",
    aliases: ["bpjs", "bpjskesehatan", "bpjstk", "jkn"],
    officialDomains: ["bpjs-kesehatan.go.id", "bpjsketenagakerjaan.go.id"],
  },
  {
    name: "DJP / Pajak / Coretax",
    aliases: ["djp", "pajak", "coretax", "djponline", "npwp", "kemenkeu"],
    officialDomains: ["pajak.go.id", "kemenkeu.go.id"],
  },
  {
    name: "Bea Cukai",
    aliases: ["beacukai", "bc", "ceisa"],
    officialDomains: ["beacukai.go.id"],
  },
  {
    name: "JNE",
    aliases: ["jne", "jneexpress"],
    officialDomains: ["jne.co.id"],
  },
  {
    name: "J&T Express",
    aliases: ["jnt", "j&t", "jetexpress", "jntexpress"],
    officialDomains: ["jet.co.id", "jtexpress.id"],
  },
  {
    name: "Pos Indonesia",
    aliases: ["posindonesia", "pospay", "kantorpos"],
    officialDomains: ["posindonesia.co.id"],
  },
  {
    name: "SiCepat",
    aliases: ["sicepat", "sicepatreks"],
    officialDomains: ["sicepat.com"],
  },
  {
    name: "DANA",
    aliases: ["dana", "danakaget", "dompetdana"],
    officialDomains: ["dana.id"],
  },
  {
    name: "Shopee",
    aliases: ["shopee", "shopeepay", "spaylater"],
    officialDomains: ["shopee.co.id", "shopee.com", "shp.ee"],
  },
  {
    name: "Gojek / GoPay",
    aliases: ["gojek", "gopay"],
    officialDomains: ["gojek.com", "gopay.co.id"],
  },
  {
    name: "OVO",
    aliases: ["ovo", "ovopay"],
    officialDomains: ["ovo.id"],
  },
  {
    name: "Tokopedia",
    aliases: ["tokopedia", "tokped"],
    officialDomains: ["tokopedia.com"],
  },
  {
    name: "PLN",
    aliases: ["pln", "plnmobile"],
    officialDomains: ["pln.co.id"],
  },
  {
    name: "Polri / ETLE",
    aliases: ["polri", "etle", "tilang", "korlantas"],
    officialDomains: ["polri.go.id"],
  },
];

function normalizeLeet(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a");
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function isOfficialDomain(host: string, brand: BrandEntry): boolean {
  const cleanHost = host.toLowerCase().replace(/^www\./, "");
  return brand.officialDomains.some(
    (official) => cleanHost === official || cleanHost.endsWith(`.${official}`)
  );
}

function isIpAddress(host: string): boolean {
  const ipv4Regex = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  if (!ipv4Regex.test(host)) return false;
  return host.split(".").every((octet) => {
    const num = Number(octet);
    return num >= 0 && num <= 255;
  });
}

function extractUrls(text: string): string[] {
  const found = new Set<string>();

  // Standard http/https URLs
  const protocolRegex = /https?:\/\/[^\s<>"')]+/gi;
  let match: RegExpExecArray | null;
  while ((match = protocolRegex.exec(text)) !== null) {
    found.add(match[0].replace(/[.,;!?]+$/, ""));
  }

  // Bare domains (e.g. bit.ly/abc, bca-verifikasi.xyz/login)
  const bareDomainRegex =
    /(?:^|[\s(])((?:[a-zA-Z0-9-]+\.)+(?:com|co\.id|id|go\.id|net|org|xyz|top|click|site|online|ly|gy|at|gd|cc|tk|ml|ga|cf|gq|icu|vip|pw|shop|info|work|cam|loan|ee|me)(?:\/[^\s<>"')]*)?)/gi;
  while ((match = bareDomainRegex.exec(text)) !== null) {
    const candidate = match[1].replace(/[.,;!?]+$/, "");
    const lower = candidate.toLowerCase();
    // Skip file names that look like .apk or .pdf or emails
    if (lower.endsWith(".apk") && !candidate.includes("/")) continue;
    const alreadyCovered = Array.from(found).some((u) =>
      u.toLowerCase().includes(lower)
    );
    if (!alreadyCovered) {
      found.add(`https://${candidate}`);
    }
  }

  return Array.from(found);
}

function safeParseUrl(raw: string): URL | null {
  try {
    return new URL(raw);
  } catch {
    try {
      return new URL(`https://${raw}`);
    } catch {
      return null;
    }
  }
}

export function analyzeScamText(rawInput: string): ScamAnalysisResult {
  const text = rawInput.trim();
  const lowerText = text.toLowerCase();
  const indicators: RiskIndicator[] = [];
  const seenIds = new Set<string>();

  const addIndicator = (indicator: RiskIndicator) => {
    if (seenIds.has(indicator.id)) return;
    seenIds.add(indicator.id);
    indicators.push(indicator);
  };

  const extractedUrls = extractUrls(text);

  // 1. Analyze extracted URLs
  for (const rawUrl of extractedUrls) {
    const parsed = safeParseUrl(rawUrl);
    if (!parsed) continue;

    const host = parsed.hostname.toLowerCase();
    const fullLower = rawUrl.toLowerCase();

    // Direct IP address
    if (isIpAddress(host)) {
      addIndicator({
        id: `ip-${host}`,
        category: "tautan",
        title: "Tautan Menggunakan Alamat IP Langsung",
        detail:
          "Situs resmi bank atau instansi tidak menggunakan alamat angka IP langsung seperti ini. Pola ini sangat sering dipakai halaman phishing sementara.",
        evidence: host,
        severity: "tinggi",
        points: 40,
        cardSummary: "Tautan memakai alamat angka IP langsung (bukan domain resmi).",
      });
    }

    // Hidden shortlink
    const matchedShortlink = SHORTLINK_DOMAINS.find(
      (s) => host === s || host.endsWith(`.${s}`)
    );
    if (matchedShortlink) {
      addIndicator({
        id: `shortlink-${matchedShortlink}`,
        category: "tautan",
        title: "Tautan Pemendek (Shortlink) Menyembunyikan Tujuan Asli",
        detail: `Layanan pemendek tautan (${matchedShortlink}) sering dimanfaatkan untuk menyembunyikan alamat situs penipuan agar tidak langsung terlihat.`,
        evidence: rawUrl,
        severity: "sedang",
        points: 25,
        cardSummary:
          "Memakai tautan pendek (shortlink) yang menyembunyikan alamat asli.",
      });
    }

    // Risky TLD
    const matchedTld = RISKY_TLDS.find((tld) => host.endsWith(tld));
    if (matchedTld) {
      addIndicator({
        id: `risky-tld-${matchedTld}`,
        category: "tautan",
        title: `Akhiran Domain Berisiko (${matchedTld})`,
        detail: `Domain berakhiran ${matchedTld} sering digunakan dalam kampanye phishing/scam karena murah dan mudah dibuat secara massal.`,
        evidence: host,
        severity: "sedang",
        points: 25,
        cardSummary: `Memakai akhiran domain rawan penyalahgunaan (${matchedTld}).`,
      });
    }

    // Executable / APK inside URL
    if (/\.(apk|exe|scr|bat|msi)(\?|$|#)/i.test(parsed.pathname + parsed.search)) {
      addIndicator({
        id: "url-apk-file",
        category: "tautan",
        title: "Tautan Mengarah ke File Aplikasi Berbahaya (.apk/.exe)",
        detail:
          "Tautan langsung mengarah ke file pemasangan aplikasi (.apk). Memasang file .apk dari pesan tak dikenal berisiko pencurian SMS OTP dan akses m-banking.",
        evidence: rawUrl,
        severity: "tinggi",
        points: 55,
        cardSummary: "Mengirim tautan file aplikasi (.apk) yang berisiko mencuri OTP.",
      });
    }

    // Punycode or @ credential trick
    if (host.includes("xn--") || fullLower.includes("@")) {
      addIndicator({
        id: `obfuscated-url-${host}`,
        category: "tautan",
        title: "Tautan Menggunakan Karakter Samaran / Simbol @",
        detail:
          "Tautan mengandung teknik penyamaran alamat (punycode atau simbol @) yang bisa mengelabui pengguna agar mengira menuju situs resmi.",
        evidence: rawUrl,
        severity: "tinggi",
        points: 35,
        cardSummary: "Alamat tautan disamarkan dengan karakter khusus.",
      });
    }

    // Non-HTTPS link
    if (parsed.protocol === "http:") {
      addIndicator({
        id: `http-insecure-${host}`,
        category: "tautan",
        title: "Tautan Tidak Terenkripsi (HTTP Biasa)",
        detail:
          "Alamat menggunakan http:// tanpa gembok keamanan HTTPS. Situs resmi perbankan atau pemerintahan wajib memakai HTTPS.",
        evidence: rawUrl,
        severity: "sedang",
        points: 15,
        cardSummary: "Tautan tidak memakai jalur aman HTTPS.",
      });
    }

    // Typosquatting & Brand Impersonation on Domain
    const hostLabels = host
      .replace(/^www\./, "")
      .split(".")
      .slice(0, -1) // exclude TLD
      .join("-")
      .split(/[-_]+/)
      .filter((token) => token.length >= 3);

    const normalizedHostNoDot = normalizeLeet(host.replace(/^www\./, ""));

    for (const brand of INDONESIAN_BRANDS) {
      if (isOfficialDomain(host, brand)) {
        continue;
      }

      // 1) Direct brand alias embedded in non-official domain
      const embeddedAlias = brand.aliases.find((alias) => {
        if (alias.length <= 3) {
          // Avoid false positives on short 3-letter words inside random strings: require token match
          return hostLabels.some((lbl) => normalizeLeet(lbl) === alias);
        }
        return normalizedHostNoDot.includes(alias);
      });

      if (embeddedAlias) {
        addIndicator({
          id: `impersonation-${brand.name}`,
          category: "peniruan",
          title: `Domain Meniru Nama ${brand.name} (Bukan Situs Resmi)`,
          detail: `Alamat "${host}" mencantumkan nama ${brand.name}, padahal domain resmi ${brand.name} adalah ${brand.officialDomains.join(
            " / "
          )}.`,
          evidence: host,
          severity: "tinggi",
          points: 45,
          cardSummary: `Domain palsu yang meniru nama resmi ${brand.name}.`,
        });
        continue;
      }

      // 2) Typosquatting via Levenshtein distance on domain labels (for aliases >= 4 chars)
      let typoFound = false;
      for (const alias of brand.aliases) {
        if (alias.length < 4) continue;
        for (const lbl of hostLabels) {
          const normLbl = normalizeLeet(lbl);
          if (Math.abs(normLbl.length - alias.length) > 2) continue;
          const dist = levenshtein(normLbl, alias);
          const maxAllowed = alias.length >= 6 ? 2 : 1;
          if (dist > 0 && dist <= maxAllowed) {
            addIndicator({
              id: `typo-${brand.name}-${lbl}`,
              category: "peniruan",
              title: `Kemiripan Ejaan Domain (Typosquatting) dengan ${brand.name}`,
              detail: `Kata "${lbl}" pada alamat tautan sangat mirip dengan "${alias}" (${brand.name}), padahal bukan domain resmi (${brand.officialDomains[0]}).`,
              evidence: host,
              severity: "tinggi",
              points: 40,
              cardSummary: `Ejaan alamat situs sengaja dimiripkan dengan ${brand.name}.`,
            });
            typoFound = true;
            break;
          }
        }
        if (typoFound) break;
      }
    }
  }

  // 2. Brand mentioned in message + unofficial URL present
  if (extractedUrls.length > 0) {
    for (const brand of INDONESIAN_BRANDS) {
      const mentioned = brand.aliases.some((alias) => {
        const regex = new RegExp(`\\b${alias.replace("&", "\\&")}\\b`, "i");
        return regex.test(text);
      });
      if (!mentioned) continue;

      const hasOfficial = extractedUrls.some((rawUrl) => {
        const parsed = safeParseUrl(rawUrl);
        return parsed ? isOfficialDomain(parsed.hostname, brand) : false;
      });

      const alreadyFlaggedBrand = indicators.some(
        (ind) =>
          ind.id === `impersonation-${brand.name}` ||
          ind.id.startsWith(`typo-${brand.name}-`)
      );

      if (!hasOfficial && !alreadyFlaggedBrand) {
        addIndicator({
          id: `brand-unofficial-link-${brand.name}`,
          category: "peniruan",
          title: `Menyebut ${brand.name} tetapi Mengarahkan ke Tautan Tidak Resmi`,
          detail: `Pesan mengatasnamakan atau menyebut ${brand.name}, namun tautan yang dilampirkan bukan domain resmi (${brand.officialDomains.join(
            ", "
          )}).`,
          evidence: extractedUrls[0],
          severity: "tinggi",
          points: 30,
          cardSummary: `Mengatasnamakan ${brand.name} tapi memakai tautan tidak resmi.`,
        });
      }
    }
  }

  // 3. Indonesian Social Engineering Patterns
  const socialPatterns: Array<{
    id: string;
    regex: RegExp;
    title: string;
    detail: string;
    severity: IndicatorSeverity;
    points: number;
    cardSummary: string;
  }> = [
    {
      id: "pattern-apk",
      regex:
        /(\.apk\b|undangan\s*(nikah|pernikahan|digital).*?(buka|klik|lihat)|lihat\s*foto\s*paket|cek\s*resi.*?\.apk|file\s*apk)/i,
      title: "Pola Modus File .APK (Undangan / Paket / Dokumen Palsu)",
      detail:
        "Penipu sering menyamarkan aplikasi pencuri data (.apk) sebagai undangan pernikahan, resi kurir, atau dokumen tagihan di WhatsApp.",
      severity: "tinggi",
      points: 45,
      cardSummary: "Pola penipuan berkedok file .apk / undangan digital / resi paket.",
    },
    {
      id: "pattern-tilang",
      regex:
        /(surat\s*tilang|tilang\s*elektronik|e-?tilang|etle|pelanggaran\s*lalu\s*lintas.*?(klik|buka|bayar|cek))/i,
      title: "Pola Modus Surat Tilang / ETLE Palsu",
      detail:
        "Surat tilang resmi dikirim lewat pos atau dicek langsung di situs resmi korlantas.polri.go.id, bukan lewat file/tautan acak dari nomor WA pribadi.",
      severity: "tinggi",
      points: 35,
      cardSummary: "Menggunakan modus surat tilang / ETLE palsu.",
    },
    {
      id: "pattern-saldo-nyasar",
      regex:
        /(saldo\s*nyasar|salah\s*transfer|dana\s*masuk\s*tidak\s*dikenal|uang\s*nyasar|kembalikan\s*dana\s*ke\s*rekening)/i,
      title: "Pola Modus Saldo Nyasar / Salah Transfer",
      detail:
        "Waspadai skema 'salah transfer' yang mendesak Anda mentransfer balik ke rekening berbeda—sering kali berkaitan dengan pencairan pinjaman online ilegal.",
      severity: "tinggi",
      points: 35,
      cardSummary: "Terindikasi modus salah transfer / saldo nyasar.",
    },
    {
      id: "pattern-loker-like",
      regex:
        /((tugas|kerja|lowongan|part[\s-]*time).{0,60}(like|subscribe|follow|ulasan|review)|(like\s*(&|dan)?\s*subscribe).{0,50}(dibayar|gaji|cair|rupiah|rp))/i,
      title: "Pola Modus Lowongan Kerja Tugas Like / Subscribe Berbayar",
      detail:
        "Modus penipuan pekerjaan paruh waktu ini biasanya memberi komisi kecil di awal, lalu memancing korban menyetor uang 'deposit tugas' dalam jumlah besar.",
      severity: "tinggi",
      points: 40,
      cardSummary: "Modus lowongan kerja tugas like/subscribe berbayar.",
    },
    {
      id: "pattern-otp-tarif",
      regex:
        /(kode\s*otp|\botp\b|pin\s*(atm|m-?banking|kartu)|cvv|tarif\s*transaksi\s*rp\s*150|perubahan\s*(skema\s*)?tarif|rekening\s*anda\s*(akan\s*)?(diblokir|dibekukan))/i,
      title: "Meminta Kode OTP / PIN atau Ancaman Perubahan Tarif Bank",
      detail:
        "Bank tidak pernah meminta kode OTP, PIN, atau CVV melalui tautan/chat. Modus 'perubahan tarif Rp 150.000/bulan' adalah skenario phishing perbankan yang sangat marak.",
      severity: "tinggi",
      points: 45,
      cardSummary: "Meminta kode OTP/PIN atau mengancam tarif bank / blokir rekening.",
    },
    {
      id: "pattern-transfer-mendesak",
      regex:
        /(segera\s*transfer|transfer\s*sekarang|butuh\s*uang\s*mendadak|pinjam\s*dulu.{0,30}(nanti\s*diganti|sekarang)|mendesak\s*transfer)/i,
      title: "Permintaan Transfer Uang Secara Mendesak",
      detail:
        "Penipu sering menyamar sebagai kerabat/atasan dan mendesak transfer cepat. Selalu konfirmasi lewat telepon suara atau video call ke nomor asli yang Anda simpan.",
      severity: "tinggi",
      points: 35,
      cardSummary: "Mendesak transfer uang secara tiba-tiba.",
    },
    {
      id: "pattern-hadiah-undian",
      regex:
        /(selamat\s*anda\s*(memenangkan|menang|terpilih)|hadiah\s*undian|dana\s*kaget|klaim\s*hadiah|bansos.{0,40}(klik|daftar|link)|giveaway.{0,40}(klaim|transfer))/i,
      title: "Pola Iming-Iming Hadiah Undian / Dana Kaget / Bansos",
      detail:
        "Iming-iming hadiah uang, dana kaget, atau bansos mendadak sering dipakai sebagai umpan agar korban mengeklik tautan pencuri data.",
      severity: "sedang",
      points: 25,
      cardSummary: "Menggunakan iming-iming hadiah undian, bansos, atau dana kaget.",
    },
    {
      id: "pattern-kurir-cod",
      regex:
        /(paket\s*(anda\s*)?(tertahan|gagal\s*kirim|dikembalikan)|alamat\s*(pengiriman\s*)?(kurang\s*lengkap|tidak\s*lengkap)|biaya\s*(bea\s*cukai|admin\s*kurir|pengiriman\s*ulang)|konfirmasi\s*(alamat|resi)\s*paket)/i,
      title: "Pola Modus Kurir Paket / COD / Bea Cukai Palsu",
      detail:
        "Penipu sering mengirim pesan paket tertahan atau alamat kurang lengkap lalu mengarahkan ke tautan palsu atau file .apk. Cek resi hanya langsung di aplikasi belanja atau situs resmi ekspedisi.",
      severity: "tinggi",
      points: 35,
      cardSummary: "Menggunakan modus paket tertahan / kurir / bea cukai palsu.",
    },
    {
      id: "pattern-pajak-coretax",
      regex:
        /(coretax|pemadanan\s*nik[\s/-]*npwp|tagihan\s*pajak|tunggakan\s*pajak|surat\s*teguran\s*pajak|e-?billing\s*pajak|materai\s*pajak.{0,30}(bayar|transfer|klik))/i,
      title: "Pola Modus Mengatasnamakan Pajak / DJP / Coretax",
      detail:
        "Layanan perpajakan resmi hanya melalui situs pajak.go.id (Coretax DJP), tidak pernah meminta pembayaran lewat rekening pribadi atau mengirim file .apk lewat WhatsApp.",
      severity: "tinggi",
      points: 40,
      cardSummary: "Mengatasnamakan Pajak / DJP / Coretax secara mencurigakan.",
    },
    {
      id: "pattern-investasi-bodong",
      regex:
        /(profit\s*pasti|untung\s*(pasti|harian|jutaan)|dijamin\s*(untung|profit|cair)|titip\s*dana\s*(trading|crypto|saham)|modal\s*kecil\s*untung|slot\s*gacor|arisan\s*online.{0,30}(cair|slot))/i,
      title: "Pola Iming-Iming Investasi Bodong / Profit Pasti",
      detail:
        "Investasi yang legal dan diawasi OJK tidak pernah menjanjikan keuntungan pasti harian tanpa risiko. Hindari mentransfer uang ke rekening pribadi/kelompok titip dana.",
      severity: "tinggi",
      points: 35,
      cardSummary: "Menjanjikan profit pasti / investasi bodong tanpa risiko.",
    },
    {
      id: "pattern-urgensi",
      regex:
        /(sebelum\s*(akun\s*)?(diblokir|hangus|terhapus)|dalam\s*1x24\s*jam|kuota\s*(hari\s*ini\s*)?habis|segera\s*(batalkan|konfirmasi|klik|verifikasi))/i,
      title: "Tekanan Waktu / Rasa Panik (Urgensi Buatan)",
      detail:
        "Pesan menggunakan kalimat mendesak agar korban panik dan langsung mengeklik tanpa sempat memeriksa kebenarannya.",
      severity: "sedang",
      points: 15,
      cardSummary: "Menekan korban agar bertindak tergesa-gesa / panik.",
    },
  ];

  for (const rule of socialPatterns) {
    const match = text.match(rule.regex);
    if (match) {
      addIndicator({
        id: rule.id,
        category: "pola_pesan",
        title: rule.title,
        detail: rule.detail,
        evidence: match[0].trim().slice(0, 80),
        severity: rule.severity,
        points: rule.points,
        cardSummary: rule.cardSummary,
      });
    }
  }

  // Sort indicators by points descending
  indicators.sort((a, b) => b.points - a.points);

  const rawScore = indicators.reduce((sum, item) => sum + item.points, 0);
  const score = Math.min(100, rawScore);

  let level: RiskLevel = "rendah";
  let headline = "Risiko Rendah (Tidak Ditemukan Pola Mencolok)";
  let summary =
    "Pemeriksaan aturan lokal tidak menemukan pola penipuan umum yang mencolok. Namun tetap waspada jika pesan berasal dari nomor tidak dikenal.";

  if (score >= 55) {
    level = "tinggi";
    headline = "Risiko Tinggi · Sangat Terindikasi Penipuan";
    summary =
      "Ditemukan beberapa indikator kuat yang umum dipakai pada modus penipuan digital di Indonesia. Jangan klik tautan, jangan pasang file, dan jangan berikan data pribadi.";
  } else if (score >= 25) {
    level = "waspada";
    headline = "Waspada · Ditemukan Tanda Mencurigakan";
    summary =
      "Terdapat pola atau tautan yang perlu diwaspadai. Pastikan kebenarannya melalui aplikasi atau call center resmi sebelum mengambil tindakan apa pun.";
  }

  const safetyActions: string[] =
    level === "tinggi"
      ? [
          "JANGAN klik tautan atau membuka/memasang file .apk dari pesan ini.",
          "JANGAN pernah membagikan kode OTP, PIN, password, atau foto KTP polos.",
          "Hubungi langsung call center resmi bank/lembaga terkait jika ragu.",
          "Laporkan nomor/rekening mencurigakan lewat tab Bukti Lapor.",
        ]
      : level === "waspada"
      ? [
          "Periksa ulang alamat situs sebelum mengeklik atau mengisi data.",
          "Konfirmasi langsung ke pihak resmi atau kerabat lewat saluran telepon biasa.",
          "Hindari mentransfer uang atau mengirim dokumen identitas tanpa verifikasi.",
        ]
      : [
          "Tetap jaga kerahasiaan kode OTP, PIN, dan data pribadi Anda.",
          "Jika pesan meminta transfer uang atau data sensitif, lakukan verifikasi ulang secara langsung.",
        ];

  const cardPoints =
    indicators.length > 0
      ? indicators.slice(0, 4).map((item) => item.cardSummary)
      : [
          "Tidak ditemukan pola penipuan mencolok oleh deteksi awal lokal.",
          "Tetap pastikan identitas pengirim sebelum mengeklik tautan atau mengirim data.",
        ];

  return {
    score,
    level,
    headline,
    summary,
    indicators,
    extractedUrls,
    safetyActions,
    cardPoints,
  };
}
