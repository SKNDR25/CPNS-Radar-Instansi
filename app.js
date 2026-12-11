(function () {
  const STORAGE_KEY_THEME = 'cpns_radar_theme';
  const STORAGE_KEY_ACTUALS = 'cpns_radar_actual_applicants';
  const STORAGE_KEY_GATE = 'cpns_radar_unlocked';
  const STORAGE_KEY_LOCKED_UNIT_APPLICANTS = 'cpns_radar_locked_unit_applicants';
  const PASSWORD_SHA256 = '2b6d76990ddf864139e243d86977f0044b7de6250cd6c4845877ad8748375bde';
  const PASSWORD_FNV1A = '5d5fb3ed';

  const SUN_SVG = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
  const MOON_SVG = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';

  const OFFICIAL_WEBSITES = {
    'Kementerian Kehutanan': 'https://casn.kehutanan.go.id',
    'Kementerian Kesehatan': 'https://www.kemkes.go.id',
    'Kementerian Imigrasi dan Pemasyarakatan': 'https://kemenimipas.go.id',
    'Badan Pusat Statistik': 'https://www.bps.go.id',
    'Kementerian Agama': 'https://kemenag.go.id',
    'Mahkamah Agung RI': 'https://www.mahkamahagung.go.id',
    'Kementerian Pendidikan Dasar dan Menengah': 'https://www.kemendikbud.go.id',
    'Kementerian Pertanian': 'https://casn.pertanian.go.id',
    'Kementerian Kelautan dan Perikanan': 'https://kkp.go.id',
    'Badan Pengawasan Keuangan dan Pembangunan': 'https://www.bpkp.go.id',
    'Kementerian Keuangan': 'https://www.kemenkeu.go.id',
    'Kejaksaan Republik Indonesia': 'https://www.kejaksaan.go.id',
    'Badan Gizi Nasional': 'https://bgn.go.id',
    'Kementerian Hukum': 'https://www.kemenkum.go.id',
    'Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional': 'https://www.bkkbn.go.id',
    'Badan Pemeriksa Keuangan': 'https://www.bpk.go.id',
    'Kepolisian Negara': 'https://cpns.polri.go.id',
    'Badan Intelijen Negara': 'https://www.bin.go.id',
    'Kementerian Luar Negeri': 'https://kemlu.go.id',
    'Badan Siber dan Sandi Negara': 'https://www.bssn.go.id'
  };

  function getAgencyWebsite(instName) {
    return OFFICIAL_WEBSITES[instName] || 'https://sscasn.bkn.go.id/daftar-formasi/';
  }

  // Ringkasan syarat kritis dari Pengumuman PDF resmi instansi (di luar API SSCASN)
  const AGENCY_PDF_NOTES = {
    'Badan Gizi Nasional': 'IPK min 3,00 · Akreditasi PT & Prodi min B / Baik Sekali · Tanpa TOEFL',
    'Badan Pusat Statistik': 'IPK min 2,75 · PT/Prodi Terakreditasi BAN-PT · Tanpa TOEFL',
    'Kementerian Pertanian': 'IPK min 3,00 · PT/Prodi Terakreditasi · Tanpa TOEFL',
    'Kementerian Hukum': 'IPK min 2,75 · PT/Prodi Terakreditasi · Tanpa TOEFL (SEK.2-KP.02.01-326)',
    'Kementerian Keuangan': 'USIA MAKSIMAL 28 thn (S-1) · IPK min 3,00 · Bebas TOEFL administrasi umum · Tidak pindah min 5 thn (PENG-1/PANREK/2026)',
    'Mahkamah Agung RI': 'WAJIB TOEFL min 450 (ITP) / IELTS 5.0 · IPK min 2,75 · Surat Sehat Dokter Pemerintah',
    'Kementerian Kehutanan': '70.000 formasi (mayoritas Polhut/Manggala Agni bersyarat fisik); cek PG.2/MENHUT',
    'Kepolisian Negara': 'Cek PDF resmi cpns.polri.go.id terkait syarat tinggi badan/kesehatan/SKCK',
    'Badan Intelijen Negara': 'BELUM PERNAH MENIKAH · IPK min 3,30 (PTN/PTS Unggul) atau 3,50 (PTS non-Unggul) · Ijazah asli (PENG-01/PANSEL CPNS/XI/2026)',
    'Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional': 'WAJIB TOEFL ITP/Prediction min 450 atau IELTS 5,0 (2 thn terakhir) · IPK min 3,00 (Umum) · PT/Prodi Terakreditasi (7608/KP.02.02/B4/2026)'
  };

  function getAgencyPdfNote(instName) {
    return AGENCY_PDF_NOTES[instName] || 'Cek PDF pengumuman resmi instansi untuk batas IPK, akreditasi, dan syarat khusus';
  }

  const state = {
    data: window.LIVE_FORMASI_DATA || null,
    focusMode: 'si', // 'si' | 'it' | 'all'
    eduFilter: 's1', // 's1' | 'all'
    locationFilter: 'all', // 'all' | 'jabar'
    projectedNational: 3000000,
    searchQuery: '',
    sortBy: 'score',
    customActuals: {},
    lockedTab: 'syarat', // 'syarat' | 'tugas' | 'skb' | 'tracker'
    lockedUnitApplicants: ''
  };

  const el = {
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    iconTheme: document.getElementById('icon-theme'),
    btnSyncLive: document.getElementById('btn-sync-live'),
    topbarSyncLabel: document.getElementById('topbar-sync-label'),
    pillTotalInstansi: document.getElementById('pill-total-instansi'),
    kpiTotalKuota: document.getElementById('kpi-total-kuota'),
    kpiTotalRows: document.getElementById('kpi-total-rows'),
    kpiItLabel: document.getElementById('kpi-it-label'),
    kpiItKuota: document.getElementById('kpi-it-kuota'),
    kpiItSub: document.getElementById('kpi-it-sub'),
    kpiProjNational: document.getElementById('kpi-proj-national'),
    kpiTopInst: document.getElementById('kpi-top-inst'),
    kpiTopScore: document.getElementById('kpi-top-score'),
    lockedPanel: document.getElementById('locked-target-panel'),
    segBtns: document.querySelectorAll('.seg-btn'),
    eduBtns: document.querySelectorAll('.edu-btn'),
    locBtns: document.querySelectorAll('.loc-btn'),
    sliderNationalProj: document.getElementById('slider-national-proj'),
    lblNationalProj: document.getElementById('lbl-national-proj'),
    presetChips: document.querySelectorAll('.preset-chip'),
    inputSearchInstansi: document.getElementById('input-search-instansi'),
    btnResetActuals: document.getElementById('btn-reset-actuals'),
    selectSortBy: document.getElementById('select-sort-by'),
    topChartList: document.getElementById('top-chart-list'),
    topRankedList: document.getElementById('top-ranked-list'),
    radarTableBody: document.getElementById('radar-table-body'),
    mobileCardsList: document.getElementById('mobile-cards-list'),
    modalDetail: document.getElementById('modal-instansi-detail'),
    modalTitle: document.getElementById('modal-inst-title'),
    modalSubtitle: document.getElementById('modal-inst-subtitle'),
    modalBody: document.getElementById('modal-inst-body'),
    btnCloseModal: document.getElementById('btn-close-modal-detail'),
    toastContainer: document.getElementById('toast-container'),
    mainAppContent: document.getElementById('main-app-content'),
    gateOverlay: document.getElementById('password-gate-overlay'),
    formGate: document.getElementById('form-password-gate'),
    inputGatePassword: document.getElementById('input-gate-password'),
    gateErrorMsg: document.getElementById('gate-error-msg'),
    btnLockApp: document.getElementById('btn-lock-app')
  };

  function init() {
    setupTheme();
    setupPasswordGate();
    loadCustomActuals();
    setupControls();
    renderAll();
  }

  async function verifyPassword(raw) {
    const val = String(raw || '').trim();
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(val));
      const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      return hex === PASSWORD_SHA256;
    }
    let h = 0x811c9dc5;
    for (let i = 0; i < val.length; i++) {
      h ^= val.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0') === PASSWORD_FNV1A;
  }

  function unlockApp() {
    if (el.gateOverlay) el.gateOverlay.style.display = 'none';
    if (el.mainAppContent) el.mainAppContent.style.display = 'flex';
    try {
      sessionStorage.setItem(STORAGE_KEY_GATE, '1');
    } catch (e) {}
  }

  function lockApp() {
    try {
      sessionStorage.removeItem(STORAGE_KEY_GATE);
    } catch (e) {}
    if (el.mainAppContent) el.mainAppContent.style.display = 'none';
    if (el.gateOverlay) el.gateOverlay.style.display = 'flex';
    if (el.inputGatePassword) {
      el.inputGatePassword.value = '';
      el.inputGatePassword.focus();
    }
  }

  function setupPasswordGate() {
    try {
      if (sessionStorage.getItem(STORAGE_KEY_GATE) === '1') {
        unlockApp();
      }
    } catch (e) {}

    if (el.formGate) {
      el.formGate.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = await verifyPassword(el.inputGatePassword ? el.inputGatePassword.value : '');
        if (ok) {
          if (el.gateErrorMsg) el.gateErrorMsg.style.display = 'none';
          unlockApp();
          showToast('Sesi dibuka');
        } else {
          if (el.gateErrorMsg) el.gateErrorMsg.style.display = 'block';
        }
      });
    }

    if (el.btnLockApp) {
      el.btnLockApp.addEventListener('click', lockApp);
    }
  }

  function showToast(msg) {
    if (!el.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'app-toast';
    toast.textContent = msg;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 3600);
  }

  function setupTheme() {
    const saved = localStorage.getItem(STORAGE_KEY_THEME) || 'dark';
    applyTheme(saved);
    if (el.btnThemeToggle) {
      el.btnThemeToggle.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const next = isDark ? 'light' : 'dark';
        localStorage.setItem(STORAGE_KEY_THEME, next);
        applyTheme(next);
      });
    }
  }

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      if (el.iconTheme) el.iconTheme.innerHTML = SUN_SVG;
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (el.iconTheme) el.iconTheme.innerHTML = MOON_SVG;
    }
  }

  function loadCustomActuals() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_ACTUALS);
      state.customActuals = raw ? JSON.parse(raw) : {};
      state.lockedUnitApplicants = localStorage.getItem(STORAGE_KEY_LOCKED_UNIT_APPLICANTS) || '';
    } catch (e) {
      state.customActuals = {};
      state.lockedUnitApplicants = '';
    }
  }

  function saveCustomActuals() {
    try {
      localStorage.setItem(STORAGE_KEY_ACTUALS, JSON.stringify(state.customActuals));
    } catch (e) {}
  }

  function setupControls() {
    el.segBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        el.segBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.focusMode = btn.dataset.focus;
        renderAll();
      });
    });

    el.eduBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        el.eduBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.eduFilter = btn.dataset.edu;
        renderAll();
      });
    });

    el.locBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        el.locBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.locationFilter = btn.dataset.loc;
        renderAll();
      });
    });

    if (el.sliderNationalProj) {
      el.sliderNationalProj.addEventListener('input', (e) => {
        state.projectedNational = Number(e.target.value);
        el.lblNationalProj.textContent = state.projectedNational.toLocaleString('id-ID');
        el.presetChips.forEach((c) => {
          c.classList.toggle('active', Number(c.dataset.proj) === state.projectedNational);
        });
        renderAll();
      });
    }

    el.presetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = Number(chip.dataset.proj);
        state.projectedNational = val;
        if (el.sliderNationalProj) el.sliderNationalProj.value = val;
        el.lblNationalProj.textContent = val.toLocaleString('id-ID');
        el.presetChips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderAll();
      });
    });

    if (el.inputSearchInstansi) {
      el.inputSearchInstansi.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        renderAll();
      });
    }

    if (el.selectSortBy) {
      el.selectSortBy.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderAll();
      });
    }

    if (el.btnResetActuals) {
      el.btnResetActuals.addEventListener('click', () => {
        state.customActuals = {};
        saveCustomActuals();
        renderAll();
        showToast('Input pelamar aktual dikembalikan ke baseline BKN');
      });
    }

    if (el.btnCloseModal) {
      el.btnCloseModal.addEventListener('click', () => {
        el.modalDetail.style.display = 'none';
      });
    }

    if (el.modalDetail) {
      el.modalDetail.addEventListener('click', (e) => {
        if (e.target === el.modalDetail) el.modalDetail.style.display = 'none';
      });
    }

    if (el.btnSyncLive) {
      el.btnSyncLive.addEventListener('click', tryLiveApiSync);
    }
  }

  async function tryLiveApiSync() {
    if (!state.data) return;
    const origHtml = el.btnSyncLive.innerHTML;
    el.btnSyncLive.textContent = 'Menyinkronkan...';
    el.btnSyncLive.disabled = true;

    const isHttp = window.location.protocol.startsWith('http');
    const endpoints = isHttp ? ['/api/bkn', state.data.sourceApi] : [state.data.sourceApi];

    let success = false;
    for (const url of endpoints) {
      if (!url) continue;
      try {
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const json = await resp.json();
        if (json && json.error === false && Array.isArray(json.data)) {
          state.data = rebuildSummaryFromRows(json.data);
          renderAll();
          showToast(`Sync API selesai (${json.data.length.toLocaleString('id-ID')} baris formasi)`);
          success = true;
          break;
        }
      } catch (e) {}
    }

    if (!success) {
      showToast('Mode lokal: jalankan scripts/sync_sscasn_api.py untuk pembaruan offline');
    }

    el.btnSyncLive.innerHTML = origHtml;
    el.btnSyncLive.disabled = false;
  }

  function rebuildSummaryFromRows(rows) {
    const IT_KEYWORDS = [
      'TEKNIK INFORMATIKA', 'SISTEM INFORMASI', 'ILMU KOMPUTER',
      'TEKNOLOGI INFORMASI', 'REKAYASA PERANGKAT LUNAK', 'MANAJEMEN INFORMATIKA', 'INFORMATIKA'
    ];
    const JABAR_KEYWORDS = [
      'JAWA BARAT', 'JABAR', 'BANDUNG', 'BOGOR', 'BEKASI', 'DEPOK', 'CIMAHI',
      'CIREBON', 'TASIKMALAYA', 'GARUT', 'SUKABUMI', 'KARAWANG', 'SUBANG',
      'PURWAKARTA', 'SUMEDANG', 'INDRAMAYU', 'MAJALENGKA', 'KUNINGAN',
      'CIAMIS', 'BANJAR', 'PANGANDARAN', 'CIANJUR', 'CIKAMPEK', 'CIBINONG',
      'CIKARANG', 'NGAMPRAH', 'SOREANG', 'SINGAPARNA', 'PALABUHANRATU'
    ];
    const isJabarLoc = (loc) => {
      const u = String(loc || '').toUpperCase().replace(/BANJARNEGARA|BANJARMASIN|BANJARBARU/g, '');
      return JABAR_KEYWORDS.some((k) => u.includes(k));
    };
    const isS1Edu = (grp, pend) => {
      const combined = `${grp} ${pend}`.toUpperCase();
      return ['S-1', 'S1', 'D-IV', 'DIPLOMA IV', 'SARJANA'].some((k) => combined.includes(k));
    };
    const upsertJob = (jobsMap, row, kuota, jurCount, lokasi) => {
      const key = `${row.jabatan_kode}||${row.nama_jabatan}||${row.jenis_formasi}`;
      if (!jobsMap[key]) {
        jobsMap[key] = {
          kode: row.jabatan_kode || '-', jabatan: row.nama_jabatan || '-',
          jenisFormasi: row.jenis_formasi || 'UMUM', kuota: 0, lokasiCount: 0,
          gajiMin: Number(row.penghasilan_min || 0), gajiMax: Number(row.penghasilan_max || 0),
          jurusanCount: jurCount, lokasiSample: String(lokasi || '-').slice(0, 140)
        };
      }
      jobsMap[key].kuota += kuota;
      jobsMap[key].lokasiCount += 1;
    };

    const map = {};
    rows.forEach((row) => {
      const inst = row.instansi || 'Lainnya';
      const kuota = Number(row.jumlah || 0);
      const grp = (row.group_pendidikan || '').toUpperCase();
      const pend = (row.nama_pendidikan || '').toUpperCase();
      const gmin = Number(row.penghasilan_min || 0);
      const gmax = Number(row.penghasilan_max || 0);
      const lokasi = row.lokasi_formasi || '-';
      const jabar = isJabarLoc(lokasi);
      const s1 = isS1Edu(grp, pend);
      const isIt = IT_KEYWORDS.some((k) => pend.includes(k));
      if (!map[inst]) {
        const existing = (state.data.instansi || []).find((x) => x.instansi === inst);
        map[inst] = {
          instansi: inst, totalKuota: 0, totalRows: 0, itKuota: 0, s1Kuota: 0, s1ItKuota: 0,
          jabarKuota: 0, jabarItKuota: 0, jabarS1Kuota: 0, jabarS1ItKuota: 0,
          smaKuota: 0, gajiMinSum: 0, gajiMaxSum: 0, gajiCount: 0,
          itGajiMaxSum: 0, itGajiCount: 0, avgJurusanSum: 0,
          itJobsMap: {}, s1ItJobsMap: {}, jabarItJobsMap: {}, jabarS1ItJobsMap: {},
          jabarAllJobsMap: {}, jabarS1AllJobsMap: {},
          actualApplicants: existing ? existing.actualApplicants : null
        };
      }
      const s = map[inst];
      s.totalKuota += kuota;
      s.totalRows += 1;
      const jurCount = pend ? pend.split('|').filter((x) => x.trim()).length : 1;
      s.avgJurusanSum += jurCount;
      if (grp.includes('SMA') || grp.includes('SLTA') || grp.includes('SMK')) s.smaKuota += kuota;
      if (gmin > 0 && gmax > 0) { s.gajiMinSum += gmin; s.gajiMaxSum += gmax; s.gajiCount += 1; }
      if (s1) s.s1Kuota += kuota;
      if (isIt) {
        s.itKuota += kuota;
        if (gmax > 0) { s.itGajiMaxSum += gmax; s.itGajiCount += 1; }
        upsertJob(s.itJobsMap, row, kuota, jurCount, lokasi);
        if (s1) {
          s.s1ItKuota += kuota;
          upsertJob(s.s1ItJobsMap, row, kuota, jurCount, lokasi);
        }
      }
      if (jabar) {
        s.jabarKuota += kuota;
        upsertJob(s.jabarAllJobsMap, row, kuota, jurCount, lokasi);
        if (s1) {
          s.jabarS1Kuota += kuota;
          upsertJob(s.jabarS1AllJobsMap, row, kuota, jurCount, lokasi);
        }
        if (isIt) {
          s.jabarItKuota += kuota;
          upsertJob(s.jabarItJobsMap, row, kuota, jurCount, lokasi);
          if (s1) {
            s.jabarS1ItKuota += kuota;
            upsertJob(s.jabarS1ItJobsMap, row, kuota, jurCount, lokasi);
          }
        }
      }
    });
    const instansi = Object.values(map).map((s) => ({
      instansi: s.instansi,
      totalKuota: s.totalKuota,
      totalRows: s.totalRows,
      itKuota: s.itKuota,
      s1Kuota: s.s1Kuota,
      s1ItKuota: s.s1ItKuota,
      jabarKuota: s.jabarKuota,
      jabarItKuota: s.jabarItKuota,
      jabarS1Kuota: s.jabarS1Kuota,
      jabarS1ItKuota: s.jabarS1ItKuota,
      smaKuota: s.smaKuota,
      avgGajiMin: s.gajiCount ? Math.round(s.gajiMinSum / s.gajiCount) : 0,
      avgGajiMax: s.gajiCount ? Math.round(s.gajiMaxSum / s.gajiCount) : 0,
      avgItGajiMax: s.itGajiCount ? Math.round(s.itGajiMaxSum / s.itGajiCount) : 0,
      avgJurusanPerRow: s.totalRows ? Number((s.avgJurusanSum / s.totalRows).toFixed(1)) : 1,
      actualApplicants: s.actualApplicants,
      itJobs: Object.values(s.itJobsMap).sort((a, b) => b.kuota - a.kuota).slice(0, 25),
      s1ItJobs: Object.values(s.s1ItJobsMap).sort((a, b) => b.kuota - a.kuota).slice(0, 25),
      jabarItJobs: Object.values(s.jabarItJobsMap).sort((a, b) => b.kuota - a.kuota).slice(0, 25),
      jabarS1ItJobs: Object.values(s.jabarS1ItJobsMap).sort((a, b) => b.kuota - a.kuota).slice(0, 25),
      jabarAllJobs: Object.values(s.jabarAllJobsMap).sort((a, b) => b.kuota - a.kuota).slice(0, 25),
      jabarS1AllJobs: Object.values(s.jabarS1AllJobsMap).sort((a, b) => b.kuota - a.kuota).slice(0, 25)
    }));
    return {
      lastSynced: new Date().toLocaleString('id-ID'),
      sourceApi: state.data.sourceApi,
      nationalStats: {
        ...state.data.nationalStats,
        totalInstansi: instansi.length,
        totalKuotaApi: instansi.reduce((a, b) => a + b.totalKuota, 0),
        totalItKuotaApi: instansi.reduce((a, b) => a + b.itKuota, 0),
        totalS1KuotaApi: instansi.reduce((a, b) => a + b.s1Kuota, 0),
        totalS1ItKuotaApi: instansi.reduce((a, b) => a + b.s1ItKuota, 0),
        totalJabarKuotaApi: instansi.reduce((a, b) => a + b.jabarKuota, 0),
        totalJabarItKuotaApi: instansi.reduce((a, b) => a + b.jabarItKuota, 0),
        totalJabarS1KuotaApi: instansi.reduce((a, b) => a + b.jabarS1Kuota, 0),
        totalJabarS1ItKuotaApi: instansi.reduce((a, b) => a + b.jabarS1ItKuota, 0),
        totalRowsApi: rows.length
      },
      instansi
    };
  }

  function computeInstansiModels() {
    if (!state.data || !state.data.instansi) return [];
    const list = state.data.instansi;

    const rawWeights = list.map((item) => {
      const kuota = Math.max(1, item.totalKuota);
      const smaFactor = 1 + Math.min(1.8, (item.smaKuota / kuota) * 1.6);
      const salaryMill = (item.avgGajiMax || 8000000) / 1000000;
      const salaryFactor = 0.7 + Math.min(1.6, salaryMill / 10);
      const jurusanFactor = 0.8 + Math.min(1.2, (item.avgJurusanPerRow || 5) / 15);
      const baseWeight = Math.pow(kuota, 0.72) * smaFactor * salaryFactor * jurusanFactor;
      return { instansi: item.instansi, weight: baseWeight };
    });

    const totalWeight = rawWeights.reduce((acc, x) => acc + x.weight, 0) || 1;
    const weightMap = {};
    rawWeights.forEach((x) => { weightMap[x.instansi] = x.weight / totalWeight; });

    const computed = list.map((item) => {
      const isJabar = state.locationFilter === 'jabar';
      const isS1 = state.eduFilter === 's1';
      let kuotaFokus = 0;
      if (isJabar) {
        if (state.focusMode === 'si') kuotaFokus = item.jabarSiKuota || 0;
        else if (state.focusMode === 'it') kuotaFokus = isS1 ? (item.jabarS1ItKuota || 0) : (item.jabarItKuota || 0);
        else kuotaFokus = isS1 ? (item.jabarS1Kuota || 0) : (item.jabarKuota || 0);
      } else {
        if (state.focusMode === 'si') kuotaFokus = item.siKuota || 0;
        else if (state.focusMode === 'it') kuotaFokus = isS1 ? (item.s1ItKuota || 0) : (item.itKuota || 0);
        else kuotaFokus = isS1 ? (item.s1Kuota || 0) : (item.totalKuota || 0);
      }
      const gajiFokus = state.focusMode === 'si'
        ? (item.avgSiGajiMax || item.avgItGajiMax || item.avgGajiMax)
        : (state.focusMode === 'it' ? (item.avgItGajiMax || item.avgGajiMax) : item.avgGajiMax);

      const customVal = state.customActuals[item.instansi];
      const actualTotal = customVal !== undefined && customVal !== '' ? Number(customVal) : item.actualApplicants;

      let modTotalEst = Math.round(state.projectedNational * weightMap[item.instansi]);

      if (actualTotal && actualTotal > 0 && state.projectedNational >= 297061) {
        const scaleFactor = state.projectedNational / 297061;
        const calibratedFromActual = Math.round(actualTotal * Math.pow(scaleFactor, 0.72));
        modTotalEst = Math.max(modTotalEst, calibratedFromActual);
      }

      let modFokusEst = modTotalEst;
      if (kuotaFokus <= 0) {
        modFokusEst = 0;
      } else if (state.focusMode === 'si' || state.focusMode === 'it' || isJabar) {
        const share = kuotaFokus / Math.max(1, item.totalKuota);
        const demandMult = isJabar
          ? (state.focusMode === 'all' ? 1.25 : 1.15)
          : (item.smaKuota > item.itKuota ? 0.52 : 0.82);
        modFokusEst = Math.max(kuotaFokus, Math.round(modTotalEst * share * demandMult));
      }

      const optEst = Math.max(1, Math.round(modFokusEst * 0.65));
      const modEst = Math.max(1, modFokusEst);
      const pesEst = Math.max(1, Math.round(modFokusEst * 1.45));

      const safeKuota = Math.max(1, kuotaFokus);
      const ratioOpt = kuotaFokus > 0 ? optEst / safeKuota : 9999;
      const ratioMod = kuotaFokus > 0 ? modEst / safeKuota : 9999;
      const ratioPes = kuotaFokus > 0 ? pesEst / safeKuota : 9999;

      const tiketSkb = kuotaFokus * 3;
      const skbProbOpt = kuotaFokus > 0 ? Math.min(100, (tiketSkb / optEst) * 100) : 0;
      const skbProbMod = kuotaFokus > 0 ? Math.min(100, (tiketSkb / modEst) * 100) : 0;
      const skbProbPes = kuotaFokus > 0 ? Math.min(100, (tiketSkb / pesEst) * 100) : 0;

      let score = 0;
      if (kuotaFokus > 0) {
        const ratioScore = Math.max(0, Math.min(100, 100 - Math.log10(Math.max(1, ratioMod)) * 42));
        const kuotaScore = Math.min(100, Math.log10(kuotaFokus + 1) * 26);
        const salaryScore = Math.min(100, ((gajiFokus || 7000000) / 18000000) * 100);
        score = Math.round(ratioScore * 0.50 + kuotaScore * 0.30 + salaryScore * 0.20);
      }

      return {
        ...item,
        kuotaFokus,
        gajiFokus,
        actualTotal,
        optEst,
        modEst,
        pesEst,
        ratioOpt,
        ratioMod,
        ratioPes,
        skbProbOpt,
        skbProbMod,
        skbProbPes,
        score
      };
    });

    let filtered = computed.filter((x) => {
      if (x.kuotaFokus <= 0) return false;
      if (state.searchQuery && !x.instansi.toLowerCase().includes(state.searchQuery)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (state.sortBy === 'ratio') return a.ratioMod - b.ratioMod;
      if (state.sortBy === 'kuota') return b.kuotaFokus - a.kuotaFokus;
      if (state.sortBy === 'gaji') return b.gajiFokus - a.gajiFokus;
      return b.score - a.score;
    });

    return filtered;
  }

  function formatRupiah(num) {
    if (!num) return '-';
    return 'Rp ' + (num / 1000000).toFixed(1) + ' jt';
  }

  function renderAll() {
    if (!state.data) return;

    const ns = state.data.nationalStats || {};
    if (el.topbarSyncLabel) el.topbarSyncLabel.textContent = `Sync API: ${state.data.lastSynced}`;
    if (el.pillTotalInstansi) el.pillTotalInstansi.textContent = `${ns.totalInstansi || 0} instansi tayang`;

    const isJabar = state.locationFilter === 'jabar';
    const isS1 = state.eduFilter === 's1';
    if (el.kpiTotalKuota) {
      const val = isJabar
        ? (isS1 ? (ns.totalJabarS1KuotaApi || 0) : (ns.totalJabarKuotaApi || 0))
        : (isS1 ? (ns.totalS1KuotaApi || 0) : (ns.totalKuotaApi || 0));
      el.kpiTotalKuota.textContent = val.toLocaleString('id-ID');
    }
    if (el.kpiTotalRows) {
      const eduText = isS1 ? 'Jenjang S-1 / D-IV' : 'Semua jenjang';
      el.kpiTotalRows.textContent = isJabar
        ? `Jawa Barat · ${eduText}`
        : `${eduText} · ${(ns.totalRowsApi || 0).toLocaleString('id-ID')} baris`;
    }
    if (el.kpiItLabel) {
      el.kpiItLabel.textContent = state.focusMode === 'si' ? 'Formasi S-1 Sistem Informasi' : 'Formasi khusus IT';
    }
    if (el.kpiItKuota) {
      let itVal = 0;
      if (state.focusMode === 'si') {
        itVal = isJabar ? (ns.totalJabarSiKuotaApi || 0) : (ns.totalSiKuotaApi || 0);
      } else {
        itVal = isJabar
          ? (isS1 ? (ns.totalJabarS1ItKuotaApi || 0) : (ns.totalJabarItKuotaApi || 0))
          : (isS1 ? (ns.totalS1ItKuotaApi || 0) : (ns.totalItKuotaApi || 0));
      }
      el.kpiItKuota.textContent = itVal.toLocaleString('id-ID');
    }
    if (el.kpiItSub) {
      el.kpiItSub.textContent = state.focusMode === 'si'
        ? `Jalur Umum · ${isJabar ? 'Jawa Barat' : 'Nasional'}`
        : 'S-1 Informatika, SI, dan TI';
    }
    if (el.kpiProjNational) el.kpiProjNational.textContent = state.projectedNational.toLocaleString('id-ID');

    const models = computeInstansiModels();
    if (models.length > 0 && el.kpiTopInst && el.kpiTopScore) {
      el.kpiTopInst.textContent = models[0].instansi;
      el.kpiTopScore.textContent = `Skor ${models[0].score}/100 · Rasio 1:${models[0].ratioMod.toFixed(1)}`;
    } else if (el.kpiTopInst && el.kpiTopScore) {
      el.kpiTopInst.textContent = '-';
      el.kpiTopScore.textContent = 'Tidak ada data';
    }

    renderLockedPanel();
    renderTopInsights(models.slice(0, 5));
    renderTable(models);
    renderMobileCards(models);
  }

  function renderLockedPanel() {
    if (!el.lockedPanel || !state.data) return;
    const bps = (state.data.instansi || []).find((x) => x.instansi === 'Badan Pusat Statistik');
    const pelBps = bps && bps.actualApplicants ? bps.actualApplicants : 4991;
    const subBps = bps && bps.actualSubmit ? bps.actualSubmit : 695;

    const unitAppNum = Number(state.lockedUnitApplicants || 0);
    const tiketSkb = 39; // 13 kursi x 3
    const bebanTiket = unitAppNum > 0 ? (unitAppNum / tiketSkb).toFixed(1) : '-';
    const peluangSkb = unitAppNum > 0 ? Math.min(100, (tiketSkb / unitAppNum) * 100).toFixed(1) + '%' : '-';

    let tabHtml = '';
    if (state.lockedTab === 'syarat') {
      tabHtml = `
        <strong>Pengumuman Resmi BPS: B-2/02000/KP.100/2026</strong>
        <ul>
          <li><strong>IPK Minimal:</strong> 2,75 (skala 4,00) untuk perguruan tinggi dalam/luar negeri.</li>
          <li><strong>Akreditasi:</strong> PT dan/atau Prodi wajib terakreditasi BAN-PT / PDDikti pada tanggal kelulusan di ijazah (tidak mengunci harus B / Baik Sekali).</li>
          <li><strong>Bahasa Inggris (TOEFL):</strong> Tidak disyaratkan (bebas TOEFL).</li>
          <li><strong>Usia:</strong> 18 – 35 tahun saat menyelesaikan pendaftaran online di SSCASN.</li>
          <li><strong>Dokumen Unggahan Wajib (Umum — PDF terpisah):</strong> (1) Surat Lamaran otomatis dari SSCASN ke <em>Kepala BPS c.q. Ketua Pansel ASN BPS T.A. 2026 di Jakarta</em> (TTD basah/elektronik + 1 meterai tempel/e-meterai), (2) Transkrip Nilai asli berwarna, dan (3) Bukti Akreditasi Prodi BAN-PT/PDDikti. <em>(Tanpa pasfoto &amp; tanpa akta kelahiran untuk Umum).</em></li>
        </ul>
      `;
    } else if (state.lockedTab === 'tugas') {
      tabHtml = `
        <strong>Uraian Tugas Resmi (API BKN · Kode JF0010504)</strong>
        <p style="margin-top:6px;">Melaksanakan kegiatan Tata Kelola dan Tata Laksana Teknologi Informasi, Infrastruktur Teknologi Informasi, serta Sistem Informasi dan Multimedia untuk menjamin terlaksananya proses bisnis dalam mencapai tujuan instansi.</p>
        <p style="margin-top:8px;"><strong>Sebaran 13 Titik Umum Jabar (@1 kursi = 3 tiket SKB/titik):</strong> BPS Kab. Bogor, Kab. Sukabumi, Kab. Cianjur, Kab. Bandung, Kab. Garut, Kab. Majalengka, Kab. Indramayu, Kab. Subang, Kab. Karawang, Kab. Bekasi, Kota Bogor, Kota Bekasi, Kota Depok. <em>(Catatan: BPS Kota Bandung = 0 Umum, khusus Disabilitas).</em></p>
        <p style="margin-top:6px;"><strong>Prodi Diterima (40 Prodi):</strong> Rumpun IT/Komputer (Sistem Informasi, Teknik Informatika, Ilmu Komputer, TI, Manajemen Informatika, Sains Data), Statistika, Matematika, Teknik Elektro, Geodesi/Geomatika, Teknik Sipil, dan DKV. Tidak dibuka untuk Hukum, Ekonomi, atau Manajemen.</p>
      `;
    } else if (state.lockedTab === 'skb') {
      tabHtml = `
        <strong>Format &amp; Materi Pokok SKB (PermenPANRB No. 32 Tahun 2020)</strong>
        <p style="margin-top:6px;">Bobot nilai akhir: <strong>SKD 40% + SKB 60%</strong>. Metode utama menggunakan CAT BKN (100 soal, 90 menit).</p>
        <ul>
          <li><strong>IT Enterprise:</strong> Arsitektur Enterprise, strategi &amp; tata kelola TI (COBIT / SPBE).</li>
          <li><strong>Manajemen Layanan TI:</strong> Kerangka kerja ITIL, manajemen insiden, masalah, perubahan, dan SLA.</li>
          <li><strong>Pengelolaan Data:</strong> Basis data (SQL/NoSQL, normalisasi), data warehouse, big data, backup &amp; recovery.</li>
          <li><strong>Manajemen Risiko &amp; Keamanan TI:</strong> Audit TI, mitigasi risiko, standar ISO/IEC 27001.</li>
          <li><strong>Infrastruktur &amp; Jaringan:</strong> Server, data center, TCP/IP, routing, switching, firewall, VPN.</li>
          <li><strong>Sistem Informasi &amp; Multimedia:</strong> SDLC, analisis perancangan sistem, serta konteks Satu Data Indonesia (Perpres 39/2019).</li>
        </ul>
      `;
    } else {
      tabHtml = `
        <strong>Kalkulator Peluang Riil Unit BPS Jawa Barat (Dari Login SSCASN)</strong>
        <p style="margin-top:6px;">Masukkan jumlah pelamar yang tertera pada formasi <em>Pranata Komputer Ahli Pertama · Provinsi Jawa Barat</em> di portal <code>daftar-sscasn.bkn.go.id</code>:</p>
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin-top:10px;">
          <input type="number" min="0" id="input-locked-unit-app" class="input-actual" style="width:130px; text-align:left;" value="${escapeHtml(state.lockedUnitApplicants)}" placeholder="Contoh: 250">
          <span class="tabular" style="font-size:13px;">Beban per tiket SKB: <strong>${bebanTiket}</strong> orang/tiket · Peluang masuk 39 besar SKB: <strong style="color:var(--sem-good);">${peluangSkb}</strong></span>
        </div>
      `;
    }

    el.lockedPanel.innerHTML = `
      <div class="locked-header">
        <div>
          <span class="locked-badge">✅ SUDAH SUBMIT FINAL (LOCKED)</span>
          <div class="locked-title">Badan Pusat Statistik · Pranata Komputer Ahli Pertama</div>
          <div class="locked-sub">Lokasi: Provinsi Jawa Barat · Jalur Umum · Kode JF0010504</div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="https://casn.bps.go.id" target="_blank" rel="noopener noreferrer" class="btn-detail-sm" style="display:inline-flex; align-items:center; text-decoration:none;">Portal CASN BPS ↗</a>
          <a href="https://sscasn.bkn.go.id/daftar-formasi/" target="_blank" rel="noopener noreferrer" class="btn-detail-sm" style="display:inline-flex; align-items:center; text-decoration:none;">Portal SSCASN ↗</a>
        </div>
      </div>

      <div class="locked-metrics-grid">
        <div class="locked-metric-box">
          <div class="locked-metric-lbl">Kuota Jabar (Per Kab/Kota)</div>
          <div class="locked-metric-val">13 titik (@1 kursi · 3 SKB)</div>
        </div>
        <div class="locked-metric-box">
          <div class="locked-metric-lbl">Rentang gaji (API)</div>
          <div class="locked-metric-val">Rp 6,8 – 9,4 jt</div>
        </div>
        <div class="locked-metric-box">
          <div class="locked-metric-lbl">Pelamar global BPS (BKN)</div>
          <div class="locked-metric-val">${pelBps.toLocaleString('id-ID')} (${subBps.toLocaleString('id-ID')} submit)</div>
        </div>
        <div class="locked-metric-box">
          <div class="locked-metric-lbl">Syarat kunci</div>
          <div class="locked-metric-val" style="color:var(--sem-good);">IPK 2,75 · Bebas TOEFL</div>
        </div>
      </div>

      <div class="locked-tabs">
        <button type="button" class="locked-tab-btn ${state.lockedTab === 'syarat' ? 'active' : ''}" data-ltab="syarat">Syarat &amp; berkas</button>
        <button type="button" class="locked-tab-btn ${state.lockedTab === 'tugas' ? 'active' : ''}" data-ltab="tugas">Uraian tugas &amp; prodi</button>
        <button type="button" class="locked-tab-btn ${state.lockedTab === 'skb' ? 'active' : ''}" data-ltab="skb">Kisi-kisi SKB (6 pilar)</button>
        <button type="button" class="locked-tab-btn ${state.lockedTab === 'tracker' ? 'active' : ''}" data-ltab="tracker">Hitung pelamar unit SSCASN</button>
      </div>

      <div class="locked-tab-body">${tabHtml}</div>
    `;

    el.lockedPanel.querySelectorAll('.locked-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.lockedTab = btn.dataset.ltab;
        renderLockedPanel();
      });
    });

    const inpUnit = document.getElementById('input-locked-unit-app');
    if (inpUnit) {
      inpUnit.addEventListener('change', (e) => {
        state.lockedUnitApplicants = e.target.value.trim();
        try {
          localStorage.setItem(STORAGE_KEY_LOCKED_UNIT_APPLICANTS, state.lockedUnitApplicants);
        } catch (err) {}
        renderLockedPanel();
        showToast('Angka pelamar unit BPS Jabar diperbarui');
      });
    }
  }

  function renderTopInsights(topList) {
    if (el.topChartList) {
      if (topList.length === 0) {
        el.topChartList.innerHTML = '<p style="color:var(--text-muted); font-size:13px;">Tidak ada instansi yang cocok</p>';
      } else {
        el.topChartList.innerHTML = topList.map((item, idx) => `
          <div class="chart-row ${idx === 0 ? 'is-top' : ''}" data-inst="${escapeHtml(item.instansi)}">
            <div class="chart-row-meta">
              <span class="chart-row-name">${idx + 1}. ${escapeHtml(item.instansi)}</span>
              <span class="chart-row-val">${item.score}/100</span>
            </div>
            <div class="chart-track">
              <div class="chart-fill" style="width:${item.score}%;"></div>
            </div>
          </div>
        `).join('');

        el.topChartList.querySelectorAll('.chart-row').forEach((row) => {
          row.addEventListener('click', () => openDetailModal(row.dataset.inst));
        });
      }
    }

    if (el.topRankedList) {
      if (topList.length === 0) {
        el.topRankedList.innerHTML = '<p style="color:var(--text-muted); font-size:13px;">Tidak ada data</p>';
      } else {
        el.topRankedList.innerHTML = topList.map((item, idx) => `
          <div class="ranked-item" data-inst="${escapeHtml(item.instansi)}">
            <div class="ranked-left">
              <span class="rank-num">#${idx + 1}</span>
              <div style="min-width:0;">
                <div class="ranked-name">${escapeHtml(item.instansi)}</div>
                <div class="ranked-sub">${item.kuotaFokus.toLocaleString('id-ID')} kursi · ${formatRupiah(item.gajiFokus)}</div>
              </div>
            </div>
            <div class="ranked-right">
              <div style="font-size:13px; font-weight:500; color:var(--text-primary);">1 : ${item.ratioMod.toFixed(1)}</div>
              <div style="font-size:12px; color:var(--sem-good);">SKB ${item.skbProbMod.toFixed(0)}%</div>
            </div>
          </div>
        `).join('');

        el.topRankedList.querySelectorAll('.ranked-item').forEach((row) => {
          row.addEventListener('click', () => openDetailModal(row.dataset.inst));
        });
      }
    }
  }

  function renderTable(models) {
    if (!el.radarTableBody) return;
    if (models.length === 0) {
      el.radarTableBody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:24px; color:var(--text-muted);">Data tidak ditemukan</td></tr>';
      return;
    }

    el.radarTableBody.innerHTML = models.map((item, idx) => {
      const rank = idx + 1;
      const scoreClass = item.score >= 72 ? 'score-high' : item.score >= 55 ? 'score-mid' : 'score-low';
      const actualInputVal = item.actualTotal !== null && item.actualTotal !== undefined ? item.actualTotal : '';

      const siteUrl = getAgencyWebsite(item.instansi);
      const siteHost = siteUrl.replace(/^https?:\/\//, '').split('/')[0];

      return `
        <tr>
          <td class="tabular" style="color:var(--text-muted);">${rank}</td>
          <td>
            <div class="inst-title">${escapeHtml(item.instansi)}</div>
            <div class="inst-meta">Total ${item.totalKuota.toLocaleString('id-ID')} · SMA ${item.smaKuota.toLocaleString('id-ID')}</div>
            <a href="${escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer" class="inst-link">${escapeHtml(siteHost)} ↗</a>
          </td>
          <td class="num">
            <div style="font-weight:500; color:var(--text-primary);">${item.kuotaFokus.toLocaleString('id-ID')}</div>
            <div style="font-size:11px; color:var(--text-muted);">SKB ${(item.kuotaFokus * 3).toLocaleString('id-ID')}</div>
          </td>
          <td class="num" style="white-space:nowrap;">${formatRupiah(item.gajiFokus)}</td>
          <td class="num">
            <input type="number" min="0" class="input-actual" data-inst="${escapeHtml(item.instansi)}" value="${actualInputVal}" placeholder="0">
            ${item.actualTotal ? `<div class="calibrated-note">BKN${item.actualSubmit ? ' · Submit ' + item.actualSubmit.toLocaleString('id-ID') : ''}</div>` : ''}
          </td>
          <td>
            <div class="scenario-stack">
              <span class="sc-row"><span class="dot dot-good"></span>Opt ${item.optEst.toLocaleString('id-ID')} (1:${item.ratioOpt.toFixed(1)})</span>
              <span class="sc-row"><span class="dot dot-mod"></span>Mod ${item.modEst.toLocaleString('id-ID')} (1:${item.ratioMod.toFixed(1)})</span>
              <span class="sc-row"><span class="dot dot-bad"></span>Pes ${item.pesEst.toLocaleString('id-ID')} (1:${item.ratioPes.toFixed(1)})</span>
            </div>
          </td>
          <td class="num">
            <div class="scenario-stack" style="align-items:flex-end;">
              <span style="color:var(--sem-good);">${item.skbProbOpt.toFixed(0)}%</span>
              <span style="color:var(--accent);">${item.skbProbMod.toFixed(0)}%</span>
              <span style="color:var(--sem-bad);">${item.skbProbPes.toFixed(0)}%</span>
            </div>
          </td>
          <td class="num"><span class="score-pill ${scoreClass}">${item.score}</span></td>
          <td class="num">
            <button type="button" class="btn-detail-sm btn-open-detail" data-inst="${escapeHtml(item.instansi)}">Detail</button>
          </td>
        </tr>
      `;
    }).join('');

    bindActualAndDetailListeners(el.radarTableBody);
  }

  function renderMobileCards(models) {
    if (!el.mobileCardsList) return;
    if (models.length === 0) {
      el.mobileCardsList.innerHTML = '<p style="text-align:center; padding:16px; color:var(--text-muted);">Data tidak ditemukan</p>';
      return;
    }

    el.mobileCardsList.innerHTML = models.map((item, idx) => {
      const rank = idx + 1;
      const scoreClass = item.score >= 72 ? 'score-high' : item.score >= 55 ? 'score-mid' : 'score-low';
      const actualInputVal = item.actualTotal !== null && item.actualTotal !== undefined ? item.actualTotal : '';

      const siteUrl = getAgencyWebsite(item.instansi);
      const siteHost = siteUrl.replace(/^https?:\/\//, '').split('/')[0];

      return `
        <div class="mob-inst-card">
          <div style="display:flex; justify-content:space-between; align-items:start; gap:8px; margin-bottom:8px;">
            <div>
              <span class="tabular" style="font-size:12px; color:var(--text-muted);">#${rank}</span>
              <div style="font-weight:600; font-size:14px; line-height:1.35;">${escapeHtml(item.instansi)}</div>
              <a href="${escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer" class="inst-link">${escapeHtml(siteHost)} ↗</a>
            </div>
            <span class="score-pill ${scoreClass}">${item.score}</span>
          </div>

          <div class="tabular" style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:12px; color:var(--text-secondary); margin-bottom:10px;">
            <div>Kuota: <strong style="color:var(--text-primary); font-weight:500;">${item.kuotaFokus.toLocaleString('id-ID')}</strong></div>
            <div>Gaji max: <strong style="color:var(--text-primary); font-weight:500;">${formatRupiah(item.gajiFokus)}</strong></div>
          </div>

          <div class="scenario-stack" style="background:var(--surface); border:1px solid var(--border); padding:8px 10px; border-radius:8px; margin-bottom:10px;">
            <span class="sc-row"><span class="dot dot-good"></span>Opt: 1:${item.ratioOpt.toFixed(1)} (SKB ${item.skbProbOpt.toFixed(0)}%)</span>
            <span class="sc-row"><span class="dot dot-mod"></span>Mod: 1:${item.ratioMod.toFixed(1)} (SKB ${item.skbProbMod.toFixed(0)}%)</span>
            <span class="sc-row"><span class="dot dot-bad"></span>Pes: 1:${item.ratioPes.toFixed(1)} (SKB ${item.skbProbPes.toFixed(0)}%)</span>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="display:flex; align-items:center; gap:6px; font-size:12px; color:var(--text-muted);">
              <span>Aktual</span>
              <input type="number" min="0" class="input-actual" style="width:84px;" data-inst="${escapeHtml(item.instansi)}" value="${actualInputVal}" placeholder="0">
            </div>
            <button type="button" class="btn-detail-sm btn-open-detail" data-inst="${escapeHtml(item.instansi)}">Detail jabatan</button>
          </div>
        </div>
      `;
    }).join('');

    bindActualAndDetailListeners(el.mobileCardsList);
  }

  function bindActualAndDetailListeners(container) {
    container.querySelectorAll('.input-actual').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const inst = e.target.dataset.inst;
        const val = e.target.value.trim();
        if (val === '') {
          delete state.customActuals[inst];
        } else {
          state.customActuals[inst] = Number(val);
        }
        saveCustomActuals();
        renderAll();
        showToast(`Data aktual ${inst} diperbarui`);
      });
    });

    container.querySelectorAll('.btn-open-detail').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.inst));
    });
  }

  function openDetailModal(instName) {
    if (!state.data) return;
    const item = state.data.instansi.find((x) => x.instansi === instName);
    if (!item) return;

    const isJabar = state.locationFilter === 'jabar';
    const isS1 = state.eduFilter === 's1';
    const siteUrl = getAgencyWebsite(item.instansi);
    const pdfNote = getAgencyPdfNote(item.instansi);
    el.modalTitle.textContent = item.instansi;
    const activeItKuota = isJabar
      ? (state.focusMode === 'si' ? (item.jabarSiKuota || 0) : (isS1 ? (item.jabarS1ItKuota || 0) : (item.jabarItKuota || 0)))
      : (state.focusMode === 'si' ? (item.siKuota || 0) : (isS1 ? (item.s1ItKuota || 0) : (item.itKuota || 0)));
    el.modalSubtitle.innerHTML = `${isJabar ? 'Lokasi Jawa Barat' : 'Nasional'} · ${isS1 ? 'S-1 / D-IV' : 'Semua jenjang'} · Kuota ${activeItKuota.toLocaleString('id-ID')} · Gaji max rata-rata ${formatRupiah(item.avgGajiMax)} · <a href="${escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent); text-decoration:none;">Website resmi ↗</a><div style="margin-top:6px; padding:6px 10px; border-radius:6px; background:var(--surface-subtle); color:var(--text-secondary); font-size:12px;"><strong>Syarat Pengumuman Instansi:</strong> ${escapeHtml(pdfNote)}</div>`;

    let jobs = [];
    if (isJabar) {
      if (state.focusMode === 'si') jobs = item.jabarSiJobs || [];
      else if (state.focusMode === 'it') jobs = isS1 ? (item.jabarS1ItJobs || []) : (item.jabarItJobs || []);
      else jobs = isS1 ? (item.jabarS1AllJobs || []) : (item.jabarAllJobs || []);
    } else {
      if (state.focusMode === 'si') jobs = item.siJobs || [];
      else jobs = isS1 ? (item.s1ItJobs || []) : (item.itJobs || []);
    }
    if (jobs.length === 0) {
      el.modalBody.innerHTML = '<p style="color:var(--text-muted); padding:16px 0; font-size:13px;">Tidak ada formasi yang cocok pada filter ini</p>';
    } else {
      el.modalBody.innerHTML = `
        <table class="radar-table" style="font-size:12px; display:table;">
          <thead>
            <tr>
              <th>Nama jabatan</th>
              <th>Jenis</th>
              <th class="num">Kuota</th>
              <th class="num">Unit</th>
              <th class="num">Gaji (API)</th>
            </tr>
          </thead>
          <tbody>
            ${jobs.map((j) => `
              <tr>
                <td>
                  <div style="font-weight:500; color:var(--text-primary);">${escapeHtml(j.jabatan)}</div>
                  <div style="font-size:11px; color:var(--text-muted);">Kode ${escapeHtml(j.kode)} · ${j.jurusanCount} prodi${j.lokasiSample ? ' · ' + escapeHtml(j.lokasiSample) : ''}</div>
                </td>
                <td>${escapeHtml(j.jenisFormasi)}</td>
                <td class="num" style="font-weight:500; color:var(--accent);">${j.kuota.toLocaleString('id-ID')}</td>
                <td class="num">${j.lokasiCount} unit</td>
                <td class="num" style="white-space:nowrap;">${formatRupiah(j.gajiMin)} – ${formatRupiah(j.gajiMax)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    el.modalDetail.style.display = 'flex';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
