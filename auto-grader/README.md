# Auto-Grader lab TKJ

Layanan ini hanya ditujukan untuk lab yang dimiliki/diotorisasi sekolah.
Endpoint menerima `target_ip` dan `rubric_id`; kredensial SSH tidak diterima di
body request. Gunakan akun service `labgrader` khusus, kunci SSH, dan known-host
file yang diverifikasi.

## Konfigurasi

Atur melalui secret manager pada server dan `.env` lokal untuk pengembangan:

- `GRADER_API_TOKEN`: token service-to-service acak; jangan diberikan kepada
  browser/siswa.
- `LAB_ALLOWED_CIDRS`: subnet privat khusus management lab, bukan seluruh LAN.
- `LAB_SSH_USERNAME`, `LAB_SSH_KEY_PATH`, `LAB_SSH_KEY_PASSPHRASE`,
  `LAB_SSH_KNOWN_HOSTS`: identitas SSH dan host key terverifikasi.
- `LAB_DEVICE_TYPE`: hanya `linux` didukung oleh rubrik scaffold ini.
- `LAB_CONNECT_TIMEOUT`, `LAB_READ_TIMEOUT`: batas waktu koneksi dan perintah.

API token dan kunci privat tidak boleh masuk source control, response HTTP,
atau log. Terapkan TLS antarservice, rate limit, autentikasi/otorisasi LMS,
audit berbasis correlation ID, secret rotation, egress firewall, serta allowlist
per sesi lab sebelum penggunaan produksi.

## Endpoint

`GET /healthz` hanya memberi status proses. Dokumentasi API dimatikan secara
default. Permintaan penilaian:

```http
POST /api/v1/grade
Authorization: Bearer <token-service-ke-service>
Content-Type: application/json

{
  "target_ip": "10.80.0.11",
  "rubric_id": "basic-routing-vlan"
}
```

Rubrik yang tersedia: `basic-routing-vlan`, `ospf-routing`, `nat`, dan
`firewall-hardening`. Perintah pemeriksaan ditetapkan di kode, dijalankan
baca-saja, dan tidak dapat diubah lewat request. Alamat harus berada di CIDR
privat allowlist; alamat publik, loopback, link-local, multicast, reserved, dan
target di luar allowlist ditolak.

Respons hanya berisi status dan diagnostik pembelajaran; konfigurasi lengkap
perangkat tidak dikembalikan atau disimpan. Evaluasi ini adalah contoh awal:
rubrik produksi perlu didefinisikan bersama pendidik, diikat ke `lab session`
yang sah, dan diberi batas skor/percobaan.

## Pengembangan dan tes

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m py_compile main.py graders/network_grader.py tests/test_network_grader.py
pytest -q
```

Tes unit memeriksa validasi target privat dan diagnostik rubric tanpa
menghubungkan perangkat jaringan. Tes API memastikan autentikasi wajib, target
publik/rubrik tak dikenal ditolak, dan kredensial dalam body tidak digunakan.
Tes tidak membuat koneksi SSH.

Pada PowerShell Windows:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
python -m py_compile main.py graders\network_grader.py tests\test_network_grader.py tests\test_api.py
pytest -q
```
