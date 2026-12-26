export interface QuizChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface QuizScenario {
  id: string;
  number: number;
  channel: "WhatsApp" | "SMS / Link" | "QRIS" | "Telepon" | "Aplikasi Resmi";
  senderLabel: string;
  title: string;
  messagePreview: string;
  question: string;
  choices: QuizChoice[];
  goldenRule: string;
}

export const ANTI_SCAM_QUIZ_SCENARIOS: QuizScenario[] = [
  {
    id: "quiz-undangan-apk",
    number: 1,
    channel: "WhatsApp",
    senderLabel: "Nomor Tidak Dikenal (+62 852-xxxx-xxxx)",
    title: "File Undangan Pernikahan .APK",
    messagePreview:
      '"Assalamualaikum Pak/Bu, kami mengundang kehadiran di acara pernikahan anak kami. Mohon buka detail acaranya di file berikut: Undangan_Pernikahan.apk (4,2 MB)"',
    question: "Apa tindakan paling aman saat menerima pesan seperti ini?",
    choices: [
      {
        id: "a",
        label: "Langsung klik dan pasang (install) filenya supaya tidak sungkan.",
        isCorrect: false,
        feedback:
          "Berbahaya! File berakhiran .apk bukan foto atau PDF, melainkan aplikasi Android yang bisa mencuri SMS kode OTP dan menguras rekening m-banking.",
      },
      {
        id: "b",
        label: "JANGAN diklik/dipasang. Abaikan, hapus chat, dan blokir nomornya.",
        isCorrect: true,
        feedback:
          "Tepat sekali! Undangan resmi tidak pernah berbentuk file .apk. Mengabaikan dan memblokir nomor mencegah ponsel terinfeksi aplikasi pencuri OTP.",
      },
      {
        id: "c",
        label: "Teruskan dulu ke grup WA keluarga biar dicek bersama-sama.",
        isCorrect: false,
        feedback:
          "Jangan diteruskan! Meneruskan file .apk berbahaya ke grup keluarga justru berisiko membuat anggota keluarga lain tidak sengaja mengekliknya.",
      },
    ],
    goldenRule:
      "Jangan pernah membuka atau memasang file .apk dari chat WhatsApp/SMS—baik berkedok undangan, resi paket, maupun surat tilang.",
  },
  {
    id: "quiz-tarif-bank-otp",
    number: 2,
    channel: "SMS / Link",
    senderLabel: "CS-BANK-RESMI (Bukan Akun Centang Biru)",
    title: "Ancaman Perubahan Tarif Rp 150.000/Bulan",
    messagePreview:
      '"Nasabah Yth, tarif transaksi Anda naik jadi Rp 150.000/bulan mulai besok. Jika tidak setuju segera batalkan di https://batal-tarif-bank.xyz lalu masukkan kode OTP dari SMS."',
    question: "Bagaimana cara menyikapi pesan ancaman kenaikan tarif bank ini?",
    choices: [
      {
        id: "a",
        label: "Segera buka tautan dan masukkan OTP agar saldo tidak terpotong.",
        isCorrect: false,
        feedback:
          "Itu jebakan phishing! Penipu sengaja membuat panik dengan ancaman tarif Rp 150.000/bulan agar korban menyerahkan kode OTP secara sukarela.",
      },
      {
        id: "b",
        label: "Tolak & jangan klik tautan. Cek info hanya di aplikasi resmi atau call center resmi bank.",
        isCorrect: true,
        feedback:
          "Benar! Bank tidak pernah meminta kode OTP, PIN, atau password melalui tautan chat, dan situs resmi bank Indonesia memakai domain resmi (mis. .co.id), bukan .xyz.",
      },
    ],
    goldenRule:
      "Kode OTP dan PIN bersifat rahasia mutlak—pihak bank resmi sekalipun tidak pernah memintanya.",
  },
  {
    id: "quiz-loker-like",
    number: 3,
    channel: "WhatsApp",
    senderLabel: "Admin HRD Part-Time Online",
    title: "Kerja Like & Subscribe Lalu Diminta Deposit",
    messagePreview:
      '"Selamat! Tugas like video ke-1 sudah cair Rp 25.000 ke rekening Anda. Untuk membuka tugas VIP berhadiah Rp 1.500.000, silakan transfer deposit Rp 500.000 dulu."',
    question: "Komisi awal Rp 25.000 memang benar-benar masuk. Apa yang harus dilakukan?",
    choices: [
      {
        id: "a",
        label: "Transfer Rp 500.000 karena komisi awal tadi terbukti cair.",
        isCorrect: false,
        feedback:
          "Hati-hati! Komisi kecil di awal hanyalah umpan untuk membangun kepercayaan. Begitu Anda menyetor deposit besar, uang akan ditahan dengan berbagai alasan hingga ludes.",
      },
      {
        id: "b",
        label: "Berhenti segera, jangan pernah transfer uang deposit, dan blokir kontaknya.",
        isCorrect: true,
        feedback:
          "Tepat! Pekerjaan yang sah membayar pekerjanya, bukan menyuruh pekerja menyetor uang 'deposit tugas' terus-menerus.",
      },
    ],
    goldenRule:
      "Waspadai lowongan kerja online mudah yang meminta transfer uang/deposit dengan janji komisi berlipat.",
  },
  {
    id: "quiz-qris-tempelan",
    number: 4,
    channel: "QRIS",
    senderLabel: "Stiker QRIS di Tempat Umum",
    title: "Nama Penerima QRIS Tidak Sesuai",
    messagePreview:
      'Anda hendak berdonasi di "Masjid Al-Ikhlas Bandung". Saat stiker QRIS dipindai, layar aplikasi justru menampilkan penerima "TOKO MAKMUR ABADI - SURABAYA".',
    question: "Apa keputusan yang paling benar sebelum menekan tombol Bayar?",
    choices: [
      {
        id: "a",
        label: "Batalkan pembayaran dan laporkan ke pengurus/kasir setempat bahwa stikernya mencurigakan.",
        isCorrect: true,
        feedback:
          "Hebat! Modus menimpa stiker QRIS asli dengan stiker milik penipu sering terjadi. Selalu cocokkan Nama Merchant dan Kota sebelum menekan Bayar.",
      },
      {
        id: "b",
        label: "Tetap bayar saja, mungkin memang beda nama rekening.",
        isCorrect: false,
        feedback:
          "Berisiko tinggi! Uang bisa langsung masuk ke rekening penipu. Selalu konfirmasi dulu jika nama merchant dan kota tidak cocok.",
      },
    ],
    goldenRule:
      "Sebelum bayar QRIS, selalu periksa Nama Penerima dan Kota (bisa juga dicek dulu lewat tab Cek QRIS di Benteng Privasi).",
  },
  {
    id: "quiz-kerabat-darurat",
    number: 5,
    channel: "Telepon",
    senderLabel: "Nomor Baru Mengaku Anak / Keponakan",
    title: "Mengaku Kerabat Kena Musibah & Minta Transfer Cepat",
    messagePreview:
      '"Bu/Pak, ini aku pakai HP teman karena HP-ku jatuh. Aku lagi di kantor polisi/rumah sakit, tolong transfer Rp 3.000.000 ke rekening temanku sekarang ya, jangan telepon balik dulu!"',
    question: "Apa langkah pertama yang wajib dilakukan saat menerima kabar panik ini?",
    choices: [
      {
        id: "a",
        label: "Langsung transfer karena takut keluarga benar-benar dalam bahaya.",
        isCorrect: false,
        feedback:
          "Jangan terburu-buru! Penipu memanfaatkan rasa sayang dan kepanikan keluarga, lalu melarang telepon balik agar kebohongannya tidak terbongkar.",
      },
      {
        id: "b",
        label: "Tarik napas, tutup chat/telepon, lalu hubungi langsung nomor asli keluarga Anda atau kerabat dekat lainnya.",
        isCorrect: true,
        feedback:
          "Tepat sekali! Verifikasi langsung lewat panggilan suara/video ke nomor asli yang Anda simpan hampir selalu langsung membongkar penipuan modus ini.",
      },
    ],
    goldenRule:
      "Setiap permintaan uang mendadak dari nomor baru wajib dikonfirmasi lewat panggilan suara/video ke nomor asli keluarga Anda.",
  },
  {
    id: "quiz-notifikasi-resmi",
    number: 6,
    channel: "Aplikasi Resmi",
    senderLabel: "Menu Inbox di Dalam Aplikasi M-Banking Resmi",
    title: "Pemberitahuan di Dalam Aplikasi Resmi Tanpa Link Aneh",
    messagePreview:
      'Saat Anda membuka aplikasi m-banking resmi dari Play Store/App Store, muncul pengumuman di menu Inbox: "Pemeliharaan sistem rutin pukul 01.00–02.00 WIB. Tidak perlu klik tautan atau mengirim OTP."',
    question: "Apakah pemberitahuan di dalam aplikasi resmi seperti ini aman?",
    choices: [
      {
        id: "a",
        label: "Aman — karena muncul di dalam aplikasi resmi, tidak ada tautan mencurigakan, dan tidak meminta OTP/PIN/transfer.",
        isCorrect: true,
        feedback:
          "Benar! Memahami ciri informasi resmi sama pentingnya dengan mengenali penipuan: kanal resmi tidak memaksa klik tautan asing dan tidak pernah meminta OTP/PIN.",
      },
      {
        id: "b",
        label: "Pasti penipuan, langsung hapus aplikasi banknya.",
        isCorrect: false,
        feedback:
          "Tidak perlu panik! Pemberitahuan pemeliharaan di dalam aplikasi resmi yang tidak meminta tautan, transfer, maupun OTP adalah pengumuman rutin yang wajar.",
      },
    ],
    goldenRule:
      "Pesan resmi tidak pernah meminta OTP/PIN/CVV atau mengarahkan Anda ke domain asing.",
  },
];

export function getQuizRank(score: number, total: number): {
  title: string;
  badgeColor: string;
  message: string;
} {
  const ratio = total > 0 ? score / total : 0;
  if (ratio === 1) {
    return {
      title: "Perisai Keluarga · Sangat Waspada!",
      badgeColor: "bg-emerald-700 text-white",
      message:
        "Luar biasa! Anda berhasil mengenali seluruh modus penipuan umum di Indonesia. Bagikan kartu tips ini ke grup WA keluarga agar semua ikut terlindungi.",
    };
  }
  if (ratio >= 0.66) {
    return {
      title: "Waspada & Siap Jaga Diri",
      badgeColor: "bg-teal-700 text-white",
      message:
        "Bagus sekali! Sebagian besar modus sudah Anda kenali. Perhatikan kembali soal yang masih keliru agar makin kebal dari jebakan penipu.",
    };
  }
  return {
    title: "Perlu Latihan Lagi — Yuk Ulangi!",
    badgeColor: "bg-amber-700 text-white",
    message:
      "Tidak apa-apa, penipu memang makin pintar membuat jebakan. Coba ulangi kuis singkat ini sekali lagi agar makin terbiasa mengenali tanda bahayanya!",
  };
}
