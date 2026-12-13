import urllib.request
import ssl
import json
from datetime import datetime
import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EVENT_ID = "01a1f6d0-b9de-7098-8ffc-ea929f5ad285"
API_URL = f"https://api-rekrutmen.bkn.go.id/portal/api/spf/{EVENT_ID}"

IT_KEYWORDS = [
    "TEKNIK INFORMATIKA",
    "SISTEM INFORMASI",
    "ILMU KOMPUTER",
    "TEKNOLOGI INFORMASI",
    "REKAYASA PERANGKAT LUNAK",
    "MANAJEMEN INFORMATIKA",
    "INFORMATIKA"
]

JABAR_KEYWORDS = [
    "JAWA BARAT", "JABAR", "BANDUNG", "BOGOR", "BEKASI", "DEPOK", "CIMAHI",
    "CIREBON", "TASIKMALAYA", "GARUT", "SUKABUMI", "KARAWANG", "SUBANG",
    "PURWAKARTA", "SUMEDANG", "INDRAMAYU", "MAJALENGKA", "KUNINGAN",
    "CIAMIS", "BANJAR", "PANGANDARAN", "CIANJUR", "CIKAMPEK", "CIBINONG",
    "CIKARANG", "NGAMPRAH", "SOREANG", "SINGAPARNA", "PALABUHANRATU"
]

# Data pelamar & submit resmi dari rilis BKN (Update 4 Desember 2026 11:00 WIB + baseline 1-3 Des untuk instansi yang belum dirinci)
OFFICIAL_BKN_APPLICANTS = {
    "Kementerian Kehutanan": 215375,
    "Kementerian Hukum": 129663,
    "Kementerian Imigrasi dan Pemasyarakatan": 179581,
    "Kementerian Hak Asasi Manusia": 101995,
    "Mahkamah Agung RI": 29982,
    "Badan Pengawasan Keuangan dan Pembangunan": 29724,
    "Badan Pusat Statistik": 106565,
    "Kementerian Koperasi": 27315,
    "Kementerian Pertanian": 26942,
    "Badan Pemeriksa Keuangan": 25861,
    "Badan Gizi Nasional": 21353,
    "Kementerian Pendidikan Dasar dan Menengah": 18442,
    "Badan Siber dan Sandi Negara": 16337,
    "Kementerian Keuangan": 11426,
    "Kementerian Kelautan dan Perikanan": 16415,
    "Kementerian Agama": 8395,
    "Kepolisian Negara": 8329,
    "Kementerian Kesehatan": 12074,
    "Kejaksaan Republik Indonesia": 1761,
    "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional": 1579,
    "Badan Intelijen Negara": 329,
    "Kementerian Luar Negeri": 110,
}

OFFICIAL_BKN_SUBMITS = {
    "Kementerian Kehutanan": 111608,
    "Kementerian Hukum": 72764,
    "Kementerian Imigrasi dan Pemasyarakatan": 92064,
    "Kementerian Hak Asasi Manusia": 57230,
    "Mahkamah Agung RI": 4013,
    "Badan Pengawasan Keuangan dan Pembangunan": 11874,
    "Badan Pusat Statistik": 54127,
    "Kementerian Koperasi": 11208,
    "Kementerian Pertanian": 9456,
    "Badan Pemeriksa Keuangan": 7770,
    "Badan Gizi Nasional": 5639,
    "Kementerian Pendidikan Dasar dan Menengah": 3242,
    "Badan Siber dan Sandi Negara": 1426,
    "Kementerian Keuangan": 4093,
    "Kementerian Kelautan dan Perikanan": 6169,
    "Kementerian Agama": 3049,
    "Kepolisian Negara": 1698,
    "Kementerian Kesehatan": 3577,
    "Kejaksaan Republik Indonesia": 61,
    "Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional": 139,
    "Badan Intelijen Negara": 4,
    "Kementerian Luar Negeri": 0,
}


def is_jabar_location(loc):
    u = (loc or "").upper()
    u_clean = u.replace("BANJARNEGARA", "").replace("BANJARMASIN", "").replace("BANJARBARU", "")
    return any(k in u_clean for k in JABAR_KEYWORDS)


def is_s1_education(grp, pend):
    combined = f"{grp} {pend}".upper()
    return any(k in combined for k in ("S-1", "S1", "D-IV", "DIPLOMA IV", "SARJANA"))


def is_s1_si_umum(jenis_formasi, pend):
    if (jenis_formasi or "").upper() != "UMUM":
        return False
    parts = [p.strip().upper() for p in (pend or "").split("|") if p.strip()]
    return "S-1 SISTEM INFORMASI" in parts


def fetch_spf_data():
    import gzip
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE

    for attempt in range(1, 4):
        req = urllib.request.Request(
            API_URL,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Accept-Encoding": "gzip, deflate",
                "Origin": "https://sscasn.bkn.go.id",
                "Referer": "https://sscasn.bkn.go.id/",
            },
        )
        print(f"Fetching {API_URL} (attempt {attempt}/3) ...")
        try:
            with urllib.request.urlopen(req, context=ctx, timeout=90) as resp:
                raw = resp.read()
                if (resp.headers.get("Content-Encoding") or "").lower() == "gzip":
                    raw = gzip.decompress(raw)
                payload = json.loads(raw.decode("utf-8", errors="ignore"))
            if payload.get("error") is not False:
                raise RuntimeError(f"API error: {payload.get('message')}")
            return payload.get("data", [])
        except Exception as exc:
            print(f"Attempt {attempt} failed: {exc}")
            if attempt == 3:
                raise


def upsert_job(jobs_map, row, kuota, jurusan_count, lokasi):
    kode = row.get("jabatan_kode") or "-"
    jabatan = row.get("nama_jabatan") or "-"
    jenis_formasi = row.get("jenis_formasi") or "UMUM"
    gmin = int(row.get("penghasilan_min") or 0)
    gmax = int(row.get("penghasilan_max") or 0)

    reqs = [p.get("nama", "") for p in (row.get("persyaratan") or [])]
    has_toefl = any("TOEFL" in r.upper() or "IELTS" in r.upper() for r in reqs)

    job_key = f"{kode}||{jabatan}||{jenis_formasi}"
    if job_key not in jobs_map:
        jobs_map[job_key] = {
            "kode": kode,
            "jabatan": jabatan,
            "jenisFormasi": jenis_formasi,
            "kuota": 0,
            "lokasiCount": 0,
            "gajiMin": gmin,
            "gajiMax": gmax,
            "jurusanCount": jurusan_count,
            "lokasiSample": lokasi[:140] if lokasi else "-",
            "hasToefl": has_toefl
        }
    j = jobs_map[job_key]
    j["kuota"] += kuota
    j["lokasiCount"] += 1
    if gmin > 0 and (j["gajiMin"] == 0 or gmin < j["gajiMin"]):
        j["gajiMin"] = gmin
    if gmax > j["gajiMax"]:
        j["gajiMax"] = gmax


def build_summary(rows):
    inst_map = {}

    for row in rows:
        inst = row.get("instansi") or "Lainnya"
        kuota = int(row.get("jumlah") or 0)
        grp = (row.get("group_pendidikan") or "").upper()
        pend = (row.get("nama_pendidikan") or "").upper()
        gmin = int(row.get("penghasilan_min") or 0)
        gmax = int(row.get("penghasilan_max") or 0)
        lokasi = row.get("lokasi_formasi") or "-"
        jabar = is_jabar_location(lokasi)
        s1 = is_s1_education(grp, pend)
        is_it = any(k in pend for k in IT_KEYWORDS)
        is_si = is_s1_si_umum(row.get("jenis_formasi"), pend)

        if inst not in inst_map:
            inst_map[inst] = {
                "instansi": inst,
                "totalKuota": 0,
                "totalRows": 0,
                "itKuota": 0,
                "s1Kuota": 0,
                "s1ItKuota": 0,
                "siKuota": 0,
                "jabarKuota": 0,
                "jabarItKuota": 0,
                "jabarS1Kuota": 0,
                "jabarS1ItKuota": 0,
                "jabarSiKuota": 0,
                "smaKuota": 0,
                "gajiMinSum": 0,
                "gajiMaxSum": 0,
                "gajiCount": 0,
                "itGajiMaxSum": 0,
                "itGajiCount": 0,
                "siGajiMaxSum": 0,
                "siGajiCount": 0,
                "avgJurusanPerRowSum": 0,
                "itJobsMap": {},
                "s1ItJobsMap": {},
                "siJobsMap": {},
                "jabarItJobsMap": {},
                "jabarS1ItJobsMap": {},
                "jabarSiJobsMap": {},
                "jabarAllJobsMap": {},
                "jabarS1AllJobsMap": {},
                "actualApplicants": OFFICIAL_BKN_APPLICANTS.get(inst, None),
                "actualSubmit": OFFICIAL_BKN_SUBMITS.get(inst, None),
            }

        s = inst_map[inst]
        s["totalKuota"] += kuota
        s["totalRows"] += 1
        jurusan_count = len([p for p in pend.split("|") if p.strip()]) if pend else 1
        s["avgJurusanPerRowSum"] += jurusan_count

        if any(k in grp for k in ("SMA", "SLTA", "SMK")):
            s["smaKuota"] += kuota

        if gmin > 0 and gmax > 0:
            s["gajiMinSum"] += gmin
            s["gajiMaxSum"] += gmax
            s["gajiCount"] += 1

        if s1:
            s["s1Kuota"] += kuota

        if is_it:
            s["itKuota"] += kuota
            if gmax > 0:
                s["itGajiMaxSum"] += gmax
                s["itGajiCount"] += 1
            upsert_job(s["itJobsMap"], row, kuota, jurusan_count, lokasi)
            if s1:
                s["s1ItKuota"] += kuota
                upsert_job(s["s1ItJobsMap"], row, kuota, jurusan_count, lokasi)

        if is_si:
            s["siKuota"] += kuota
            if gmax > 0:
                s["siGajiMaxSum"] += gmax
                s["siGajiCount"] += 1
            upsert_job(s["siJobsMap"], row, kuota, jurusan_count, lokasi)

        if jabar:
            s["jabarKuota"] += kuota
            upsert_job(s.jabarAllJobsMap if hasattr(s, 'jabarAllJobsMap') else s["jabarAllJobsMap"], row, kuota, jurusan_count, lokasi)
            if is_si:
                s["jabarSiKuota"] += kuota
                upsert_job(s["jabarSiJobsMap"], row, kuota, jurusan_count, lokasi)
            if s1:
                s["jabarS1Kuota"] += kuota
                upsert_job(s["jabarS1AllJobsMap"], row, kuota, jurusan_count, lokasi)
            if is_it:
                s["jabarItKuota"] += kuota
                upsert_job(s["jabarItJobsMap"], row, kuota, jurusan_count, lokasi)
                if s1:
                    s["jabarS1ItKuota"] += kuota
                    upsert_job(s["jabarS1ItJobsMap"], row, kuota, jurusan_count, lokasi)

    instansi_list = []
    for inst, s in inst_map.items():
        avg_gaji_min = round(s["gajiMinSum"] / s["gajiCount"]) if s["gajiCount"] else 0
        avg_gaji_max = round(s["gajiMaxSum"] / s["gajiCount"]) if s["gajiCount"] else 0
        avg_it_gaji_max = round(s["itGajiMaxSum"] / s["itGajiCount"]) if s["itGajiCount"] else avg_gaji_max
        avg_si_gaji_max = round(s["siGajiMaxSum"] / s["siGajiCount"]) if s["siGajiCount"] else avg_it_gaji_max
        avg_jurusan = round(s["avgJurusanPerRowSum"] / s["totalRows"], 1) if s["totalRows"] else 1.0

        instansi_list.append({
            "instansi": inst,
            "totalKuota": s["totalKuota"],
            "totalRows": s["totalRows"],
            "itKuota": s["itKuota"],
            "s1Kuota": s["s1Kuota"],
            "s1ItKuota": s["s1ItKuota"],
            "siKuota": s["siKuota"],
            "jabarKuota": s["jabarKuota"],
            "jabarItKuota": s["jabarItKuota"],
            "jabarS1Kuota": s["jabarS1Kuota"],
            "jabarS1ItKuota": s["jabarS1ItKuota"],
            "jabarSiKuota": s["jabarSiKuota"],
            "smaKuota": s["smaKuota"],
            "avgGajiMin": avg_gaji_min,
            "avgGajiMax": avg_gaji_max,
            "avgItGajiMax": avg_it_gaji_max,
            "avgSiGajiMax": avg_si_gaji_max,
            "avgJurusanPerRow": avg_jurusan,
            "actualApplicants": s["actualApplicants"],
            "actualSubmit": s["actualSubmit"],
            "itJobs": sorted(s["itJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
            "s1ItJobs": sorted(s["s1ItJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
            "siJobs": sorted(s["siJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
            "jabarItJobs": sorted(s["jabarItJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
            "jabarS1ItJobs": sorted(s["jabarS1ItJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
            "jabarSiJobs": sorted(s["jabarSiJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
            "jabarAllJobs": sorted(s["jabarAllJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
            "jabarS1AllJobs": sorted(s["jabarS1AllJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)[:25],
        })

    instansi_list.sort(key=lambda x: x["totalKuota"], reverse=True)

    return {
        "lastSynced": datetime.now().strftime("%d %B %Y, %H:%M WIB"),
        "sourceApi": API_URL,
        "eventName": "Seleksi CASN Nasional 2026",
        "nationalStats": {
            "totalAccounts": 435000,
            "currentApplicants": 1344547,
            "currentSubmit": 654546,
            "projectedFinalApplicants": 3000000,
            "totalInstansi": len(instansi_list),
            "totalKuotaApi": sum(x["totalKuota"] for x in instansi_list),
            "totalItKuotaApi": sum(x["itKuota"] for x in instansi_list),
            "totalS1KuotaApi": sum(x["s1Kuota"] for x in instansi_list),
            "totalS1ItKuotaApi": sum(x["s1ItKuota"] for x in instansi_list),
            "totalSiKuotaApi": sum(x["siKuota"] for x in instansi_list),
            "totalJabarKuotaApi": sum(x["jabarKuota"] for x in instansi_list),
            "totalJabarItKuotaApi": sum(x["jabarItKuota"] for x in instansi_list),
            "totalJabarS1KuotaApi": sum(x["jabarS1Kuota"] for x in instansi_list),
            "totalJabarS1ItKuotaApi": sum(x["jabarS1ItKuota"] for x in instansi_list),
            "totalJabarSiKuotaApi": sum(x["jabarSiKuota"] for x in instansi_list),
            "totalRowsApi": len(rows),
        },
        "instansi": instansi_list,
    }


def main():
    rows = fetch_spf_data()
    print(f"Downloaded {len(rows)} rows.")
    summary = build_summary(rows)

    json_path = os.path.join(BASE_DIR, "data_formasi_live.json")
    js_path = os.path.join(BASE_DIR, "data_formasi_live.js")

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)

    with open(js_path, "w", encoding="utf-8") as f:
        f.write("// Auto-generated from https://api-rekrutmen.bkn.go.id/portal/api/spf/\n")
        f.write("window.LIVE_FORMASI_DATA = ")
        json.dump(summary, f, ensure_ascii=False)
        f.write(";\n")

    ns = summary["nationalStats"]
    print(f"Saved {json_path} and {js_path}")
    print(f"S1 IT Nas: {ns['totalS1ItKuotaApi']}, Jabar S1 IT: {ns['totalJabarS1ItKuotaApi']}")


if __name__ == "__main__":
    main()
