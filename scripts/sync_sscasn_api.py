import urllib.request
import ssl
import json
from datetime import datetime
from collections import defaultdict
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

# Baseline pelamar resmi dari rilis BKN (dapat diperbarui kapan saja)
OFFICIAL_BKN_APPLICANTS = {
    "Kementerian Hukum": 40101
}


def fetch_spf_data():
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE

    req = urllib.request.Request(
        API_URL,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Origin": "https://sscasn.bkn.go.id",
            "Referer": "https://sscasn.bkn.go.id/",
        },
    )
    print(f"Fetching {API_URL} ...")
    with urllib.request.urlopen(req, context=ctx, timeout=90) as resp:
        payload = json.loads(resp.read().decode("utf-8", errors="ignore"))
    if payload.get("error") is not False:
        raise RuntimeError(f"API error: {payload.get('message')}")
    return payload.get("data", [])


def build_summary(rows):
    inst_map = {}

    for row in rows:
        inst = row.get("instansi") or "Lainnya"
        kuota = int(row.get("jumlah") or 0)
        grp = (row.get("group_pendidikan") or "").upper()
        pend = (row.get("nama_pendidikan") or "").upper()
        jabatan = row.get("nama_jabatan") or "-"
        kode = row.get("jabatan_kode") or "-"
        jenis_formasi = row.get("jenis_formasi") or "UMUM"
        gmin = int(row.get("penghasilan_min") or 0)
        gmax = int(row.get("penghasilan_max") or 0)
        lokasi = row.get("lokasi_formasi") or "-"

        if inst not in inst_map:
            inst_map[inst] = {
                "instansi": inst,
                "totalKuota": 0,
                "totalRows": 0,
                "itKuota": 0,
                "itRows": 0,
                "smaKuota": 0,
                "gajiMinSum": 0,
                "gajiMaxSum": 0,
                "gajiCount": 0,
                "itGajiMaxSum": 0,
                "itGajiCount": 0,
                "avgJurusanPerRowSum": 0,
                "itJobsMap": {},
                "actualApplicants": OFFICIAL_BKN_APPLICANTS.get(inst, None),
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

        is_it = any(k in pend for k in IT_KEYWORDS)
        if is_it:
            s["itKuota"] += kuota
            s["itRows"] += 1
            if gmax > 0:
                s["itGajiMaxSum"] += gmax
                s["itGajiCount"] += 1

            job_key = f"{kode}||{jabatan}||{jenis_formasi}"
            if job_key not in s["itJobsMap"]:
                s["itJobsMap"][job_key] = {
                    "kode": kode,
                    "jabatan": jabatan,
                    "jenisFormasi": jenis_formasi,
                    "kuota": 0,
                    "lokasiCount": 0,
                    "gajiMin": gmin,
                    "gajiMax": gmax,
                    "pendidikanSample": (row.get("nama_pendidikan") or "")[:180],
                    "jurusanCount": jurusan_count,
                }
            j = s["itJobsMap"][job_key]
            j["kuota"] += kuota
            j["lokasiCount"] += 1
            if gmin > 0 and (j["gajiMin"] == 0 or gmin < j["gajiMin"]):
                j["gajiMin"] = gmin
            if gmax > j["gajiMax"]:
                j["gajiMax"] = gmax

    instansi_list = []
    for inst, s in inst_map.items():
        avg_gaji_min = round(s["gajiMinSum"] / s["gajiCount"]) if s["gajiCount"] else 0
        avg_gaji_max = round(s["gajiMaxSum"] / s["gajiCount"]) if s["gajiCount"] else 0
        avg_it_gaji_max = round(s["itGajiMaxSum"] / s["itGajiCount"]) if s["itGajiCount"] else avg_gaji_max
        avg_jurusan = round(s["avgJurusanPerRowSum"] / s["totalRows"], 1) if s["totalRows"] else 1.0

        it_jobs = sorted(s["itJobsMap"].values(), key=lambda x: x["kuota"], reverse=True)

        instansi_list.append({
            "instansi": inst,
            "totalKuota": s["totalKuota"],
            "totalRows": s["totalRows"],
            "itKuota": s["itKuota"],
            "itRows": s["itRows"],
            "smaKuota": s["smaKuota"],
            "avgGajiMin": avg_gaji_min,
            "avgGajiMax": avg_gaji_max,
            "avgItGajiMax": avg_it_gaji_max,
            "avgJurusanPerRow": avg_jurusan,
            "actualApplicants": s["actualApplicants"],
            "itJobs": it_jobs[:25],  # Top 25 IT positions per agency
        })

    instansi_list.sort(key=lambda x: x["totalKuota"], reverse=True)

    return {
        "lastSynced": datetime.now().strftime("%d %B %Y, %H:%M WIB"),
        "sourceApi": API_URL,
        "eventName": "Seleksi CASN Nasional 2026",
        "nationalStats": {
            "totalAccounts": 435000,
            "currentApplicants": 217300,
            "projectedFinalApplicants": 3000000,
            "totalInstansi": len(instansi_list),
            "totalKuotaApi": sum(x["totalKuota"] for x in instansi_list),
            "totalItKuotaApi": sum(x["itKuota"] for x in instansi_list),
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

    print(f"Saved {json_path} and {js_path}")
    print(f"Instansi: {summary['nationalStats']['totalInstansi']}, Total Kuota: {summary['nationalStats']['totalKuotaApi']}, IT Kuota: {summary['nationalStats']['totalItKuotaApi']}")


if __name__ == "__main__":
    main()
