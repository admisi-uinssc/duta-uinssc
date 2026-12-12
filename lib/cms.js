const OFFICIAL_SHOWCASE_IMG = 'https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8ZRGXBTT2929HWZQ7CWMM.png';

export const AMBASSADOR_CATEGORIES = [
  { id: 'all', label: 'Semua Kategori' },
  { id: 'duta_kampus', label: 'Duta Kampus' },
  { id: 'utama', label: 'Duta Utama' },
  { id: 'wakil_1', label: 'Duta Wakil 1' },
  { id: 'kip', label: 'Duta Keterbukaan Informasi Publik' },
  { id: 'digital_innovation', label: 'Duta Inovasi Digital' },
  { id: 'sdgs_empowerment', label: 'Duta Social Empowerment' },
  { id: 'sdgs_inklusivitas', label: 'Duta Inklusivitas' },
  { id: 'sdgs_eco', label: 'Duta Eco-Innovation' },
  { id: 'intercultural', label: 'Duta Intercultural' },
  { id: 'partnership', label: 'Duta Partnership' }
];

export const AMBASSADOR_YEARS = ['2026', '2025'];

export const AMBASSADOR_COUNTRIES = [
  'Indonesia',
  'Filipina',
  'Malaysia',
  'Brunei Darussalam',
  'Singapura',
  'Thailand',
  'Lainnya'
];

export const GALLERY_CATEGORIES = [
  { id: 'all', label: 'Semua Kegiatan' },
  { id: 'sosialisasi', label: 'Sosialisasi' },
  { id: 'pelayanan', label: 'Pelayanan' },
  { id: 'produksi_konten', label: 'Produksi Konten' },
  { id: 'event_kampus', label: 'Event Kampus' },
  { id: 'lainnya', label: 'Lainnya' }
];

export function getGalleryCategoryLabel(catId) {
  if (!catId) return 'Sosialisasi';
  const match = GALLERY_CATEGORIES.find(c => c.id === catId || c.label.toLowerCase() === String(catId).toLowerCase());
  return match && match.id !== 'all' ? match.label : 'Kegiatan Duta';
}

export function getAmbassadorCategoryLabel(catId) {
  if (!catId) return 'Duta Kampus';
  const clean = String(catId).trim().toLowerCase();
  if (clean === 'winner' || clean === 'utama' || clean === 'duta winner (duta utama)' || clean === 'duta utama' || clean === 'duta kampus utama') return 'Duta Utama';
  if (clean === 'wakil_1' || clean === 'duta wakil 1' || clean === 'wakil 1' || clean === 'wakil duta kampus') return 'Duta Wakil 1';
  if (clean === 'kip' || clean.includes('keterbukaan informasi')) return 'Duta Keterbukaan Informasi Publik';
  if (clean === 'digital_innovation' || clean.includes('inovasi digital')) return 'Duta Inovasi Digital';
  if (clean === 'sdgs' || clean === "sdg's") return 'Duta SDGs';
  if (clean.includes('eco')) return 'Duta Eco-Innovation';
  if (clean.includes('inklusiv')) return 'Duta Inklusivitas';
  if (clean.includes('empowerment') || clean.includes('sosial') || clean.includes('social')) return 'Duta Social Empowerment';
  if (clean === 'intercultural_partnership') return 'Duta Intercultural & Partnership';
  if (clean === 'intercultural' || clean.includes('intercultural')) return 'Duta Intercultural';
  if (clean === 'partnership' || clean.includes('partnership')) return 'Duta Partnership';
  const match = AMBASSADOR_CATEGORIES.find(c => c.id === catId || c.label.toLowerCase() === clean);
  return match && match.id !== 'all' ? match.label : (catId === 'all' ? 'Semua Kategori' : catId);
}

export const AMBASSADOR_CATEGORY_PRIORITY = {
  utama: 1,
  winner: 1,
  wakil_1: 2,
  kip: 3,
  digital_innovation: 4,
  sdgs_empowerment: 5,
  sdgs_inklusivitas: 6,
  sdgs_eco: 7,
  intercultural: 8,
  partnership: 9,
  intercultural_partnership: 10,
  duta_kampus: 11
};

export function normalizeAmbassadorName(name = '') {
  return String(name || '')
    .toLowerCase()
    .replace(/['’`.,\-|/()]/g, ' ')
    .replace(/\bal\s+bukhari\b|\balbukhari\b|\balbukhori\b|\bal\s+bukhori\b/g, 'albukhari')
    .replace(/\bal\s+qory\b|\balqory\b|\bal\s+qori\b|\balqori\b/g, 'alqory')
    .replace(/\bfajriyah\b|\bfajriah\b/g, 'fajriah')
    .replace(/\bfikriyah\b|\bfikriah\b/g, 'fikriyah')
    .replace(/\bfaris\b|\bfariz\b/g, 'fariz')
    .replace(/\bwindy\b|\bwindi\b/g, 'windi')
    .replace(/\bdea\b|\bdhea\b/g, 'dhea')
    .replace(/\bnaila\b|\bnayla\b/g, 'nayla')
    .replace(/\bnurrohim\b|\bnurohim\b/g, 'nurohim')
    .replace(/\bdurotunnafi+sah\b|\bdurrotunnafi+sah\b|\bdurrotun\s+nafi+sah\b|\bdurotun\s+nafi+sah\b/g, 'durrotunnafisah')
    .replace(/\barief?\b|\barif\b/g, 'arif')
    .replace(/\bkh?[ao]irur\s*r[ao]madh?[ao]n\b/g, 'khoirurramadhan')
    .replace(/\bnurpajria\b|\bnur\s*pazria\b|\bnur\s*fazria\b/g, 'nurpazria')
    .replace(/\bluqman\b|\blukman\b/g, 'lukman')
    .replace(/\bsakya\b|\bsakiya\b|\bsakia\b/g, 'sakia')
    .replace(/\bmuzdalifah\b|\bmuzdhalifah\b|\bmusdalifah\b/g, 'musdalifah')
    .replace(/\btoni\b|\btony\b/g, 'tony')
    .replace(/\bachmad\b|\bahmad\b/g, 'ahmad')
    .replace(/\bmuhamm?a?d\b|\bmuhammad\b|\bmoh\b|\bmoch\b|\bm\b/g, 'muhammad')
    .replace(/\bsamula\b|\bs\b/g, 's')
    .replace(/\bwa\s+as\b|\bwaas\b/g, 'waas')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSameAmbassadorName(nameA = '', nameB = '') {
  const normA = normalizeAmbassadorName(nameA);
  const normB = normalizeAmbassadorName(nameB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const tokensA = normA.split(' ').filter(Boolean);
  const tokensB = normB.split(' ').filter(Boolean);
  if (tokensA.length === 1 && tokensB.length === 1) {
    return tokensA[0] === tokensB[0];
  }

  // Exact subset match when all distinct surname/given tokens align
  const coreA = tokensA.filter(t => t !== 'muhammad' && t.length > 1);
  const coreB = tokensB.filter(t => t !== 'muhammad' && t.length > 1);
  if (coreA.length === 0 || coreB.length === 0) return false;
  const shorter = coreA.length <= coreB.length ? coreA : coreB;
  const longer = coreA.length <= coreB.length ? coreB : coreA;
  const matchedCount = shorter.filter(tok => longer.includes(tok)).length;
  return shorter.length >= 2 ? matchedCount === shorter.length : (matchedCount === 1 && longer.length === 1);
}

export function sortAmbassadorsList(list = []) {
  return [...(list || [])].sort((a, b) => {
    const yearA = parseInt(a?.year || '2025', 10);
    const yearB = parseInt(b?.year || '2025', 10);
    if (yearB !== yearA) return yearB - yearA;

    const catA = AMBASSADOR_CATEGORY_PRIORITY[String(a?.category || '').toLowerCase()] || 99;
    const catB = AMBASSADOR_CATEGORY_PRIORITY[String(b?.category || '').toLowerCase()] || 99;
    if (catA !== catB) return catA - catB;

    return (a?.id || 0) - (b?.id || 0);
  });
}

export function extractRecordPhotoUrl(rec, allowFormalDoc = true) {
  if (!rec || typeof rec !== 'object') return '';

  const pickUrlFromField = (val, checkDocumentType = false) => {
    if (!val) return '';
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed || ['-', '—', 'null', 'undefined'].includes(trimmed.toLowerCase())) return '';
      if (trimmed.includes('unsplash.com')) return '';
      if (checkDocumentType) {
        if (/^data:application\//i.test(trimmed) || /\.(pdf|zip|rar)(\?|$)/i.test(trimmed)) return '';
      }
      return trimmed;
    }
    if (typeof val === 'object') {
      const rawName = String(val.name || '').toLowerCase();
      const rawType = String(val.type || '').toLowerCase();
      if (checkDocumentType) {
        if (/\.(pdf|zip|rar)$/i.test(rawName) || rawType.includes('pdf') || rawType.includes('zip')) {
          return '';
        }
      }
      const candidate =
        val.driveLink ||
        val.url ||
        val.previewUrl ||
        val.dataUrl ||
        val.base64 ||
        val.link ||
        (val.driveId ? `https://drive.google.com/file/d/${val.driveId}/view` : '');
      return typeof candidate === 'string' && !candidate.includes('unsplash.com') ? candidate.trim() : '';
    }
    return '';
  };

  const primaryCandidates = [
    rec.fotoProfil,
    rec.berkas?.fotoProfil,
    rec.img,
    rec.photoUrl,
    rec.foto,
    rec.avatar
  ];
  for (const field of primaryCandidates) {
    const resolved = pickUrlFromField(field, false);
    if (resolved) return resolved;
  }

  if (allowFormalDoc) {
    const docCandidates = [rec.docFotoLengkap, rec.berkas?.docFotoLengkap];
    for (const field of docCandidates) {
      const resolved = pickUrlFromField(field, true);
      if (resolved) return resolved;
    }
  }
  return '';
}

export function findMatchingDuta2026(input, ambassadorsList = null) {
  const sourceList = Array.isArray(ambassadorsList) && ambassadorsList.length > 0
    ? ambassadorsList
    : DEFAULT_CMS.ambassadors;
  const candidates = sourceList.filter(a => String(a?.year || '') === '2026');
  const rawNames = typeof input === 'string'
    ? [input]
    : [input?.namaLengkap, input?.fullName, input?.name].filter(Boolean);

  for (const raw of rawNames) {
    const match = candidates.find(a => isSameAmbassadorName(a?.name, raw));
    if (match) return match;
  }
  return null;
}

export function enrichAmbassadorsWithProfiles(ambassadors = [], applicantRecords = []) {
  const extraLocal = [];
  if (typeof window !== 'undefined') {
    try {
      const rawApps = localStorage.getItem('dutauinssc_pendaftar');
      if (rawApps) {
        const parsed = JSON.parse(rawApps);
        if (Array.isArray(parsed)) extraLocal.push(...parsed);
      }
      const rawUsers = localStorage.getItem('dutauinssc_users');
      if (rawUsers) {
        const parsed = JSON.parse(rawUsers);
        if (Array.isArray(parsed)) extraLocal.push(...parsed);
      }
    } catch (e) {}
  }

  const validRecords = [
    ...(Array.isArray(applicantRecords) ? applicantRecords : []),
    ...(Array.isArray(cachedCloudProfileRecords) ? cachedCloudProfileRecords : []),
    ...extraLocal
  ].filter(Boolean);

  return (ambassadors || []).map((amb) => {
    if (!amb) return amb;
    const currentImg = String(amb.img || '').trim();
    if (currentImg && !currentImg.includes('unsplash.com')) {
      return amb;
    }

    const matchedRecords = validRecords.filter((rec) =>
      isSameAmbassadorName(amb.name, rec?.namaLengkap || rec?.fullName || rec?.name)
    );
    for (const rec of matchedRecords) {
      const fallbackPhoto = extractRecordPhotoUrl(rec, true);
      if (fallbackPhoto) {
        return { ...amb, img: fallbackPhoto };
      }
    }
    return amb;
  });
}

const DEFAULT_CMS = {
  slider: [
    {
      id: 1,
      tag: "Pendaftaran 2026",
      btnText: "Daftar Sekarang",
      title1: "Wujudkan",
      title2: "Langkah Besarmu",
      desc: "Bergabunglah menjadi wajah kampus dan representasi mahasiswa UIN Siber Syekh Nurjati Cirebon.",
      img: "https://drive.google.com/file/d/1K7HoKDvlUno2VlJ66lJTk1kbo0SiEMb_/view?usp=sharing",
      btnLink: "/daftar"
    },
    {
      id: 2,
      tag: "Tahap Seleksi",
      btnText: "Lihat Persyaratan",
      title1: "Asah",
      title2: "Potensimu",
      desc: "Rangkaian seleksi akan menguji kemampuan komunikasi, kepemimpinan, dan nilai keislaman siber.",
      img: "https://drive.google.com/file/d/1BIMTgMLmhtaVHWCrXykyIWleKcTlhlrk/view?usp=sharing",
      btnLink: "/requirements"
    },
    {
      id: 3,
      tag: "Komunitas & Prestasi",
      btnText: "Profil Duta",
      title1: "Bangun",
      title2: "Relasi Luas",
      desc: "Temukan keluarga baru dan koneksi berharga bersama Duta Kampus.",
      img: "https://drive.google.com/file/d/12Q_UWPuFKkX0XDX4ylSgM6-kZ0lOW3uk/view?usp=drive_link",
      btnLink: "/profil-duta"
    },
    {
      id: 1792176231992,
      tag: "Pendaftaran Duta UINSSC 2026",
      btnText: "Ajukan Akun & Mulai Pendaftaran",
      title1: "",
      title2: "",
      desc: "",
      img: "https://drive.google.com/file/d/1JWhQOHveU5GNgf2boZsmTryK3rhO3cer/view?usp=drive_link",
      btnLink: "/login"
    },
    {
      id: 1792176480735,
      tag: "Pendaftaran 2026",
      btnText: "Daftar",
      title1: "Come Join Us",
      title2: "",
      desc: "",
      img: "https://drive.google.com/file/d/1UpgebYUgQEoLkU03rFlfdNMsrOl0ealb/view?usp=drive_link",
      btnLink: "/login"
    }
  ],
  gallery: [
    {
      id: 1,
      img: "https://drive.google.com/file/d/1-SIIie_r4i1XCETrAOwJTgeUhssscHtQ/view?usp=drive_link",
      caption: "Kunjungan dari UIN Sunan Kalijaga"
    },
    {
      id: 2,
      img: "https://drive.google.com/file/d/1lwoOo6o2njeA_2CpaVCi2lp1h9AIdaWJ/view?usp=drive_link",
      caption: "Expo MAN 1 Majalengka"
    },
    {
      id: 3,
      img: "https://drive.google.com/file/d/1snBwzdL4RXDwFvYIHLc9TVaS9xmynT8Q/view?usp=drive_link",
      caption: "Kunjungan SMA PUI Gegesik"
    },
    {
      id: 4,
      img: "https://drive.google.com/file/d/1e7R1KXJvFPmJrSlZKynllbJnqWepjSDB/view?usp=drive_link",
      caption: "Expo MGBK Kota Cirebon di Grage Mall"
    },
    {
      id: 5,
      img: "https://drive.google.com/file/d/1MDnav8GksvgjeM0yYXeaw-bLeubXeyQ1/view?usp=sharing",
      caption: "Expo MAN 2 Majalengka"
    },
    {
      id: 6,
      img: "https://drive.google.com/file/d/16logxrME6dA0d-P2eRn-p5vRkuwki7eX/view?usp=drive_link",
      caption: "Expo SMAN 1 Lemahabang"
    },
    {
      id: 1792177247436,
      img: "https://drive.google.com/file/d/1D_BPECT7tqZMTkrjmcLCNGCdFOO8DVEt/view?usp=drive_link",
      caption: "Expo SMA PUI Gegesik"
    },
    {
      id: 1792177517267,
      img: "https://drive.google.com/file/d/1zEFGJGlMid-HPUwBF-cGxOs7fXLN72Al/view?usp=sharing",
      caption: "Expo SMAN 1 Cilimus"
    },
    {
      id: 1792177605571,
      img: "https://drive.google.com/file/d/1zx6pTvXl-A2XCd7xj6QsxoyvOh6Q-A5X/view?usp=sharing",
      caption: "Expo SMAN 1 Ciniru"
    }
  ],
  promoBanners: [
    {
      id: 1,
      img: "https://drive.google.com/file/d/16ihfW08iEnogLJ5rhHJbXeo768yEzJH0/view?usp=drive_link",
      title: "",
      subtitle: "",
      link: "/daftar"
    },
    {
      id: 2,
      img: "https://drive.google.com/file/d/1yujBPVhBBV1bw2Uox9INMicPD19tLwD_/view?usp=drive_link",
      title: "",
      subtitle: "",
      link: "/about"
    },
    {
      id: 1792174896678,
      img: "https://drive.google.com/file/d/16-dkepo7rQhUuGQDOk4pb-koM8tvkItR/view?usp=drive_link",
      title: "",
      subtitle: "",
      link: "/login"
    },
    {
      id: 1792174912576,
      img: "https://drive.google.com/file/d/1tqf7NO98VMPIwOH5Ii3mupBbbTll_ABD/view?usp=drive_link",
      title: "",
      subtitle: "",
      link: "/login"
    }
  ],
  ambassadors: [
    {
      id: 202601,
      name: "Fariz Ahmad Faisal",
      faculty: "FEBI",
      major: "Ekonomi Syariah",
      img: "https://drive.google.com/file/d/19SMPK5jDcFF_tu-uXeP7hBUysOB_PPBR/view?usp=drivesdk",
      year: "2026",
      category: "utama",
      nationality: "Indonesia"
    },
    {
      id: 202602,
      name: "Septiani Lu'luatul Fajriah",
      faculty: "FITK",
      major: "Tadris Bahasa Inggris",
      img: "https://drive.google.com/file/d/1MFejenJi_aL-CwSTGbHqubZ587NJ9HJS/view?usp=drivesdk",
      year: "2026",
      category: "utama",
      nationality: "Indonesia"
    },
    {
      id: 202603,
      name: "M. Zidan Al-Bukhari",
      faculty: "FITK",
      major: "Tadris Bahasa Inggris",
      img: "https://drive.google.com/file/d/1jvw-JgZKYYJHOmpnz_OFGM3srKyJ2cPg/view?usp=drivesdk",
      year: "2026",
      category: "wakil_1",
      nationality: "Indonesia"
    },
    {
      id: 202604,
      name: "Windi Dhea Safitri",
      faculty: "FASYA",
      major: "Ilmu Falak",
      img: "https://drive.google.com/file/d/1ny5FCC9MAh2OcpFk9tY9DUjaPsoNNIWu/view?usp=drivesdk",
      year: "2026",
      category: "wakil_1",
      nationality: "Indonesia"
    },
    {
      id: 202605,
      name: "Muhammad Hilman",
      faculty: "FDKI",
      major: "Pengembangan Masyarakat Islam",
      img: "https://drive.google.com/file/d/1qDO5fSlbAbMuGRx7NHE3Tn6492-eUG7h/view?usp=drivesdk",
      year: "2026",
      category: "kip",
      nationality: "Indonesia"
    },
    {
      id: 202606,
      name: "Fahira Setyaning Dyah Pangestika",
      faculty: "FITK",
      major: "Pendidikan Guru Madrasah Ibtidaiyah",
      img: "https://drive.google.com/file/d/1K0_P0br4orj1Zy7JgVIXGNY8EZ06mz9l/view?usp=drivesdk",
      year: "2026",
      category: "kip",
      nationality: "Indonesia"
    },
    {
      id: 202607,
      name: "Abdullah Nurohim",
      faculty: "FITK",
      major: "Pendidikan Bahasa Arab",
      img: "https://drive.google.com/file/d/1ZSdqp9F4n2YOpW7MtgnAM6AWwsi1a_24/view?usp=drivesdk",
      year: "2026",
      category: "kip",
      nationality: "Indonesia"
    },
    {
      id: 202608,
      name: "Durrotunnafiisah",
      faculty: "FITK",
      major: "Tadris Matematika",
      img: "https://drive.google.com/file/d/1iTZttJwFVYYhJNUirQBq-FGSA2ijNk_w/view?usp=drivesdk",
      year: "2026",
      category: "kip",
      nationality: "Indonesia"
    },
    {
      id: 202609,
      name: "Arief Khairurramadhan",
      faculty: "FITK",
      major: "Tadris Matematika",
      img: "https://drive.google.com/file/d/1r-rWmG4w_l3Il2JEXWblnzloFAok-URQ/view?usp=drivesdk",
      year: "2026",
      category: "digital_innovation",
      nationality: "Indonesia"
    },
    {
      id: 202610,
      name: "Salsa Pratiwi",
      faculty: "FITK",
      major: "Tadris Matematika",
      img: "https://drive.google.com/file/d/1OXfE2Mg7SBOn84gyPJNvXXeZSccrvMQK/view?usp=drivesdk",
      year: "2026",
      category: "digital_innovation",
      nationality: "Indonesia"
    },
    {
      id: 202611,
      name: "Moch. Syah Nurpazria",
      faculty: "FITK",
      major: "Pendidikan Agama Islam",
      img: "https://drive.google.com/file/d/1-JcukKgcTfo_miNdVTZ2nfhA9fgujX-f/view?usp=drivesdk",
      year: "2026",
      category: "sdgs_empowerment",
      nationality: "Indonesia"
    },
    {
      id: 202612,
      name: "Dzi Samara Sayyida Wa’As",
      faculty: "FDKI",
      major: "Pengembangan Masyarakat Islam",
      img: "https://drive.google.com/file/d/13IAZlUIel3TWRJJf4y0wCQUZG_Hj1Eh_/view?usp=drivesdk",
      year: "2026",
      category: "sdgs_empowerment",
      nationality: "Indonesia"
    },
    {
      id: 202613,
      name: "Septian Lukman Putra Risyanto",
      faculty: "FITK",
      major: "Tadris Matematika",
      img: "https://drive.google.com/file/d/19a82MTlnSMy-PdIiMFpw_c5cbeIzOb6E/view?usp=drivesdk",
      year: "2026",
      category: "sdgs_inklusivitas",
      nationality: "Indonesia"
    },
    {
      id: 202614,
      name: "Nayla Azka",
      faculty: "FASYA",
      major: "Hukum Keluarga Islam",
      img: "https://drive.google.com/file/d/1A7d5cK5bJrSDpOQNckp9galjvo9wQKeZ/view?usp=drivesdk",
      year: "2026",
      category: "sdgs_inklusivitas",
      nationality: "Indonesia"
    },
    {
      id: 202615,
      name: "Muhamad Fajar",
      faculty: "FDKI",
      major: "Komunikasi dan Penyiaran Islam",
      img: "https://drive.google.com/file/d/1BSO-i24J4MBK9c8M8i_3beS1Iaf593me/view?usp=drivesdk",
      year: "2026",
      category: "sdgs_eco",
      nationality: "Indonesia"
    },
    {
      id: 202616,
      name: "Sakia Musdalifah",
      faculty: "FEBI",
      major: "Ekonomi Syariah",
      img: "https://drive.google.com/file/d/1h4VDXfSGd-jxumAtIfkkPWdBmH9KCNyi/view?usp=drivesdk",
      year: "2026",
      category: "sdgs_eco",
      nationality: "Indonesia"
    },
    {
      id: 202617,
      name: "Tony Samula Guiaman",
      faculty: "FASYA",
      major: "Hukum Ekonomi Syariah",
      img: "https://drive.google.com/file/d/1JHizJwWULsv-vhDGqAaAdh20tWNq7Fs8/view?usp=drivesdk",
      year: "2026",
      category: "intercultural",
      nationality: "Filipina"
    },
    {
      id: 202618,
      name: "Azizatul Fikriyah Al Qory",
      faculty: "FITK",
      major: "Tadris Bahasa Inggris",
      img: "https://drive.google.com/file/d/1ROC_VBstW0DFx3rpuSr0QkPNlH6vqXOm/view?usp=drivesdk",
      year: "2026",
      category: "intercultural",
      nationality: "Indonesia"
    },
    {
      id: 202619,
      name: "Achmad Hilman Zamzami",
      faculty: "FEBI",
      major: "Pariwisata Syariah",
      img: "https://drive.google.com/file/d/19bPSauuBCJGlIeWTLrjO2TRL0Yx2j2N3/view?usp=drivesdk",
      year: "2026",
      category: "partnership",
      nationality: "Indonesia"
    },
    {
      id: 202620,
      name: "Dahlia Putri Amalia",
      faculty: "FDKI",
      major: "Komunikasi dan Penyiaran Islam",
      img: "https://drive.google.com/file/d/1GrZhFCN7VI9qj2VtS6uIxX3FTAPyGgvm/view?usp=drivesdk",
      year: "2026",
      category: "partnership",
      nationality: "Indonesia"
    },
    {
      id: 1,
      name: "M. Rizki Fadhlilah",
      faculty: "FITK",
      major: "Tadris Bahasa Inggris",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRWMQD2HTF5GTXC5PW5F7EVT.png",
      year: "2025"
    },
    {
      id: 2,
      name: "Mitsni Uswatun Hasanah",
      faculty: "FITK",
      major: "Tadris Bahasa Inggris",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRWMXC82ESFYM4RX8QEAGZT3.png",
      year: "2025"
    },
    {
      id: 3,
      name: "Rasikin",
      faculty: "Fasya",
      major: "Hukum Tatanegara",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRWN2WS73MTQV35CEQ0STX7P.png",
      year: "2025"
    },
    {
      id: 4,
      name: "Sahla Aina Muflihah",
      faculty: "FITK",
      major: "Tadris Bahasa Inggris",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRWN5TABT7P8V9DCSZ6B71FJ.png",
      year: "2025"
    },
    {
      id: 5,
      name: "Yudi Prasetya",
      faculty: "FEBI",
      major: "Perbankan Syariah",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRWN906THJTF61ZMTTQ6NX3S.png",
      year: "2025"
    },
    {
      id: 6,
      name: "Berliana Nabila Az-zahra",
      faculty: "FDKI",
      major: "Komunikasi dan Penyiaran Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRWNH3HTBYE0P3WSBN56NNG1.png",
      year: "2025"
    },
    {
      id: 7,
      name: "M. Irfan Maulana",
      faculty: "FDKI",
      major: "Pengembangan Masyarakat Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRWNKEDV79KG0TKNWY84ZJCS.png",
      year: "2025"
    },
    {
      id: 8,
      name: "Nadia Salma",
      faculty: "FDKI",
      major: "Komunikasi dan Penyiaran Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX88AQSHX144NEG8Y19TCZ9.png",
      year: "2025"
    },
    {
      id: 9,
      name: "Agus Haerul",
      faculty: "FDKI",
      major: "Komunikasi dan Penyiaran Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8A57W5RMGMZEZ11SVW6GZ.png",
      year: "2025"
    },
    {
      id: 10,
      name: "Amelia Agustina",
      faculty: "FDKI",
      major: "Komunikasi dan Penyiaran Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8BDFH52B4MYYHPKF295WW.png",
      year: "2025"
    },
    {
      id: 11,
      name: "Dhiya Ghisya Aulia",
      faculty: "FDKI",
      major: "Bimbingan dan Konseling Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8Q0ZZ8Y0841Z38DW6SSTH.png",
      year: "2025"
    },
    {
      id: 12,
      name: "Muhamad Syihabudin Anam",
      faculty: "FEBI",
      major: "Akuntansi Syariah",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01M543PC30BRKCNGF41G9DFBF6.png",
      year: "2025"
    },
    {
      id: 13,
      name: "Moja Yulia Paramita",
      faculty: "FUA",
      major: "Tasawuf dan Psikoterapi",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8WMT3DM11BWWP4NKBXXQS.png",
      year: "2025"
    },
    {
      id: 14,
      name: "Syahdan Noer Saputra",
      faculty: "Fasya",
      major: "Hukum Tatanegara",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01M3NEG37G3EPAY5V0AK47GVR8.png",
      year: "2025"
    },
    {
      id: 15,
      name: "Khoridatus Shofa",
      faculty: "FUA",
      major: "Sejarah Peradaban Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8R9F9KKY26Y32YFT44ZZC.png",
      year: "2025"
    },
    {
      id: 16,
      name: "Mardiya Ghorizadin",
      faculty: "FUA",
      major: "Sejarah Peradaban Islam",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8HSWYNZVND1H00K3NFXKS.png",
      year: "2025"
    },
    {
      id: 17,
      name: "Tonisah",
      faculty: "FITK",
      major: "Tadris Matematika",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8TR817YQ323FWKYHHEWFA.png",
      year: "2025"
    },
    {
      id: 18,
      name: "M. Ade Rifki",
      faculty: "FITK",
      major: "Tadris Bahasa Inggris",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8DDVYXEN606E8DZ92448A.png",
      year: "2025"
    },
    {
      id: 19,
      name: "M. Danu Ar-Rahman",
      faculty: "FASYA",
      major: "Hukum Ekonomi Syariah",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01KRX8KX5P2WTPC28CW4V1T04T.png",
      year: "2025"
    },
    {
      id: 20,
      name: "Zahra Roudhotun Najah",
      faculty: "FEBI",
      major: "Ekonomi Syariah",
      img: "https://ppid.uinssc.ac.id/storage/duta-kampus/01M543FKHNSC65C7M1RSN68HX8.png",
      year: "2025"
    }
  ],
  finalistShowcase: {
    enabled: true,
    title: "Duta Kampus UIN SSC 2026",
    subtitle: "Representasi mahasiswa berprestasi dan berdaya saing global UIN Siber Syekh Nurjati Cirebon."
  },
  finalists: [],
  sponsorShowcase: {
    enabled: true,
    title: "Sponsor & Mitra Resmi",
    subtitle: "Terima kasih atas dukungan sponsor dan mitra resmi Duta Kampus UIN Siber Syekh Nurjati Cirebon."
  },
  sponsors: [],
  about: {
    img: "https://drive.google.com/file/d/1JWhQOHveU5GNgf2boZsmTryK3rhO3cer/view?usp=drive_link",
    badgeYear: '2026',
    badgeText: 'Duta UINSSC',
    title: 'Program Duta Kampus',
    desc: 'Melakukan Expo & Sosialisasi ke sekolah-sekolah se-Ciayumajakuning bahkan lebih tentang UIN Siber Syekh Nurjati Cirebon, melakukan promosi dalam bentuk video atau flyer melalui laman Instagram UPT Admisi dan Promosi, pelayanan Admisi untuk mensosialisasi calon mahasiswa baru UIN Siber Syekh Nurjati Cirebon selama periode SPAN-PTKIN sampai SPMB MANDIRI, serta mengayomi Paguyuban Duta dalam lingkungan UIN Siber Syekh Nurjati Cirebon.',
    point1Title: 'Sosialisasi & Edukasi Calon Mahasiswa',
    point1Desc: 'Mendampingi calon mahasiswa baru dari seleksi SPAN-PTKIN, UM-PTKIN, hingga SPMB Mandiri.',
    point2Title: 'Duta Promosi Multimedia & Humas',
    point2Desc: 'Menghadirkan konten kreatif flyer, video promosi, dan aktivasi media sosial institusi.',
    btnText: 'Ajukan Akun & Mulai Pendaftaran',
    btnLink: '/login'
  },
  announcements: [],
  contacts: {
    whatsapp: "0851-2292-7628",
    whatsappUrl: "https://wa.me/6285122927628",
    instagram: "@duta_uinssc",
    instagramUrl: "https://www.instagram.com/duta_uinssc",
    tiktok: "@duta.uin.ssc",
    tiktokUrl: "https://www.tiktok.com/@duta.uin.ssc",
    email: "dutakampus@uinssc.ac.id",
    phone: "0851-2292-7628",
    address: "Auditorium Rektorat Lt. 3, UIN Siber Syekh Nurjati Cirebon, Jawa Barat 45132"
  }
};

import {
  syncCmsToCloud,
  listenToCmsFromCloud,
  fetchCmsFromCloud,
  fetchApplicantsFromCloud,
  fetchUsersFromCloud
} from './firebase';

const STORAGE_KEY = 'dutauinssc_cms_v2';

let inMemoryCms = null;
let isRealtimeSyncSetup = false;
let cachedCloudProfileRecords = [];
let inflightProfileFetchPromise = null;

export function getCachedProfileRecords() {
  const cmsFinalists = Array.isArray(inMemoryCms?.finalists) ? inMemoryCms.finalists : [];
  return [...cmsFinalists, ...cachedCloudProfileRecords];
}

export async function refreshProfileRecordsFromCloud(forceRefresh = false) {
  if (inflightProfileFetchPromise && !forceRefresh) {
    return inflightProfileFetchPromise;
  }

  inflightProfileFetchPromise = (async () => {
    try {
      const [cloudApps, cloudUsers] = await Promise.all([
        fetchApplicantsFromCloud().catch(() => null),
        fetchUsersFromCloud().catch(() => null)
      ]);

      const combined = [];
      if (Array.isArray(cloudUsers)) combined.push(...cloudUsers);
      if (Array.isArray(cloudApps)) combined.push(...cloudApps);

      if (combined.length > 0) {
        cachedCloudProfileRecords = combined;
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('profiles-synced', { detail: combined }));
        }
      }
      return getCachedProfileRecords();
    } catch (err) {
      console.warn('Profile records cloud fetch notice:', err);
      return getCachedProfileRecords();
    } finally {
      inflightProfileFetchPromise = null;
    }
  })();

  return inflightProfileFetchPromise;
}

// Safe merge helper that guarantees photo links from DEFAULT_CMS are never blanked out accidentally
function mergeWithDefaults(cms) {
  if (!cms || typeof cms !== 'object') return DEFAULT_CMS;
  const merged = { ...DEFAULT_CMS, ...cms };
  const findDefaultAmbassador = (amb) => {
    if (!amb) return null;
    const cleanName = String(amb.name || '').trim();
    return DEFAULT_CMS.ambassadors.find(
      (def) => def.id === amb.id || (cleanName && isSameAmbassadorName(def.name, cleanName))
    ) || null;
  };

  if (Array.isArray(cms.ambassadors)) {
    const normalizedStored = cms.ambassadors.map((amb) => {
      const defAmb = findDefaultAmbassador(amb);
      const resolvedYear = String(amb.year || (defAmb?.year) || '2025');
      let resolvedCategory = amb.category || (defAmb?.category) || 'duta_kampus';
      if (resolvedCategory === 'winner') resolvedCategory = 'utama';
      if (defAmb && String(defAmb.year) === '2026' && String(resolvedYear) === '2026') {
        resolvedCategory = defAmb.category;
      }
      const nextAmb = {
        ...amb,
        name: (defAmb && (defAmb.id === 202608 || defAmb.id === 202609)) ? defAmb.name : amb.name,
        year: resolvedYear,
        category: resolvedCategory,
        faculty: amb.faculty || defAmb?.faculty || '',
        major: amb.major || defAmb?.major || '',
        nationality: amb.nationality || defAmb?.nationality || (isSameAmbassadorName(amb.name, 'Tony Samula Guiaman') ? 'Filipina' : 'Indonesia')
      };
      if (!nextAmb.img && defAmb?.img) {
        nextAmb.img = defAmb.img;
      }
      return nextAmb;
    });

    const deletedIds = new Set(Array.isArray(cms.deletedOfficial2026Ids) ? cms.deletedOfficial2026Ids : []);
    const official2026 = DEFAULT_CMS.ambassadors.filter((a) => String(a.year) === '2026');
    const missingOfficial2026 = official2026.filter(
      (off) =>
        !deletedIds.has(off.id) &&
        !normalizedStored.some(
          (s) => String(s?.year) === '2026' && (s.id === off.id || isSameAmbassadorName(s.name, off.name))
        )
    );

    merged.ambassadors = missingOfficial2026.length > 0
      ? [...missingOfficial2026, ...normalizedStored]
      : normalizedStored;
  } else {
    merged.ambassadors = DEFAULT_CMS.ambassadors.map(a => ({
      ...a,
      year: String(a.year || '2025'),
      category: a.category === 'winner' ? 'utama' : (a.category || 'duta_kampus')
    }));
  }
  if (!Array.isArray(cms.announcements)) {
    merged.announcements = DEFAULT_CMS.announcements;
  } else {
    merged.announcements = cms.announcements;
  }
  if (!Array.isArray(cms.sponsors)) {
    merged.sponsors = DEFAULT_CMS.sponsors;
  } else {
    merged.sponsors = cms.sponsors;
  }
  if (!cms.finalistShowcase || typeof cms.finalistShowcase !== 'object') {
    merged.finalistShowcase = DEFAULT_CMS.finalistShowcase;
  } else {
    const rawTitle = String(cms.finalistShowcase.title || '').trim();
    const cleanedTitle = (!rawTitle || /finalis/i.test(rawTitle))
      ? DEFAULT_CMS.finalistShowcase.title
      : rawTitle;
    merged.finalistShowcase = {
      ...DEFAULT_CMS.finalistShowcase,
      ...cms.finalistShowcase,
      title: cleanedTitle
    };
  }
  if (!cms.sponsorShowcase || typeof cms.sponsorShowcase !== 'object') {
    merged.sponsorShowcase = DEFAULT_CMS.sponsorShowcase;
  } else {
    const rawSpTitle = String(cms.sponsorShowcase.title || '').trim();
    const rawSpSub = String(cms.sponsorShowcase.subtitle || '').trim();
    merged.sponsorShowcase = {
      ...DEFAULT_CMS.sponsorShowcase,
      ...cms.sponsorShowcase,
      title: (!rawSpTitle || /grand final/i.test(rawSpTitle)) ? DEFAULT_CMS.sponsorShowcase.title : rawSpTitle,
      subtitle: (!rawSpSub || /grand final/i.test(rawSpSub)) ? DEFAULT_CMS.sponsorShowcase.subtitle : rawSpSub
    };
  }
  if (!cms.contacts || typeof cms.contacts !== 'object') {
    merged.contacts = DEFAULT_CMS.contacts;
  } else {
    merged.contacts = { ...DEFAULT_CMS.contacts, ...cms.contacts };
  }
  return merged;
}

/**
 * Initialize instant real-time synchronization directly with Cloud Firestore.
 * Eagerly fetches from cloud on start so that even if browser cache was just wiped,
 * live cloud data is immediately restored without needing cache tricks.
 */
export function initRealtimeCmsSync() {
  if (typeof window === 'undefined' || isRealtimeSyncSetup) return;
  isRealtimeSyncSetup = true;

  // 1. Immediate cloud fetch to hydrate memory and storage instantly
  fetchCmsFromCloud().then((cloudData) => {
    if (cloudData && typeof cloudData === 'object') {
      const safe = mergeWithDefaults(cloudData);
      inMemoryCms = safe;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
      } catch (e) {}
      window.dispatchEvent(new CustomEvent('cms-updated', { detail: safe }));
    }
  }).catch((err) => {
    console.warn('Initial CMS cloud fetch notice:', err);
  });

  // 2. Real-time Firestore snapshot listener for zero-delay instant updates across all browsers & tabs
  try {
    listenToCmsFromCloud((cloudData) => {
      if (!cloudData || typeof cloudData !== 'object') return;
      const safe = mergeWithDefaults(cloudData);
      inMemoryCms = safe;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
      } catch (e) {}
      window.dispatchEvent(new CustomEvent('cms-updated', { detail: safe }));
    });
  } catch (err) {
    console.warn('CMS Real-time listener init notice:', err);
  }
}

if (typeof window !== 'undefined') {
  initRealtimeCmsSync();
}

export const CMS = {
  /**
   * Synchronous get for immediate React rendering.
   * Prioritizes in-memory cloud data, then local storage, then DEFAULT_CMS fallback.
   * If cache was cleared, it triggers background cloud sync and DOES NOT overwrite cloud.
   */
  get: () => {
    if (inMemoryCms) return inMemoryCms;
    if (typeof window === 'undefined') return DEFAULT_CMS;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const data = JSON.parse(stored);
        if (data && typeof data === 'object') {
          inMemoryCms = mergeWithDefaults(data);
          return inMemoryCms;
        }
      } catch (e) {}
    }

    // Cache was wiped: initiate immediate live fetch in background
    initRealtimeCmsSync();
    return DEFAULT_CMS;
  },

  /**
   * Async get that guarantees the absolute latest data directly from Cloud Firestore.
   */
  getAsync: async () => {
    if (inMemoryCms) return inMemoryCms;
    try {
      const cloud = await fetchCmsFromCloud();
      if (cloud && typeof cloud === 'object') {
        const safe = mergeWithDefaults(cloud);
        inMemoryCms = safe;
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
          } catch (e) {}
        }
        return safe;
      }
    } catch (e) {}
    return CMS.get();
  },

  /**
   * Save CMS data directly to Cloud Firestore and update memory/localStorage.
   * Awaits Firestore persistence so caller knows it is safely saved on the cloud server.
   */
  save: async (data) => {
    if (!data || typeof data !== 'object') return false;
    const payload = { ...data, grandFinal2026Seeded: true };
    inMemoryCms = payload;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        window.dispatchEvent(new CustomEvent('cms-updated', { detail: payload }));
        window.dispatchEvent(new Event('storage'));
      } catch (e) {}
    }
    try {
      const ok = await syncCmsToCloud(payload);
      return ok;
    } catch (e) {
      console.warn('CMS cloud save error:', e);
      return false;
    }
  },

  /**
   * Subscribe to real-time CMS content changes.
   * Receives instant callbacks whenever Cloud Firestore updates or local changes occur.
   */
  subscribe: (callback) => {
    if (typeof window === 'undefined' || typeof callback !== 'function') return () => {};
    initRealtimeCmsSync();

    // Fire immediately with current value
    try {
      callback(CMS.get());
    } catch (e) {}

    const handleUpdate = (e) => {
      try {
        if (e?.detail) {
          callback(e.detail);
        } else {
          callback(CMS.get());
        }
      } catch (err) {}
    };

    window.addEventListener('cms-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('focus', () => {
      try {
        callback(CMS.get());
      } catch (e) {}
    });

    return () => {
      window.removeEventListener('cms-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }
};
