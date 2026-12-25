import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Users, FileClock, BookOpen, Search, Plus, Eye, Trash2, Pencil, Check, X, Calendar, MapPin, Award, Clock, Bell, TrendingUp, GraduationCap, Briefcase, ClipboardList, Home, FileText, LogIn, LogOut, Download, ChevronRight, Sparkles, LayoutDashboard, ArrowRight, ShieldCheck, BookOpenCheck } from 'lucide-react';

type Page = 'picker' | 'admin' | 'client';
type Mitra = { id:string; nama:string; bidang:string; kota:string; kuota:number; terisi:number; status:string; deskripsi:string; persisted?:boolean; recordId?:string };
type Pengajuan = { id:string; nama:string; kelas:string; mitra:string; tanggal:string; status:string; persisted?:boolean; recordId?:string };
type Jurnal = { id:string; tanggal:string; kegiatan:string; kendala:string; status:string; persisted?:boolean; recordId?:string; owner?:string };
type Absensi = { id:string; tanggal:string; checkin:string; checkout:string; status:string; persisted?:boolean; recordId?:string };
type NilaiIndustriRow = { nama:string; kelas:string; mitra:string; pembimbingIndustri:string; keterampilanTeknis:number; disiplinTanggungJawab:number; kerjasamaKomunikasi:number; kualitasHasil:number; k3SikapKerja:number; recordId?:string };
type NilaiSekolahRow = { nama:string; kelas:string; pembimbingSekolah:string; kehadiranJurnal:number; kelengkapanLaporan:number; sikapEtika:number; bimbinganPresentasi:number; recordId?:string };

const MITRA_STATIC: Mitra[] = [
  {id:'m1',nama:'PT Cahaya Teknologi',bidang:'Teknologi',kota:'Jakarta',kuota:12,terisi:8,status:'Aktif',deskripsi:'Pengembangan aplikasi web, jaringan komputer, dan dukungan IT untuk klien korporat.'},
  {id:'m2',nama:'Bengkel Jaya Motor',bidang:'Otomotif',kota:'Bandung',kuota:10,terisi:6,status:'Aktif',deskripsi:'Servis mesin, kelistrikan kendaraan, dan perawatan berkala sepeda motor & mobil.'},
  {id:'m3',nama:'Hotel Grand Nusantara',bidang:'Perhotelan',kota:'Surabaya',kuota:15,terisi:10,status:'Aktif',deskripsi:'Front office, housekeeping, dan pelayanan tamu di hotel bintang empat.'},
  {id:'m4',nama:'CV Sinar Bisnis',bidang:'Bisnis',kota:'Semarang',kuota:8,terisi:5,status:'Aktif',deskripsi:'Administrasi perkantoran, pemasaran digital, dan pengelolaan toko retail.'},
  {id:'m5',nama:'PT Data Nusantara',bidang:'Teknologi',kota:'Yogyakarta',kuota:10,terisi:7,status:'Aktif',deskripsi:'Pengolahan data, desain UI, dan pembuatan konten digital.'},
  {id:'m6',nama:'Auto Service Prima',bidang:'Otomotif',kota:'Medan',kuota:6,terisi:4,status:'Aktif',deskripsi:'Diagnostik mesin modern, spooring, dan perawatan kendaraan listrik.'},
];
const PENGAJUAN_STATIC: Pengajuan[] = [
  {id:'p1',nama:'Andi Ramadhan',kelas:'XII TJKT 1',mitra:'PT Cahaya Teknologi',tanggal:'2025-11-18',status:'Menunggu'},
  {id:'p2',nama:'Siti Nurhaliza',kelas:'XII TJKT 2',mitra:'PT Data Nusantara',tanggal:'2025-11-19',status:'Menunggu'},
  {id:'p3',nama:'Budi Santoso',kelas:'XII TKR 1',mitra:'Bengkel Jaya Motor',tanggal:'2025-11-12',status:'Disetujui'},
  {id:'p4',nama:'Dewi Lestari',kelas:'XII PH 1',mitra:'Hotel Grand Nusantara',tanggal:'2025-11-20',status:'Menunggu'},
  {id:'p5',nama:'Rizky Pratama',kelas:'XII BDP 1',mitra:'CV Sinar Bisnis',tanggal:'2025-11-10',status:'Ditolak'},
  {id:'p6',nama:'Putri Ayu',kelas:'XII TJKT 1',mitra:'PT Cahaya Teknologi',tanggal:'2025-11-11',status:'Disetujui'},
  {id:'p7',nama:'Fajar Nugroho',kelas:'XII TKR 2',mitra:'Auto Service Prima',tanggal:'2025-11-21',status:'Menunggu'},
];
const JURNAL_STATIC: Jurnal[] = [
  {id:'j1',tanggal:'2025-11-24',kegiatan:'Membantu instalasi jaringan LAN dan konfigurasi router di ruang server.',kendala:'Kabel UTP kategori 5e terbatas, menunggu pengiriman dari gudang.',status:'Terverifikasi',owner:'Andi Ramadhan'},
  {id:'j2',tanggal:'2025-11-21',kegiatan:'Membuat halaman profil perusahaan dengan HTML dan CSS bersama mentor industri.',kendala:'Masih bingung flexbox untuk layout responsif, dibimbing mentor.',status:'Terverifikasi',owner:'Andi Ramadhan'},
  {id:'j3',tanggal:'2025-11-20',kegiatan:'Observasi SOP front office dan latihan menyambut tamu hotel.',kendala:'Tidak ada kendala berarti.',status:'Menunggu Verifikasi',owner:'Dewi Lestari'},
  {id:'j4',tanggal:'2025-11-19',kegiatan:'Servis berkala 10.000 km: ganti oli, filter, dan cek rem.',kendala:'Kunci torsi sedang dipakai tim lain.',status:'Terverifikasi',owner:'Budi Santoso'},
];
const ABSENSI_STATIC: Absensi[] = [
  {id:'a1',tanggal:'2025-11-24',checkin:'07:28',checkout:'16:05',status:'Hadir'},
  {id:'a2',tanggal:'2025-11-21',checkin:'07:35',checkout:'16:02',status:'Hadir'},
  {id:'a3',tanggal:'2025-11-20',checkin:'07:30',checkout:'16:10',status:'Hadir'},
  {id:'a4',tanggal:'2025-11-19',checkin:'-',checkout:'-',status:'Izin'},
  {id:'a5',tanggal:'2025-11-18',checkin:'07:42',checkout:'15:58',status:'Hadir'},
];
// Penilaian Pembimbing Industri / DUDIKA — untuk Sertifikat. Nilai 0 = belum dinilai.
const NILAI_INDUSTRI_STATIC: NilaiIndustriRow[] = [
  {nama:'Andi Ramadhan',kelas:'XII TJKT 1',mitra:'PT Cahaya Teknologi',pembimbingIndustri:'Budi Santoso - PT Cahaya Teknologi',keterampilanTeknis:92,disiplinTanggungJawab:88,kerjasamaKomunikasi:90,kualitasHasil:91,k3SikapKerja:89},
  {nama:'Budi Santoso',kelas:'XII TKR 1',mitra:'Bengkel Jaya Motor',pembimbingIndustri:'Bapak Hendra Saputra - Bengkel Jaya Motor',keterampilanTeknis:85,disiplinTanggungJawab:88,kerjasamaKomunikasi:86,kualitasHasil:87,k3SikapKerja:84},
  {nama:'Dewi Lestari',kelas:'XII PH 1',mitra:'Hotel Grand Nusantara',pembimbingIndustri:'Ibu Maya Kusuma - Hotel Grand Nusantara',keterampilanTeknis:0,disiplinTanggungJawab:0,kerjasamaKomunikasi:0,kualitasHasil:0,k3SikapKerja:0},
  {nama:'Putri Ayu',kelas:'XII TJKT 1',mitra:'PT Cahaya Teknologi',pembimbingIndustri:'Budi Santoso - PT Cahaya Teknologi',keterampilanTeknis:93,disiplinTanggungJawab:90,kerjasamaKomunikasi:92,kualitasHasil:94,k3SikapKerja:91},
];
// Penilaian Pembimbing Sekolah — untuk Raport. Nilai 0 = belum dinilai.
const NILAI_SEKOLAH_STATIC: NilaiSekolahRow[] = [
  {nama:'Andi Ramadhan',kelas:'XII TJKT 1',pembimbingSekolah:'Ibu Sari Dewi, S.Pd',kehadiranJurnal:90,kelengkapanLaporan:88,sikapEtika:92,bimbinganPresentasi:89},
  {nama:'Budi Santoso',kelas:'XII TKR 1',pembimbingSekolah:'Bapak Agus Prasetyo, S.T',kehadiranJurnal:0,kelengkapanLaporan:0,sikapEtika:0,bimbinganPresentasi:0},
  {nama:'Dewi Lestari',kelas:'XII PH 1',pembimbingSekolah:'Ibu Sari Melati, S.Pd',kehadiranJurnal:92,kelengkapanLaporan:90,sikapEtika:94,bimbinganPresentasi:91},
  {nama:'Putri Ayu',kelas:'XII TJKT 1',pembimbingSekolah:'Ibu Ratna Wijaya, S.Pd',kehadiranJurnal:91,kelengkapanLaporan:93,sikapEtika:90,bimbinganPresentasi:92},
];
const MONITORING = [
  {nama:'Andi Ramadhan',mitra:'PT Cahaya Teknologi',progress:68,pembSekolah:'Ibu Ratna Wijaya, S.Pd',pembIndustri:'Budi Santoso - PT Cahaya Teknologi',jurnal:14},
  {nama:'Budi Santoso',mitra:'Bengkel Jaya Motor',progress:74,pembSekolah:'Bapak Agus Prasetyo, S.T',pembIndustri:'Bapak Hendra Saputra - Bengkel Jaya Motor',jurnal:16},
  {nama:'Dewi Lestari',mitra:'Hotel Grand Nusantara',progress:59,pembSekolah:'Ibu Sari Melati, S.Pd',pembIndustri:'Ibu Maya Kusuma - Hotel Grand Nusantara',jurnal:11},
  {nama:'Putri Ayu',mitra:'PT Cahaya Teknologi',progress:81,pembSekolah:'Ibu Ratna Wijaya, S.Pd',pembIndustri:'Budi Santoso - PT Cahaya Teknologi',jurnal:18},
];
const BIDANG = ['Semua','Teknologi','Otomotif','Perhotelan','Bisnis'];
const fmtTanggal = (s:string)=>{ try{return new Date(s+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}catch{return s} };
const rataRata = (nums:number[])=> Math.round(nums.reduce((a,b)=>a+b,0)/Math.max(1,nums.length));
const predikat = (n:number)=> n>=85 ? 'A' : n>=70 ? 'B' : 'C';
const sudahDinilaiIndustri = (r:NilaiIndustriRow)=> [r.keterampilanTeknis,r.disiplinTanggungJawab,r.kerjasamaKomunikasi,r.kualitasHasil,r.k3SikapKerja].every(v=>v>0);
const sudahDinilaiSekolah = (r:NilaiSekolahRow)=> [r.kehadiranJurnal,r.kelengkapanLaporan,r.sikapEtika,r.bimbinganPresentasi].every(v=>v>0);
const nilaiAkhirIndustri = (r:NilaiIndustriRow)=> rataRata([r.keterampilanTeknis,r.disiplinTanggungJawab,r.kerjasamaKomunikasi,r.kualitasHasil,r.k3SikapKerja]);
const nilaiAkhirSekolah = (r:NilaiSekolahRow)=> rataRata([r.kehadiranJurnal,r.kelengkapanLaporan,r.sikapEtika,r.bimbinganPresentasi]);

async function callApi(action:string, args:any){
  const res = await fetch("actions", {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({action, args})});
  const json = await res.json().catch(()=>({}));
  if(!res.ok || json.error) throw new Error(json.error || `Gagal memuat data (${res.status})`);
  return json.data;
}
function newKey(){ return `pkl-${Date.now()}-${Math.random().toString(36).slice(2,8)}`; }

export default function App(){
  const [page,setPage]=useState<Page>('picker');
  const [adminTab,setAdminTab]=useState('Dashboard');
  const [clientTab,setClientTab]=useState('Beranda');
  const [records,setRecords]=useState<any[]>([]);
  const [loadError,setLoadError]=useState<string|null>(null);
  const [notice,setNotice]=useState<{text:string;type:'ok'|'err'}|null>(null);
  const [busy,setBusy]=useState(false);

  const [mitraFilter,setMitraFilter]=useState('Semua');
  const [pengajuanFilter,setPengajuanFilter]=useState('Semua');
  const [clientBidang,setClientBidang]=useState('Semua');
  const [mitraSearch,setMitraSearch]=useState('');
  const [deletedMitra,setDeletedMitra]=useState<Set<string>>(new Set());
  const [mitraEdits,setMitraEdits]=useState<Record<string,Partial<Mitra>>>({});
  const [deletedPengajuan,setDeletedPengajuan]=useState<Set<string>>(new Set());
  const [pengajuanStatus,setPengajuanStatus]=useState<Record<string,string>>({});
  const [showMitraForm,setShowMitraForm]=useState(false);
  const [editingMitra,setEditingMitra]=useState<Mitra|null>(null);
  const [mitraForm,setMitraForm]=useState({nama:'',bidang:'Teknologi',kota:'',kuota:'',deskripsi:''});
  const [selectedMonitoring,setSelectedMonitoring]=useState<string|null>(null);
  const [industriEdits,setIndustriEdits]=useState<Record<string,Partial<NilaiIndustriRow>>>({});
  const [sekolahEdits,setSekolahEdits]=useState<Record<string,Partial<NilaiSekolahRow>>>({});
  const [penilaianSaved,setPenilaianSaved]=useState<{industri?:string; sekolah?:string}>({});

  const [jurnalForm,setJurnalForm]=useState({tanggal:new Date().toISOString().slice(0,10),kegiatan:'',kendala:'',foto:''});
  const [showSertifikat,setShowSertifikat]=useState(false);
  const [showRaport,setShowRaport]=useState(false);
  const [checkinToday,setCheckinToday]=useState<string|null>(null);
  const [checkoutToday,setCheckoutToday]=useState<string|null>(null);

  async function reloadRecords(){
    try{
      const data = await callApi("records.list", {collection:'pkl'});
      setRecords(data.records || []);
      setLoadError(null);
    }catch(e:any){ setLoadError(e.message); }
  }
  useEffect(()=>{ reloadRecords(); },[]);

  const persistedMitra:Mitra[] = useMemo(()=> records.filter((r:any)=>r.value?.kind==='mitra').map((r:any)=>({id:r.id,nama:r.value.nama,bidang:r.value.bidang,kota:r.value.kota,kuota:Number(r.value.kuota),terisi:Number(r.value.terisi||0),status:r.value.status||'Aktif',deskripsi:r.value.deskripsi||'',persisted:true,recordId:r.id})),[records]);
  const persistedPengajuan:Pengajuan[] = useMemo(()=> records.filter((r:any)=>r.value?.kind==='pengajuan').map((r:any)=>({id:r.id,nama:r.value.nama,kelas:r.value.kelas,mitra:r.value.mitra,tanggal:r.value.tanggal,status:r.value.status,persisted:true,recordId:r.id})),[records]);
  const persistedJurnal:Jurnal[] = useMemo(()=> records.filter((r:any)=>r.value?.kind==='jurnal').map((r:any)=>({id:r.id,tanggal:r.value.tanggal,kegiatan:r.value.kegiatan,kendala:r.value.kendala,status:r.value.status||'Menunggu Verifikasi',owner:r.value.owner||'Andi Ramadhan',persisted:true,recordId:r.id})),[records]);
  const persistedAbsensi:Absensi[] = useMemo(()=> records.filter((r:any)=>r.value?.kind==='absensi').map((r:any)=>({id:r.id,tanggal:r.value.tanggal,checkin:r.value.checkin,checkout:r.value.checkout,status:r.value.status,persisted:true,recordId:r.id})),[records]);
  const persistedIndustri: NilaiIndustriRow[] = useMemo(()=> records.filter((r:any)=>r.value?.kind==='nilai-industri').map((r:any)=>({nama:r.value.nama,kelas:r.value.kelas,mitra:r.value.mitra,pembimbingIndustri:r.value.pembimbingIndustri,keterampilanTeknis:Number(r.value.keterampilanTeknis||0),disiplinTanggungJawab:Number(r.value.disiplinTanggungJawab||0),kerjasamaKomunikasi:Number(r.value.kerjasamaKomunikasi||0),kualitasHasil:Number(r.value.kualitasHasil||0),k3SikapKerja:Number(r.value.k3SikapKerja||0),recordId:r.id})),[records]);
  const persistedSekolah: NilaiSekolahRow[] = useMemo(()=> records.filter((r:any)=>r.value?.kind==='nilai-sekolah').map((r:any)=>({nama:r.value.nama,kelas:r.value.kelas,pembimbingSekolah:r.value.pembimbingSekolah,kehadiranJurnal:Number(r.value.kehadiranJurnal||0),kelengkapanLaporan:Number(r.value.kelengkapanLaporan||0),sikapEtika:Number(r.value.sikapEtika||0),bimbinganPresentasi:Number(r.value.bimbinganPresentasi||0),recordId:r.id})),[records]);

  const mitraList = useMemo(()=>{
    const base = MITRA_STATIC.filter(m=>!deletedMitra.has(m.id)).map(m=>({...m, ...(mitraEdits[m.id]||{})}));
    return [...base, ...persistedMitra];
  },[deletedMitra,mitraEdits,persistedMitra]);
  const pengajuanList = useMemo(()=>{
    const base = PENGAJUAN_STATIC.filter(p=>!deletedPengajuan.has(p.id)).map(p=>({...p, status: pengajuanStatus[p.id]||p.status}));
    return [...persistedPengajuan, ...base];
  },[deletedPengajuan,pengajuanStatus,persistedPengajuan]);
  const jurnalList = useMemo(()=> [...persistedJurnal, ...JURNAL_STATIC].sort((a,b)=> b.tanggal.localeCompare(a.tanggal)),[persistedJurnal]);
  const absensiList = useMemo(()=> [...persistedAbsensi, ...ABSENSI_STATIC].sort((a,b)=> b.tanggal.localeCompare(a.tanggal)).slice(0,8),[persistedAbsensi]);

  const industriList: NilaiIndustriRow[] = useMemo(()=> NILAI_INDUSTRI_STATIC.map(base=>{
    const saved = persistedIndustri.find(r=>r.nama===base.nama);
    return {...base, ...(saved||{}), ...(industriEdits[base.nama]||{}), recordId: saved?.recordId || base.recordId};
  }),[persistedIndustri, industriEdits]);
  const sekolahList: NilaiSekolahRow[] = useMemo(()=> NILAI_SEKOLAH_STATIC.map(base=>{
    const saved = persistedSekolah.find(r=>r.nama===base.nama);
    return {...base, ...(saved||{}), ...(sekolahEdits[base.nama]||{}), recordId: saved?.recordId || base.recordId};
  }),[persistedSekolah, sekolahEdits]);

  const menunggu = pengajuanList.filter(p=>p.status==='Menunggu').length;
  const mitraAktif = mitraList.filter(m=>m.status==='Aktif').length;
  const jurnalHariIni = 86 + persistedJurnal.filter(j=>j.tanggal===new Date().toISOString().slice(0,10)).length;
  const sudahIndustriCount = industriList.filter(sudahDinilaiIndustri).length;
  const sudahSekolahCount = sekolahList.filter(sudahDinilaiSekolah).length;

  function showNotice(text:string,type:'ok'|'err'='ok'){ setNotice({text,type}); setTimeout(()=>setNotice(null),4200); }
  function goToPicker(){ setPage('picker'); setAdminTab('Dashboard'); setClientTab('Beranda'); setShowMitraForm(false); setShowSertifikat(false); setShowRaport(false); window.scrollTo(0,0); }
  function goToAdmin(){ setPage('admin'); setAdminTab('Dashboard'); window.scrollTo(0,0); }
  function goToClient(){ setPage('client'); setClientTab('Beranda'); window.scrollTo(0,0); }

  async function createRow(row:any){
    const data = await callApi("records.create", {collection:'pkl', value:row, idempotency_key:newKey()});
    return data;
  }

  // Mitra
  function openAddMitra(){ setEditingMitra(null); setMitraForm({nama:'',bidang:'Teknologi',kota:'',kuota:'',deskripsi:''}); setShowMitraForm(true); }
  function openEditMitra(m:Mitra){ setEditingMitra(m); setMitraForm({nama:m.nama,bidang:m.bidang,kota:m.kota,kuota:String(m.kuota),deskripsi:m.deskripsi}); setShowMitraForm(true); }
  async function saveMitra(){
    if(!mitraForm.nama.trim()||!mitraForm.kota.trim()||!mitraForm.kuota){ showNotice('Lengkapi nama, kota, dan kuota mitra.','err'); return; }
    setBusy(true);
    try{
      if(editingMitra){
        if(editingMitra.persisted){
          await callApi("records.replace", {collection:'pkl', id:editingMitra.recordId, value:{kind:'mitra',nama:mitraForm.nama,bidang:mitraForm.bidang,kota:mitraForm.kota,kuota:Number(mitraForm.kuota),terisi:editingMitra.terisi,status:editingMitra.status,deskripsi:mitraForm.deskripsi}});
        } else {
          setMitraEdits(prev=>({...prev,[editingMitra.id]:{nama:mitraForm.nama,bidang:mitraForm.bidang,kota:mitraForm.kota,kuota:Number(mitraForm.kuota),deskripsi:mitraForm.deskripsi}}));
        }
        showNotice('Mitra berhasil diperbarui.');
      } else {
        await createRow({kind:'mitra',nama:mitraForm.nama,bidang:mitraForm.bidang,kota:mitraForm.kota,kuota:Number(mitraForm.kuota),terisi:0,status:'Aktif',deskripsi:mitraForm.deskripsi});
        showNotice('Mitra baru berhasil ditambahkan dan tersimpan.');
      }
      await reloadRecords(); setShowMitraForm(false);
    }catch(e:any){ showNotice(e.message,'err'); }
    setBusy(false);
  }
  async function deleteMitra(m:Mitra){
    setBusy(true);
    try{
      if(m.persisted){ await callApi("records.delete", {collection:'pkl', id:m.recordId}); }
      else setDeletedMitra(prev=>new Set(prev).add(m.id));
      await reloadRecords(); showNotice(`Mitra ${m.nama} dihapus.`);
    }catch(e:any){ showNotice(e.message,'err'); }
    setBusy(false);
  }

  // Pengajuan
  async function updatePengajuanStatus(p:Pengajuan, status:string){
    setBusy(true);
    try{
      if(p.persisted){ await callApi("records.replace", {collection:'pkl', id:p.recordId, value:{kind:'pengajuan',nama:p.nama,kelas:p.kelas,mitra:p.mitra,tanggal:p.tanggal,status}}); }
      else setPengajuanStatus(prev=>({...prev,[p.id]:status}));
      await reloadRecords(); showNotice(`Pengajuan ${p.nama} diubah menjadi ${status}.`);
    }catch(e:any){ showNotice(e.message,'err'); }
    setBusy(false);
  }
  async function batalkanPengajuan(p:Pengajuan){
    setBusy(true);
    try{
      if(p.persisted){ await callApi("records.delete", {collection:'pkl', id:p.recordId}); }
      else setDeletedPengajuan(prev=>new Set(prev).add(p.id));
      await reloadRecords(); showNotice('Pengajuan dibatalkan.');
    }catch(e:any){ showNotice(e.message,'err'); }
    setBusy(false);
  }
  async function ajukanMitra(m:Mitra){
    setBusy(true);
    try{
      await createRow({kind:'pengajuan',nama:'Andi Ramadhan',kelas:'XII TJKT 1',mitra:m.nama,tanggal:new Date().toISOString().slice(0,10),status:'Menunggu'});
      await reloadRecords(); showNotice(`Pengajuan ke ${m.nama} berhasil dikirim. Cek di Pengajuan Saya.`); setClientTab('Pengajuan Saya');
    }catch(e:any){ showNotice('Pengajuan belum tersimpan: '+e.message,'err'); }
    setBusy(false);
  }

  // Jurnal
  async function saveJurnal(){
    if(!jurnalForm.kegiatan.trim()){ showNotice('Isi kegiatan harian terlebih dahulu.','err'); return; }
    setBusy(true);
    try{
      await createRow({kind:'jurnal',tanggal:jurnalForm.tanggal,kegiatan:jurnalForm.kegiatan,kendala:jurnalForm.kendala||'Tidak ada kendala berarti.',status:'Menunggu Verifikasi',owner:'Andi Ramadhan',fotoLabel:jurnalForm.foto||''});
      await reloadRecords(); setJurnalForm({tanggal:new Date().toISOString().slice(0,10),kegiatan:'',kendala:'',foto:''}); showNotice('Jurnal harian berhasil disimpan.');
    }catch(e:any){ showNotice('Jurnal belum tersimpan: '+e.message,'err'); }
    setBusy(false);
  }

  // Absensi
  async function doCheckin(){
    const now = new Date(); const jam = now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}); const tgl = now.toISOString().slice(0,10);
    setBusy(true);
    try{
      await createRow({kind:'absensi',tanggal:tgl,checkin:jam,checkout:'-',status:'Hadir'});
      await reloadRecords(); setCheckinToday(jam); showNotice(`Check-in berhasil pukul ${jam}. Semangat PKL hari ini!`);
    }catch(e:any){ showNotice('Check-in belum tersimpan: '+e.message,'err'); }
    setBusy(false);
  }
  async function doCheckout(){
    const now = new Date(); const jam = now.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
    setBusy(true);
    try{
      await createRow({kind:'absensi',tanggal:now.toISOString().slice(0,10),checkin:checkinToday||'07:30',checkout:jam,status:'Hadir'});
      await reloadRecords(); setCheckoutToday(jam); showNotice(`Check-out berhasil pukul ${jam}.`);
    }catch(e:any){ showNotice('Check-out belum tersimpan: '+e.message,'err'); }
    setBusy(false);
  }

  // Penilaian — dua penilai terpisah, masing-masing disimpan per baris.
  async function saveIndustriRow(row:NilaiIndustriRow){
    setBusy(true);
    try{
      const val = {kind:'nilai-industri',nama:row.nama,kelas:row.kelas,mitra:row.mitra,pembimbingIndustri:row.pembimbingIndustri,keterampilanTeknis:row.keterampilanTeknis,disiplinTanggungJawab:row.disiplinTanggungJawab,kerjasamaKomunikasi:row.kerjasamaKomunikasi,kualitasHasil:row.kualitasHasil,k3SikapKerja:row.k3SikapKerja};
      if(row.recordId) await callApi("records.replace", {collection:'pkl', id:row.recordId, value:val});
      else await callApi("records.create", {collection:'pkl', value:val, idempotency_key:newKey()});
      await reloadRecords();
      setIndustriEdits(prev=>{ const next={...prev}; delete next[row.nama]; return next; });
      setPenilaianSaved(prev=>({...prev, industri:`Nilai Sertifikat ${row.nama} berhasil disimpan.`}));
      showNotice(`Nilai Sertifikat ${row.nama} berhasil disimpan.`);
    }catch(e:any){ showNotice('Nilai Sertifikat belum tersimpan: '+e.message,'err'); }
    setBusy(false);
  }
  async function saveSekolahRow(row:NilaiSekolahRow){
    setBusy(true);
    try{
      const val = {kind:'nilai-sekolah',nama:row.nama,kelas:row.kelas,pembimbingSekolah:row.pembimbingSekolah,kehadiranJurnal:row.kehadiranJurnal,kelengkapanLaporan:row.kelengkapanLaporan,sikapEtika:row.sikapEtika,bimbinganPresentasi:row.bimbinganPresentasi};
      if(row.recordId) await callApi("records.replace", {collection:'pkl', id:row.recordId, value:val});
      else await callApi("records.create", {collection:'pkl', value:val, idempotency_key:newKey()});
      await reloadRecords();
      setSekolahEdits(prev=>{ const next={...prev}; delete next[row.nama]; return next; });
      setPenilaianSaved(prev=>({...prev, sekolah:`Nilai Raport ${row.nama} berhasil disimpan.`}));
      showNotice(`Nilai Raport ${row.nama} berhasil disimpan.`);
    }catch(e:any){ showNotice('Nilai Raport belum tersimpan: '+e.message,'err'); }
    setBusy(false);
  }

  const filteredMitra = mitraList.filter(m=> (mitraFilter==='Semua'||m.bidang===mitraFilter) && m.nama.toLowerCase().includes(mitraSearch.toLowerCase()));
  const filteredPengajuan = pengajuanList.filter(p=> pengajuanFilter==='Semua'||p.status===pengajuanFilter);
  const clientMitra = mitraList.filter(m=> clientBidang==='Semua'||m.bidang===clientBidang);
  const pengajuanSaya = pengajuanList.filter(p=>p.nama==='Andi Ramadhan');
  const myJurnal = jurnalList.filter(j=>j.owner==='Andi Ramadhan');
  const andiIndustri = industriList.find(r=>r.nama==='Andi Ramadhan') || NILAI_INDUSTRI_STATIC[0];
  const andiSekolah = sekolahList.find(r=>r.nama==='Andi Ramadhan') || NILAI_SEKOLAH_STATIC[0];
  const andiNilaiSertifikat = nilaiAkhirIndustri(andiIndustri);
  const andiNilaiRaport = nilaiAkhirSekolah(andiSekolah);

  const stats = [
    {label:'Total Siswa PKL',value:'128',icon:<Users size={20}/>,sub:'12 kelas • 6 jurusan'},
    {label:'Mitra DU/DI Aktif',value:String(mitraAktif),icon:<Building2 size={20}/>,sub:'dari '+mitraList.length+' mitra terdaftar'},
    {label:'Pengajuan Menunggu',value:String(menunggu),icon:<FileClock size={20}/>,sub:'perlu ditindaklanjuti'},
    {label:'Jurnal Masuk Hari Ini',value:String(jurnalHariIni),icon:<BookOpen size={20}/>,sub:'terverifikasi & menunggu'},
  ];
  const kehadiran = [{h:'Senin',v:96},{h:'Selasa',v:92},{h:'Rabu',v:88},{h:'Kamis',v:94},{h:'Jumat',v:82}];
  const adminMenu = [
    {label:'Dashboard',icon:<LayoutDashboard size={18}/>},
    {label:'Mitra DU/DI',icon:<Building2 size={18}/>},
    {label:'Pengajuan',icon:<FileClock size={18}/>},
    {label:'Monitoring',icon:<TrendingUp size={18}/>},
    {label:'Penilaian Sertifikat & Raport',icon:<Award size={18}/>},
  ];
  const clientMenu = [
    {label:'Beranda',icon:<Home size={18}/>},
    {label:'Cari Mitra',icon:<Search size={18}/>},
    {label:'Pengajuan Saya',icon:<FileText size={18}/>},
    {label:'Jurnal Harian',icon:<BookOpen size={18}/>},
    {label:'Absensi',icon:<Clock size={18}/>},
    {label:'Nilai Sertifikat & Raport',icon:<Award size={18}/>},
  ];
  const alur = [
    {no:'1',judul:'Siswa Ajukan',isi:'Siswa memilih mitra dan mengirim pengajuan PKL.'},
    {no:'2',judul:'Admin Verifikasi',isi:'Admin PKL menyetujui atau menolak pengajuan.'},
    {no:'3',judul:'Siswa Jurnal & Absensi',isi:'Siswa mengisi jurnal harian dan check-in setiap hari.'},
    {no:'4',judul:'Admin Nilai Sertifikat & Raport',isi:'Pembimbing Industri / DUDIKA menilai untuk Sertifikat, Pembimbing Sekolah menilai untuk Raport.'},
  ];
  const industriKriteria: {key:keyof Pick<NilaiIndustriRow,'keterampilanTeknis'|'disiplinTanggungJawab'|'kerjasamaKomunikasi'|'kualitasHasil'|'k3SikapKerja'>; label:string}[] = [
    {key:'keterampilanTeknis',label:'Keterampilan Teknis'},
    {key:'disiplinTanggungJawab',label:'Disiplin & Tanggung Jawab'},
    {key:'kerjasamaKomunikasi',label:'Kerjasama & Komunikasi'},
    {key:'kualitasHasil',label:'Kualitas Hasil Kerja'},
    {key:'k3SikapKerja',label:'K3 & Sikap Kerja'},
  ];
  const sekolahKriteria: {key:keyof Pick<NilaiSekolahRow,'kehadiranJurnal'|'kelengkapanLaporan'|'sikapEtika'|'bimbinganPresentasi'>; label:string}[] = [
    {key:'kehadiranJurnal',label:'Kehadiran & Jurnal'},
    {key:'kelengkapanLaporan',label:'Kelengkapan Laporan PKL'},
    {key:'sikapEtika',label:'Sikap & Etika'},
    {key:'bimbinganPresentasi',label:'Bimbingan & Presentasi'},
  ];

  return (
    <div data-safe-area-inset-root style={{boxSizing:'border-box',paddingTop:'var(--safe-area-inset-top)',minHeight:'100vh',background: page==='client' ? '#EFF6FF' : 'var(--bg)'}} className="overflow-x-clip">

      {/* ============ HALAMAN PEMILIH PERAN ============ */}
      {page==='picker' && (
        <>
          <header className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-2">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center font-extrabold text-lg text-white" style={{background:'var(--orange)'}}>SI</div>
              <div className="min-w-0"><div className="font-extrabold text-[16px] sm:text-[18px] leading-tight">SI-PKL SMK</div><div className="text-[12px] text-[var(--muted)]">SMK Negeri 1 Nusantara • Tahun Ajaran 2025/2026</div></div>
            </div>
          </header>
          <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
            <div className="text-center max-w-[720px] mx-auto pt-4 sm:pt-8">
              <h1 className="text-[26px] sm:text-[38px] font-extrabold tracking-tight leading-tight m-0">SI-PKL SMK - Sistem Praktik Kerja Lapangan</h1>
              <p className="text-[14px] sm:text-[15px] text-[var(--muted)] leading-relaxed m-0 mt-3">Pilih peran untuk masuk. Setiap peran membuka halaman tersendiri dengan menu dan tugasnya masing-masing.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-4 sm:gap-5 mt-7 sm:mt-9">
              <button onClick={goToAdmin} className="card text-left p-5 sm:p-7 cursor-pointer hover:shadow-lg transition-shadow" style={{borderTop:'5px solid var(--navy)'}}>
                <div className="flex items-start justify-between gap-3"><div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0" style={{background:'var(--navy-soft)'}}><ShieldCheck size={30} color="var(--navy)"/></div><span className="badge badge-blue">ADMIN</span></div>
                <h2 className="text-[21px] sm:text-[24px] font-extrabold m-0 mt-4">Admin PKL</h2>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed m-0 mt-2">Kelola mitra DU/DI, verifikasi pengajuan, monitoring, dan penilaian sertifikat &amp; raport.</p>
                <span className="btn btn-navy w-full mt-5 py-3">Masuk sebagai Admin PKL <ArrowRight size={16}/></span>
                <span className="block text-xs text-[var(--muted)] mt-3">Dashboard • Mitra DU/DI • Pengajuan • Monitoring • Penilaian Sertifikat &amp; Raport</span>
              </button>

              <button onClick={goToClient} className="card text-left p-5 sm:p-7 cursor-pointer hover:shadow-lg transition-shadow" style={{borderTop:'5px solid #0284C7'}}>
                <div className="flex items-start justify-between gap-3"><div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0" style={{background:'#E0F2FE'}}><GraduationCap size={30} color="#0284C7"/></div><span className="badge" style={{background:'#E0F2FE',color:'#0369A1'}}>SISWA</span></div>
                <h2 className="text-[21px] sm:text-[24px] font-extrabold m-0 mt-4">Portal Siswa (Client)</h2>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed m-0 mt-2">Cari tempat PKL, ajukan PKL, isi jurnal harian, absensi, dan lihat nilai sertifikat &amp; raport.</p>
                <span className="btn btn-sky w-full mt-5 py-3">Masuk sebagai Siswa <ArrowRight size={16}/></span>
                <span className="block text-xs text-[var(--muted)] mt-3">Beranda • Cari Mitra • Pengajuan Saya • Jurnal • Absensi • Nilai Sertifikat &amp; Raport</span>
              </button>
            </div>

            <section className="card p-4 sm:p-6 mt-5 sm:mt-6">
              <h2 className="text-[16px] sm:text-[18px] font-extrabold m-0">Alur PKL</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
                {alur.map((a,i)=>(
                  <div key={a.no} className="relative p-4 rounded-2xl bg-[#F8FAFC] border border-[var(--line)]">
                    <div className="flex items-center gap-2"><span className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-white text-[13px] shrink-0" style={{background: i<2 ? 'var(--navy)' : '#0284C7'}}>{a.no}</span><span className="font-extrabold text-[14px] leading-tight">{a.judul}</span></div>
                    <p className="text-[13px] text-[var(--muted)] leading-relaxed m-0 mt-2">{a.isi}</p>
                    {i<3 && <ChevronRight size={16} className="hidden lg:block absolute -right-2 top-1/2 -translate-y-1/2 text-slate-300"/>}
                  </div>
                ))}
              </div>
              <p className="text-[12px] text-[var(--muted)] m-0 mt-4 text-center">Siswa Ajukan <span aria-hidden="true">→</span> Admin Verifikasi <span aria-hidden="true">→</span> Siswa Jurnal &amp; Absensi <span aria-hidden="true">→</span> Admin Nilai Sertifikat &amp; Raport</p>
            </section>
            {loadError && <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[13px] text-amber-900">Data tersimpan belum bisa dimuat: {loadError}. Data contoh tetap bisa dilihat.</div>}
            {notice && <div className={`mt-4 p-3 rounded-xl border text-[13px] font-semibold ${notice.type==='ok'?'bg-green-50 border-green-200 text-green-900':'bg-red-50 border-red-200 text-red-900'}`} role="status">{notice.text}</div>}
          </main>
        </>
      )}

      {/* ============ HALAMAN ADMIN PKL ============ */}
      {page==='admin' && (
        <>
          <header data-safe-area-sticky-top style={{top:'var(--safe-area-inset-top)',background:'var(--navy)',color:'#fff'}} className="sticky z-30">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center font-extrabold" style={{background:'var(--orange)'}}>SI</div>
                <div className="min-w-0"><div className="font-extrabold text-[16px] sm:text-[18px] leading-tight">SI-PKL <span className="text-white/50 font-semibold">|</span> Admin PKL</div><div className="text-[11px] sm:text-xs text-white/70">SMK Negeri 1 Nusantara • Tahun Ajaran 2025/2026</div></div>
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="hidden sm:flex items-center gap-2 min-w-0"><span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center font-extrabold text-xs shrink-0">A</span><div className="leading-tight min-w-0"><div className="text-[13px] font-bold truncate">Admin PKL - SMK</div><div className="text-[11px] text-white/70">Pengelola PKL</div></div></div>
                <span className="sm:hidden text-[12px] font-bold">Admin PKL - SMK</span>
                <button onClick={goToPicker} className="btn btn-sm !bg-white/10 !text-white !border-white/20"><LogOut size={14}/> Keluar / Ganti Peran</button>
              </div>
            </div>
          </header>

          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 sm:py-5 grid lg:grid-cols-[240px_1fr] gap-4 items-start">
            <aside className="lg:sticky lg:top-[76px]">
              <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0 lg:bg-white lg:border lg:border-[var(--line)] lg:rounded-2xl lg:p-2" aria-label="Menu Admin PKL">
                {adminMenu.map(m=>(
                  <button key={m.label} onClick={()=>{setAdminTab(m.label); window.scrollTo(0,0);}} className={`admin-nav ${adminTab===m.label?'active':''}`}>{m.icon}<span>{m.label}</span>{m.label==='Pengajuan' && menunggu>0 && <span className="ml-auto admin-count">{menunggu}</span>}</button>
                ))}
              </nav>
              <div className="hidden lg:block card p-4 mt-4"><div className="font-bold text-[13px] flex items-center gap-2"><Sparkles size={15} color="var(--orange)"/> Jadwal Bimbingan</div><p className="text-xs text-[var(--muted)] m-0 mt-1.5 leading-relaxed">Rabu, 26 Nov • 13.00 — Bimbingan kelompok TJKT di Lab 2.</p></div>
            </aside>

            <main className="min-w-0">
              {loadError && <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[13px] text-amber-900">Data tersimpan belum bisa dimuat: {loadError}. Data contoh tetap bisa dilihat.</div>}
              {notice && <div className={`mb-4 p-3 rounded-xl border text-[13px] font-semibold ${notice.type==='ok'?'bg-green-50 border-green-200 text-green-900':'bg-red-50 border-red-200 text-red-900'}`} role="status">{notice.text}</div>}

              <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
                <div><h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-tight m-0">{adminTab==='Dashboard'?'Dasbor Admin PKL':adminTab==='Mitra DU/DI'?'Mitra DU/DI':adminTab==='Pengajuan'?'Pengajuan PKL':adminTab==='Monitoring'?'Monitoring Siswa':'Penilaian Sertifikat & Raport'}</h1><p className="text-[13px] text-[var(--muted)] m-0 mt-1">{adminTab==='Dashboard'?'Ringkasan PKL hari ini untuk Admin PKL & pembimbing sekolah.':adminTab==='Mitra DU/DI'?'Dunia Usaha / Dunia Industri mitra sekolah.':adminTab==='Pengajuan'?'Setujui atau tolak pengajuan siswa. Statistik ikut berubah.':adminTab==='Monitoring'?'Pantau progres dan jurnal tiap siswa di mitra. Setiap siswa memiliki dua pembimbing: Pemb. Industri dan Pemb. Sekolah.':'Dua penilai terpisah: Pembimbing Industri / DUDIKA menilai untuk Sertifikat, Pembimbing Sekolah menilai untuk Raport. Ubah angka 0–100, lalu simpan per baris.'}</p></div>
                {adminTab==='Dashboard' && <button onClick={openAddMitra} className="btn btn-orange"><Plus size={16}/> Tambah Mitra</button>}
              </div>

              {adminTab==='Dashboard' && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    {stats.map(s=>(
                      <div key={s.label} className="card p-4"><div className="flex justify-between items-start"><div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:'var(--navy-soft)',color:'var(--navy)'}}>{s.icon}</div><span className="text-[11px] font-bold text-[var(--muted)]">LIVE</span></div><div className="font-extrabold leading-none mt-3" style={{fontSize:'clamp(26px,5vw,34px)'}}>{s.value}</div><div className="font-bold text-[13px] mt-1">{s.label}</div><div className="text-xs text-[var(--muted)]">{s.sub}</div></div>
                    ))}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 mt-4">
                    <div className="card p-4 flex items-center gap-3"><div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{background:'var(--orange-soft)'}}><Award size={20} color="var(--orange)"/></div><div><div className="font-extrabold text-[15px]">Sudah Dinilai Industri (Sertifikat): {sudahIndustriCount}</div><div className="text-xs text-[var(--muted)]">dari {industriList.length} siswa • Pembimbing Industri / DUDIKA</div></div></div>
                    <div className="card p-4 flex items-center gap-3"><div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{background:'var(--navy-soft)'}}><BookOpenCheck size={20} color="var(--navy)"/></div><div><div className="font-extrabold text-[15px]">Sudah Dinilai Sekolah (Raport): {sudahSekolahCount}</div><div className="text-xs text-[var(--muted)]">dari {sekolahList.length} siswa • Pembimbing Sekolah</div></div></div>
                  </div>
                  <div className="grid lg:grid-cols-3 gap-4 mt-4">
                    <div className="lg:col-span-2 space-y-4">
                      <div className="card p-4 sm:p-5">
                        <div className="flex justify-between gap-2 flex-wrap"><div><h2 className="text-[16px] font-extrabold m-0">Kehadiran per Minggu</h2><p className="text-xs text-[var(--muted)] m-0 mt-1">Persentase kehadiran siswa PKL • Minggu ke-12</p></div><span className="badge badge-ok">Rata-rata 90,4%</span></div>
                        <div className="flex items-end gap-3 sm:gap-5 h-[160px] mt-5 px-1">{kehadiran.map(k=>(<div key={k.h} className="flex-1 flex flex-col items-center gap-2 h-full justify-end"><span className="text-xs font-bold">{k.v}%</span><div className="w-full max-w-[52px] rounded-t-lg" style={{height:`${k.v}%`,background:k.h==='Jumat'?'var(--orange)':'var(--navy)'}}></div><span className="text-[11px] text-[var(--muted)] font-semibold">{k.h}</span></div>))}</div>
                      </div>
                      <div className="card p-4 sm:p-5"><h2 className="text-[16px] font-extrabold m-0">Siswa yang Perlu Perhatian</h2><div className="mt-3 space-y-3">{[{n:'Dewi Lestari',a:'Belum dinilai Industri (Sertifikat) — menunggu penilaian Pembimbing Industri',c:'var(--orange)'},{n:'Fajar Nugroho',a:'Pengajuan masih menunggu — belum ada mitra',c:'var(--amber)'},{n:'Rizky Pratama',a:'Pengajuan ditolak — perlu arahan pilih mitra baru',c:'var(--red)'}].map(x=>(<div key={x.n} className="flex gap-3 items-center p-3 rounded-xl bg-[#F8FAFC] border border-[var(--line)]"><span className="w-2.5 h-2.5 rounded-full shrink-0" style={{background:x.c}}></span><div className="min-w-0"><div className="font-bold text-[13px]">{x.n}</div><div className="text-xs text-[var(--muted)]" style={{overflowWrap:'anywhere'}}>{x.a}</div></div></div>))}</div></div>
                    </div>
                    <div className="card p-4 sm:p-5 h-fit"><h2 className="text-[16px] font-extrabold m-0 flex items-center gap-2"><Bell size={17}/> Aktivitas Terbaru</h2><div className="mt-4 space-y-4">{[{t:'Nilai Sertifikat baru dari Pembimbing Industri',w:'12 menit lalu',d:'Andi Ramadhan — Nilai Akhir Sertifikat 90'},{t:'Pengajuan dari Dewi Lestari',w:'38 menit lalu',d:'Mengajukan PKL ke Hotel Grand Nusantara'},{t:'Nilai Raport diperbarui Pembimbing Sekolah',w:'1 jam lalu',d:'Putri Ayu — Nilai Akhir Raport 92'},{t:'Mitra baru terverifikasi',w:'2 jam lalu',d:'Auto Service Prima — kuota 6'},{t:'Absensi 86 siswa tercatat',w:'Hari ini, 07.30',d:'Check-in pagi di seluruh mitra'}].map(a=>(<div key={a.t} className="flex gap-3"><span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{background:'var(--orange)'}}></span><div><div className="font-bold text-[13px] leading-snug">{a.t}</div><div className="text-xs text-[var(--muted)] mt-0.5">{a.d}</div><div className="text-[11px] text-[var(--muted)]">{a.w}</div></div></div>))}</div><div className="mt-5 p-3 rounded-xl" style={{background:'var(--orange-soft)'}}><div className="font-bold text-[13px] flex items-center gap-2"><Sparkles size={15} color="var(--orange)"/> Jadwal Bimbingan</div><p className="text-xs text-[var(--muted)] m-0 mt-1">Rabu, 26 Nov • 13.00 — Bimbingan kelompok TJKT di Lab 2.</p></div></div>
                  </div>
                </>
              )}

              {adminTab==='Mitra DU/DI' && (
                <div className="card overflow-hidden">
                  <div className="p-4 flex flex-wrap gap-3 items-center justify-between"><div><h2 className="text-[16px] font-extrabold m-0">Daftar Mitra</h2><p className="text-xs text-[var(--muted)] m-0 mt-0.5">Cari dan kelola mitra DU/DI.</p></div><div className="flex flex-wrap gap-2"><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={mitraSearch} onChange={e=>setMitraSearch(e.target.value)} placeholder="Cari mitra…" className="input !pl-8 !w-[180px]"/></div><select value={mitraFilter} onChange={e=>setMitraFilter(e.target.value)} className="input !w-auto"><option value="Semua">Semua Bidang</option>{BIDANG.slice(1).map(b=><option key={b}>{b}</option>)}</select><button onClick={openAddMitra} className="btn btn-navy"><Plus size={15}/> Tambah Mitra</button></div></div>
                  <div className="overflow-x-auto"><table><thead><tr><th>Nama Perusahaan</th><th>Bidang</th><th>Kota</th><th>Kuota</th><th>Terisi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{filteredMitra.map(m=>(<tr key={m.id}><td className="font-bold min-w-[180px]"><div className="flex gap-2 items-center"><span className="w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-extrabold shrink-0" style={{background:'var(--navy-soft)',color:'var(--navy)'}}>{m.nama.split(' ').slice(0,2).map(w=>w[0]).join('')}</span><span style={{overflowWrap:'anywhere'}}>{m.nama}{m.persisted&&<span className="block text-[10px] text-[var(--orange)] font-bold">BARU • TERSIMPAN</span>}</span></div></td><td><span className="badge badge-blue">{m.bidang}</span></td><td>{m.kota}</td><td>{m.kuota}</td><td>{m.terisi} <span className="text-[var(--muted)]">/ {m.kuota}</span></td><td><span className="badge badge-ok">{m.status}</span></td><td><div className="flex gap-1.5"><button onClick={()=>openEditMitra(m)} className="btn btn-ghost btn-sm"><Pencil size={13}/> Edit</button><button onClick={()=>deleteMitra(m)} className="btn btn-danger btn-sm"><Trash2 size={13}/> Hapus</button></div></td></tr>))}</tbody></table>{filteredMitra.length===0 && <p className="p-4 text-center text-sm text-[var(--muted)]">Tidak ada mitra untuk filter ini.</p>}</div>
                </div>
              )}

              {adminTab==='Pengajuan' && (
                <div className="card overflow-hidden">
                  <div className="p-4 flex flex-wrap gap-3 justify-between items-center"><div><h2 className="text-[16px] font-extrabold m-0">Daftar Pengajuan</h2><p className="text-xs text-[var(--muted)] m-0 mt-0.5">{menunggu} pengajuan menunggu verifikasi.</p></div><div className="flex gap-2 flex-wrap">{['Semua','Menunggu','Disetujui','Ditolak'].map(s=><button key={s} onClick={()=>setPengajuanFilter(s)} className={`chip ${pengajuanFilter===s?'active':''}`}>{s}</button>)}</div></div>
                  <div className="overflow-x-auto"><table><thead><tr><th>Nama</th><th>Kelas / Jurusan</th><th>Mitra Tujuan</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{filteredPengajuan.map(p=>(<tr key={p.id}><td className="font-bold min-w-[140px]">{p.nama}</td><td>{p.kelas}</td><td className="min-w-[160px]">{p.mitra}</td><td className="whitespace-nowrap">{fmtTanggal(p.tanggal)}</td><td><span className={`badge ${p.status==='Menunggu'?'badge-wait':p.status==='Disetujui'?'badge-ok':'badge-no'}`}>{p.status}</span></td><td>{p.status==='Menunggu' ? <div className="flex gap-1.5"><button disabled={busy} onClick={()=>updatePengajuanStatus(p,'Disetujui')} className="btn btn-sm" style={{background:'var(--green)',color:'#fff'}}><Check size={13}/> Setujui</button><button disabled={busy} onClick={()=>updatePengajuanStatus(p,'Ditolak')} className="btn btn-danger btn-sm"><X size={13}/> Tolak</button></div> : <span className="text-xs text-[var(--muted)]">Sudah ditindaklanjuti</span>}</td></tr>))}</tbody></table>{filteredPengajuan.length===0 && <p className="p-4 text-center text-sm text-[var(--muted)]">Tidak ada pengajuan untuk filter ini.</p>}</div>
                </div>
              )}

              {adminTab==='Monitoring' && (
                <div className="space-y-3">
                  {MONITORING.map(s=>(
                    <div key={s.nama} className="card p-4 sm:p-5"><div className="flex flex-wrap justify-between gap-3"><div className="flex gap-3 min-w-0"><div className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-white shrink-0" style={{background:'var(--navy)'}}>{s.nama.split(' ').map(w=>w[0]).slice(0,2).join('')}</div><div className="min-w-0"><div className="font-extrabold">{s.nama}</div><div className="text-xs text-[var(--muted)] flex gap-1 items-center flex-wrap"><Briefcase size={12}/> {s.mitra} • {s.jurnal} jurnal</div></div></div><button onClick={()=>setSelectedMonitoring(selectedMonitoring===s.nama?null:s.nama)} className="btn btn-ghost btn-sm"><Eye size={14}/> {selectedMonitoring===s.nama?'Sembunyikan':'Lihat Jurnal'}</button></div><div className="grid sm:grid-cols-2 gap-2 mt-4 text-[13px]"><div className="bg-[#F8FAFC] p-2.5 rounded-lg"><span className="text-[var(--muted)] text-xs">Pemb. Industri: </span><span className="font-bold" style={{overflowWrap:'anywhere'}}>{s.pembIndustri}</span><div className="text-[11px] text-[var(--muted)]">Menilai untuk Sertifikat</div></div><div className="bg-[#F8FAFC] p-2.5 rounded-lg"><span className="text-[var(--muted)] text-xs">Pemb. Sekolah: </span><span className="font-bold" style={{overflowWrap:'anywhere'}}>{s.pembSekolah}</span><div className="text-[11px] text-[var(--muted)]">Menilai untuk Raport</div></div></div><div className="mt-4"><div className="flex justify-between text-xs font-bold mb-1.5"><span>Progress PKL</span><span style={{color:'var(--orange)'}}>{s.progress}%</span></div><div className="progress"><div style={{width:`${s.progress}%`}}></div></div></div>{selectedMonitoring===s.nama && <div className="mt-4 border-t border-[var(--line)] pt-3 space-y-2">{jurnalList.filter(j=>j.owner===s.nama).map(j=><div key={j.id} className="text-[13px]"><span className="font-bold">{fmtTanggal(j.tanggal)}</span> — <span style={{overflowWrap:'anywhere'}}>{j.kegiatan}</span> <span className="badge badge-ok ml-1">{j.status}</span></div>)}{jurnalList.filter(j=>j.owner===s.nama).length===0 && <p className="text-[13px] text-[var(--muted)]">Belum ada jurnal untuk siswa ini.</p>}</div>}</div>
                  ))}
                </div>
              )}

              {adminTab==='Penilaian Sertifikat & Raport' && (
                <div className="space-y-5">
                  {/* A — Pembimbing Industri / DUDIKA untuk Sertifikat */}
                  <section className="card overflow-hidden" style={{borderTop:'5px solid var(--orange)'}}>
                    <div className="p-4 sm:p-5 flex flex-wrap justify-between gap-3 items-start"><div><h2 className="text-[17px] sm:text-[19px] font-extrabold m-0">Penilaian Pembimbing Industri / DUDIKA - Untuk Sertifikat</h2><p className="text-[13px] text-[var(--muted)] m-0 mt-1">Dinilai oleh Pembimbing Industri / DUDIKA di tempat PKL. Nilai Akhir Sertifikat dihitung rata-rata otomatis dari 5 kriteria.</p></div><span className="badge badge-wait">Sudah Dinilai Industri (Sertifikat): {sudahIndustriCount} dari {industriList.length}</span></div>
                    {penilaianSaved.industri && <div className="mx-4 sm:mx-5 mb-3 p-2.5 rounded-lg bg-green-50 text-green-800 text-[13px] font-semibold">{penilaianSaved.industri}</div>}
                    <div className="overflow-x-auto"><table><thead><tr><th>Nama Siswa</th><th>Mitra DU/DI</th><th>Pembimbing Industri</th>{industriKriteria.map(c=><th key={c.key}>{c.label}</th>)}<th>Nilai Akhir Sertifikat</th><th>Predikat</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{industriList.map(n=>{ const akhir=nilaiAkhirIndustri(n); const dinilai=sudahDinilaiIndustri(n); return (<tr key={n.nama}><td className="font-bold min-w-[140px]">{n.nama}<span className="block text-[11px] font-normal text-[var(--muted)]">{n.kelas}</span></td><td className="min-w-[150px]">{n.mitra}</td><td className="min-w-[190px]" style={{overflowWrap:'anywhere'}}>{n.pembimbingIndustri}</td>{industriKriteria.map(c=>(<td key={c.key}><input type="number" min={0} max={100} value={n[c.key]} onChange={e=>{ const v=Math.max(0,Math.min(100,Number(e.target.value)||0)); setIndustriEdits(prev=>({...prev,[n.nama]:{...(prev[n.nama]||{}),[c.key]:v}})); setPenilaianSaved(prev=>({...prev,industri:undefined})); }} className="input !w-[76px] !py-2 text-center font-bold" aria-label={`${c.label} — ${n.nama}`}/></td>))}<td><span className="inline-flex w-11 h-11 rounded-full items-center justify-center font-extrabold text-white" style={{background: dinilai && akhir>=85?'var(--green)':'var(--orange)'}}>{dinilai?akhir:'—'}</span></td><td><span className="font-extrabold">{dinilai?predikat(akhir):'—'}</span></td><td><span className={`badge ${dinilai?'badge-ok':'badge-wait'}`}>{dinilai?'Sudah Dinilai':'Belum Dinilai'}</span></td><td><button disabled={busy} onClick={()=>saveIndustriRow(n)} className="btn btn-orange btn-sm whitespace-nowrap">{busy?'Menyimpan…':'Simpan Nilai Sertifikat'}</button></td></tr>)})}</tbody></table></div>
                    <p className="text-xs text-[var(--muted)] p-4 m-0">Nilai Akhir Sertifikat = rata-rata Keterampilan Teknis, Disiplin &amp; Tanggung Jawab, Kerjasama &amp; Komunikasi, Kualitas Hasil Kerja, dan K3 &amp; Sikap Kerja.</p>
                  </section>

                  {/* B — Pembimbing Sekolah untuk Raport */}
                  <section className="card overflow-hidden" style={{borderTop:'5px solid var(--navy)'}}>
                    <div className="p-4 sm:p-5 flex flex-wrap justify-between gap-3 items-start"><div><h2 className="text-[17px] sm:text-[19px] font-extrabold m-0">Penilaian Pembimbing Sekolah - Untuk Raport</h2><p className="text-[13px] text-[var(--muted)] m-0 mt-1">Dinilai oleh Pembimbing Sekolah. Nilai Akhir Raport dihitung rata-rata otomatis dari 4 kriteria.</p></div><span className="badge badge-blue">Sudah Dinilai Sekolah (Raport): {sudahSekolahCount} dari {sekolahList.length}</span></div>
                    {penilaianSaved.sekolah && <div className="mx-4 sm:mx-5 mb-3 p-2.5 rounded-lg bg-green-50 text-green-800 text-[13px] font-semibold">{penilaianSaved.sekolah}</div>}
                    <div className="overflow-x-auto"><table><thead><tr><th>Nama Siswa</th><th>Kelas</th><th>Pembimbing Sekolah</th>{sekolahKriteria.map(c=><th key={c.key}>{c.label}</th>)}<th>Nilai Akhir Raport</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{sekolahList.map(n=>{ const akhir=nilaiAkhirSekolah(n); const dinilai=sudahDinilaiSekolah(n); return (<tr key={n.nama}><td className="font-bold min-w-[140px]">{n.nama}</td><td>{n.kelas}</td><td className="min-w-[160px]" style={{overflowWrap:'anywhere'}}>{n.pembimbingSekolah}</td>{sekolahKriteria.map(c=>(<td key={c.key}><input type="number" min={0} max={100} value={n[c.key]} onChange={e=>{ const v=Math.max(0,Math.min(100,Number(e.target.value)||0)); setSekolahEdits(prev=>({...prev,[n.nama]:{...(prev[n.nama]||{}),[c.key]:v}})); setPenilaianSaved(prev=>({...prev,sekolah:undefined})); }} className="input !w-[76px] !py-2 text-center font-bold" aria-label={`${c.label} — ${n.nama}`}/></td>))}<td><span className="inline-flex w-11 h-11 rounded-full items-center justify-center font-extrabold text-white" style={{background: dinilai && akhir>=85?'var(--green)':'var(--navy)'}}>{dinilai?akhir:'—'}</span></td><td><span className={`badge ${dinilai?'badge-ok':'badge-wait'}`}>{dinilai?'Sudah Dinilai':'Belum Dinilai'}</span></td><td><button disabled={busy} onClick={()=>saveSekolahRow(n)} className="btn btn-navy btn-sm whitespace-nowrap">{busy?'Menyimpan…':'Simpan Nilai Raport'}</button></td></tr>)})}</tbody></table></div>
                    <p className="text-xs text-[var(--muted)] p-4 m-0">Nilai Akhir Raport = rata-rata Kehadiran &amp; Jurnal, Kelengkapan Laporan PKL, Sikap &amp; Etika, dan Bimbingan &amp; Presentasi.</p>
                  </section>
                </div>
              )}
            </main>
          </div>
          <footer className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-8 text-center text-xs text-[var(--muted)]">SI-PKL SMK • Admin PKL — Kelola mitra, pengajuan, monitoring, dan penilaian sertifikat &amp; raport.</footer>
        </>
      )}

      {/* ============ HALAMAN CLIENT / PORTAL SISWA ============ */}
      {page==='client' && (
        <>
          <header data-safe-area-sticky-top style={{top:'var(--safe-area-inset-top)',background:'#FFFFFF',borderBottom:'1px solid #DBEAFE'}} className="sticky z-30">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0"><div className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center font-extrabold text-white" style={{background:'#0284C7'}}>SI</div><div className="min-w-0"><div className="font-extrabold text-[16px] sm:text-[18px] leading-tight text-[#0C4A6E]">Portal Siswa PKL</div><div className="text-[11px] sm:text-xs text-slate-500">SMK Negeri 1 Nusantara</div></div></div>
              <div className="flex items-center gap-2 sm:gap-3"><div className="flex items-center gap-2 min-w-0"><span className="w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-white text-xs shrink-0" style={{background:'#0284C7'}}>AR</span><div className="leading-tight min-w-0"><div className="text-[13px] font-bold truncate">Andi Ramadhan - XII TJKT 1</div><div className="text-[11px] text-slate-500">NIS 20231234</div></div></div><button onClick={goToPicker} className="btn btn-sm !bg-white !text-[#0369A1] !border-[#BAE6FD]"><LogOut size={14}/> <span className="hidden sm:inline">Keluar / Ganti Peran</span><span className="sm:hidden">Keluar</span></button></div>
            </div>
            <nav className="max-w-6xl mx-auto px-4 sm:px-6 pb-2 flex gap-1.5 overflow-x-auto student-nav" aria-label="Menu Portal Siswa">
              {clientMenu.map(m=>(<button key={m.label} onClick={()=>{setClientTab(m.label); window.scrollTo(0,0);}} className={`tab !py-2.5 ${clientTab===m.label?'active':''}`}>{m.label}</button>))}
            </nav>
          </header>

          <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 pb-10">
            {loadError && <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[13px] text-amber-900">Data tersimpan belum bisa dimuat: {loadError}. Data contoh tetap bisa dilihat.</div>}
            {notice && <div className={`mb-4 p-3 rounded-xl border text-[13px] font-semibold ${notice.type==='ok'?'bg-green-50 border-green-200 text-green-900':'bg-red-50 border-red-200 text-red-900'}`} role="status">{notice.text}</div>}

            {clientTab==='Beranda' && (
              <>
                <div className="card p-5 sm:p-6 overflow-hidden" style={{background:'linear-gradient(135deg,#0284C7 0%, #38BDF8 100%)',color:'#fff',border:'none'}}>
                  <div className="flex flex-wrap gap-4 items-center"><div className="w-[68px] h-[68px] rounded-2xl flex items-center justify-center text-[22px] font-extrabold shrink-0 bg-white/20">AR</div><div className="flex-1 min-w-[200px]"><h1 className="text-[22px] sm:text-[26px] font-extrabold m-0 leading-tight">Andi Ramadhan</h1><p className="text-[13px] text-white/90 m-0 mt-1">Kelas XII TJKT 1 • NIS 20231234</p><span className="inline-flex mt-2 items-center gap-1.5 bg-white/20 px-2.5 py-1 rounded-full text-xs font-bold"><span className="w-2 h-2 rounded-full bg-green-300"></span> PKL Aktif di PT Cahaya Teknologi</span></div><div className="w-full sm:w-[230px]"><div className="flex justify-between text-xs font-bold mb-1.5"><span>Progress PKL</span><span>68%</span></div><div className="h-[10px] bg-white/30 rounded-full overflow-hidden"><div className="h-full rounded-full bg-white" style={{width:'68%'}}></div></div><p className="text-[11px] text-white/85 m-0 mt-1.5">Hari ke-41 dari 60 hari PKL</p></div></div>
                </div>
                <div className="grid lg:grid-cols-3 gap-4 mt-4">
                  <div className="lg:col-span-2 space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="card p-5"><div className="flex gap-2 items-center font-bold text-[14px]"><span className="w-9 h-9 rounded-lg flex items-center justify-center" style={{background:'#E0F2FE'}}><Clock size={17} color="#0284C7"/></span> Jadwal Bimbingan Berikutnya</div><p className="text-[13px] text-[var(--muted)] m-0 mt-3">Rabu, 26 November 2025 • 13.00 WIB</p><p className="text-[13px] font-semibold m-0 mt-1">Bimbingan kelompok TJKT — Lab Komputer 2</p><p className="text-xs text-[var(--muted)] mt-1">Bawa laporan mingguan &amp; jurnal yang sudah diverifikasi.</p></div>
                      <div className="card p-5"><div className="font-bold text-[14px] flex items-center gap-2"><TrendingUp size={16} color="#0284C7"/> Ringkasan Jurnal Minggu Ini</div><div className="flex items-end gap-4 mt-3"><span className="text-[36px] font-extrabold leading-none">{myJurnal.length}</span><span className="text-xs text-[var(--muted)] pb-1">jurnal tercatat<br/>{myJurnal.filter(j=>j.status==='Terverifikasi').length} terverifikasi</span></div><button onClick={()=>setClientTab('Jurnal Harian')} className="btn btn-ghost btn-sm mt-3">Tulis Jurnal Hari Ini <ChevronRight size={14}/></button></div>
                    </div>
                    <div className="card p-4 sm:p-5"><h2 className="text-[16px] font-extrabold m-0">Status PKL</h2><div className="grid sm:grid-cols-3 gap-3 mt-3 text-center">{[{v:'Hadir',l:'Absensi hari ini',c:'#E0F2FE'},{v:'Menunggu',l:'Pengajuan terbaru',c:'#FEF3C7'},{v:'A',l:'Predikat Sertifikat',c:'#D1FAE5'}].map(x=><div key={x.l} className="p-3 rounded-xl" style={{background:x.c}}><div className="font-extrabold">{x.v}</div><div className="text-xs text-[var(--muted)]">{x.l}</div></div>)}</div><div className="mt-4 grid sm:grid-cols-2 gap-3 text-[13px]"><div className="bg-[#FFF7ED] p-3 rounded-xl"><div className="text-xs text-[var(--muted)]">Nilai Sertifikat — Pembimbing Industri / DUDIKA</div><div className="font-extrabold mt-0.5">Nilai Akhir Sertifikat: {andiNilaiSertifikat} • Predikat {predikat(andiNilaiSertifikat)}</div></div><div className="bg-[#EFF6FF] p-3 rounded-xl"><div className="text-xs text-[var(--muted)]">Nilai Raport — Pembimbing Sekolah</div><div className="font-extrabold mt-0.5">Nilai Akhir Raport: {andiNilaiRaport}</div></div></div></div>
                  </div>
                  <div className="card p-4 sm:p-5 h-fit"><h2 className="text-[16px] font-extrabold m-0 flex gap-2 items-center"><Bell size={17} color="#0284C7"/> Pengumuman dari Sekolah</h2><div className="mt-4 space-y-3">{[{t:'Penilaian akhir PKL dimulai 1 Desember',d:'Pastikan semua jurnal sudah diverifikasi pembimbing.'},{t:'Pengumpulan laporan PKL',d:'Batas akhir 5 Desember 2025, format PDF via pembimbing.'},{t:'Kunjungan monitoring',d:'Pembimbing sekolah berkunjung ke mitra pada 28 November.'}].map(a=><div key={a.t} className="p-3 rounded-xl bg-[#F8FAFC] border border-[var(--line)]"><div className="font-bold text-[13px] leading-snug">{a.t}</div><div className="text-xs text-[var(--muted)] mt-1">{a.d}</div></div>)}</div></div>
                </div>
              </>
            )}

            {clientTab==='Cari Mitra' && (
              <>
                <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight m-0">Cari Mitra PKL</h1><p className="text-[13px] text-slate-500 m-0 mt-1">Pilih bidang, lihat kuota, lalu ajukan PKL.</p>
                <div className="flex flex-wrap gap-2 mt-4">{BIDANG.map(b=><button key={b} onClick={()=>setClientBidang(b)} className={`chip ${clientBidang===b?'active chip-sky':''}`}>{b}</button>)}</div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                  {clientMitra.map(m=>(
                    <article key={m.id} className="card p-5 flex flex-col"><div className="flex gap-3 items-start"><div className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-[13px] shrink-0" style={{background:'#E0F2FE',color:'#0369A1'}}>{m.nama.split(' ').slice(0,2).map(w=>w[0]).join('')}</div><div className="min-w-0"><h2 className="text-[15px] font-extrabold m-0 leading-snug" style={{overflowWrap:'anywhere'}}>{m.nama}</h2><div className="flex gap-1.5 mt-1 flex-wrap"><span className="badge" style={{background:'#E0F2FE',color:'#0369A1'}}>{m.bidang}</span><span className="badge badge-ok">{m.status}</span></div></div></div><p className="text-[13px] text-[var(--muted)] leading-relaxed mt-3 flex-1" style={{overflowWrap:'anywhere'}}>{m.deskripsi}</p><div className="flex items-center gap-1 text-xs text-[var(--muted)] mt-1"><MapPin size={13}/> {m.kota} • Kuota tersisa: <b className="text-[var(--ink)]">{Math.max(0,m.kuota-m.terisi)} dari {m.kuota}</b></div><div className="progress progress-sky mt-3"><div style={{width:`${Math.round(m.terisi/m.kuota*100)}%`}}></div></div><button disabled={busy} onClick={()=>ajukanMitra(m)} className="btn btn-sky w-full mt-4 py-3">Ajukan PKL</button></article>
                  ))}
                </div>
                {clientMitra.length===0 && <p className="text-center text-sm text-[var(--muted)] mt-6">Tidak ada mitra untuk bidang ini.</p>}
              </>
            )}

            {clientTab==='Pengajuan Saya' && (
              <>
                <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight m-0">Pengajuan Saya</h1><p className="text-[13px] text-slate-500 m-0 mt-1">Status pengajuan PKL-mu.</p>
                <div className="space-y-3 mt-4">
                  {pengajuanSaya.length===0 && <div className="card p-6 text-center"><p className="m-0 text-sm text-[var(--muted)]">Belum ada pengajuan. Cari mitra dan ajukan PKL.</p><button onClick={()=>setClientTab('Cari Mitra')} className="btn btn-sky mt-3">Cari Mitra</button></div>}
                  {pengajuanSaya.map(p=>(
                    <div key={p.id} className="card p-4 sm:p-5 flex flex-wrap gap-3 items-center justify-between"><div className="flex gap-3 min-w-0"><div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{background:'#E0F2FE'}}><Building2 size={20} color="#0284C7"/></div><div className="min-w-0"><div className="font-extrabold" style={{overflowWrap:'anywhere'}}>{p.mitra}</div><div className="text-xs text-[var(--muted)]">Diajukan {fmtTanggal(p.tanggal)} • {p.kelas}</div></div></div><div className="flex gap-2 items-center"><span className={`badge ${p.status==='Menunggu'?'badge-wait':p.status==='Disetujui'?'badge-ok':'badge-no'}`}>{p.status}</span>{p.status!=='Ditolak' && <button onClick={()=>batalkanPengajuan(p)} className="btn btn-danger btn-sm"><X size={13}/> Batalkan</button>}</div></div>
                  ))}
                  <div className="card p-4 text-[13px] text-[var(--muted)]">Pengajuan yang disetujui Admin PKL akan mengubah status menjadi <b className="text-[var(--ink)]">Disetujui</b>. Hubungi pembimbing jika ada kendala.</div>
                </div>
              </>
            )}

            {clientTab==='Jurnal Harian' && (
              <>
                <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight m-0">Jurnal Harian</h1><p className="text-[13px] text-slate-500 m-0 mt-1">Tulis kegiatanmu setiap hari PKL.</p>
                <div className="grid lg:grid-cols-5 gap-4 mt-4">
                  <form onSubmit={e=>{e.preventDefault(); saveJurnal();}} className="card p-4 sm:p-5 lg:col-span-2 h-fit"><h2 className="text-[16px] font-extrabold m-0">Tulis Jurnal Hari Ini</h2><div className="mt-4 space-y-3"><div><label className="label" htmlFor="j-tanggal">Tanggal</label><input id="j-tanggal" type="date" value={jurnalForm.tanggal} onChange={e=>setJurnalForm({...jurnalForm,tanggal:e.target.value})} className="input"/></div><div><label className="label" htmlFor="j-kegiatan">Kegiatan</label><textarea id="j-kegiatan" rows={4} value={jurnalForm.kegiatan} onChange={e=>setJurnalForm({...jurnalForm,kegiatan:e.target.value})} placeholder="Contoh: Membantu instalasi jaringan dan konfigurasi router…" className="input"/></div><div><label className="label" htmlFor="j-kendala">Kendala</label><textarea id="j-kendala" rows={2} value={jurnalForm.kendala} onChange={e=>setJurnalForm({...jurnalForm,kendala:e.target.value})} placeholder="Tulis kendala yang dialami…" className="input"/></div><div><label className="label" htmlFor="j-foto">Foto Kegiatan (opsional — keterangan teks)</label><input id="j-foto" value={jurnalForm.foto} onChange={e=>setJurnalForm({...jurnalForm,foto:e.target.value})} placeholder="Contoh: Foto instalasi di ruang server" className="input"/><p className="text-[11px] text-[var(--muted)] m-0 mt-1">Unggah foto belum tersedia — cukup tulis keterangan foto.</p></div><button disabled={busy} className="btn btn-sky w-full py-3">{busy?'Menyimpan…':'Simpan Jurnal'}</button></div></form>
                  <div className="lg:col-span-3 space-y-3"><h2 className="text-[16px] font-extrabold m-0">Daftar Jurnal Saya</h2>{myJurnal.map(j=>(<article key={j.id} className="card p-4"><div className="flex justify-between gap-2 flex-wrap"><span className="font-bold text-[13px] flex items-center gap-1.5"><Calendar size={14}/> {fmtTanggal(j.tanggal)}</span><span className={`badge ${j.status==='Terverifikasi'?'badge-ok':'badge-wait'}`}>{j.status}</span></div><p className="text-[13px] leading-relaxed m-0 mt-2" style={{overflowWrap:'anywhere'}}>{j.kegiatan}</p><p className="text-xs text-[var(--muted)] m-0 mt-2"><b className="text-[var(--ink)]">Kendala:</b> {j.kendala}</p></article>))}</div>
                </div>
              </>
            )}

            {clientTab==='Absensi' && (
              <>
                <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight m-0">Absensi</h1><p className="text-[13px] text-slate-500 m-0 mt-1">Check-in saat tiba, check-out saat pulang.</p>
                <div className="grid lg:grid-cols-3 gap-4 mt-4">
                  <div className="card p-5 text-center lg:col-span-1 h-fit"><div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center" style={{background:'#E0F2FE'}}><Clock size={30} color="#0284C7"/></div><h2 className="text-[17px] font-extrabold m-0 mt-3">Absensi Hari Ini</h2><p className="text-xs text-[var(--muted)] m-0 mt-1">Senin, 24 November 2025 • PT Cahaya Teknologi</p><div className="grid grid-cols-2 gap-2 mt-4 text-left"><div className="bg-[#F8FAFC] p-3 rounded-xl"><div className="text-[11px] text-[var(--muted)]">Check-in</div><div className="font-extrabold">{checkinToday||'—'}</div></div><div className="bg-[#F8FAFC] p-3 rounded-xl"><div className="text-[11px] text-[var(--muted)]">Check-out</div><div className="font-extrabold">{checkoutToday||'—'}</div></div></div><button onClick={doCheckin} disabled={busy||!!checkinToday} className="btn btn-sky w-full mt-4 py-3"><LogIn size={16}/> {checkinToday?'Sudah Check-in':'Check-in Hari Ini'}</button><button onClick={doCheckout} disabled={busy||!checkinToday||!!checkoutToday} className="btn btn-navy w-full mt-2 py-3"><LogOut size={16}/> {checkoutToday?'Sudah Check-out':'Check-out'}</button><p className="text-[11px] text-[var(--muted)] mt-3 m-0">Check-in mencatat jam saat ini dan tersimpan ke riwayat.</p></div>
                  <div className="lg:col-span-2 card p-4 sm:p-5 h-fit"><h2 className="text-[16px] font-extrabold m-0">Riwayat Absensi — 5 Hari Terakhir</h2><div className="mt-3 space-y-2">{absensiList.slice(0,6).map(a=>(<div key={a.id} className="flex flex-wrap gap-2 justify-between items-center p-3 rounded-xl border border-[var(--line)]"><div><div className="font-bold text-[13px]">{fmtTanggal(a.tanggal)}</div><div className="text-xs text-[var(--muted)]">Masuk {a.checkin} • Pulang {a.checkout}</div></div><span className={`badge ${a.status==='Hadir'?'badge-ok':'badge-wait'}`}>{a.status}</span></div>))}</div></div>
                </div>
              </>
            )}

            {clientTab==='Nilai Sertifikat & Raport' && (
              <>
                <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight m-0">Nilai Sertifikat &amp; Raport</h1><p className="text-[13px] text-slate-500 m-0 mt-1">Dua nilai terpisah dari dua penilai yang berbeda. Industri / DUDIKA = Sertifikat, Sekolah = Raport.</p>
                <div className="grid lg:grid-cols-2 gap-4 mt-4 items-start">
                  {/* 1 — Nilai Sertifikat */}
                  <section className="card p-5" style={{borderTop:'5px solid var(--orange)'}}>
                    <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{background:'#FFF0E6'}}><Award size={24} color="var(--orange)"/></div><div><h2 className="text-[17px] font-extrabold m-0 leading-tight">Nilai Sertifikat - Dinilai oleh Pembimbing Industri / DUDIKA</h2><p className="text-[13px] text-[var(--muted)] m-0 mt-0.5">Pembimbing Industri: <b className="text-[var(--ink)]">{andiIndustri.pembimbingIndustri}</b></p></div></div>
                    <div className="mt-5 space-y-4">{industriKriteria.map(c=>{ const v = andiIndustri[c.key]; return (<div key={c.key}><div className="flex justify-between text-[13px] font-bold mb-1.5"><span>{c.label}</span><span style={{color:'var(--orange)'}}>{v} / 100</span></div><div className="progress"><div style={{width:`${v}%`}}></div></div></div>)})}</div>
                    <div className="mt-6 p-4 rounded-2xl flex flex-wrap justify-between gap-3 items-center" style={{background:'var(--orange)',color:'#fff'}}><div><div className="text-xs text-white/85">Nilai Akhir Sertifikat</div><div className="text-[30px] font-extrabold leading-none mt-1">{andiNilaiSertifikat} <span className="text-[14px] font-bold">• Predikat {predikat(andiNilaiSertifikat)}</span></div></div><span className="badge" style={{background:'#fff',color:'var(--orange)'}}>Sudah Dinilai</span></div>
                    <p className="text-xs text-[var(--muted)] mt-3 m-0">Nilai ini tercetak di Sertifikat PKL.</p>
                    <button onClick={()=>setShowSertifikat(true)} className="btn btn-orange w-full mt-4 py-3"><Eye size={15}/> Lihat Sertifikat Contoh</button>
                  </section>

                  {/* 2 — Nilai Raport */}
                  <section className="card p-5" style={{borderTop:'5px solid var(--navy)'}}>
                    <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{background:'var(--navy-soft)'}}><BookOpenCheck size={24} color="var(--navy)"/></div><div><h2 className="text-[17px] font-extrabold m-0 leading-tight">Nilai Raport - Dinilai oleh Pembimbing Sekolah</h2><p className="text-[13px] text-[var(--muted)] m-0 mt-0.5">Pembimbing Sekolah: <b className="text-[var(--ink)]">{andiSekolah.pembimbingSekolah}</b></p></div></div>
                    <div className="mt-5 space-y-4">{sekolahKriteria.map(c=>{ const v = andiSekolah[c.key]; return (<div key={c.key}><div className="flex justify-between text-[13px] font-bold mb-1.5"><span>{c.label}</span><span style={{color:'var(--navy)'}}>{v} / 100</span></div><div className="progress"><div style={{width:`${v}%`}}></div></div></div>)})}</div>
                    <div className="mt-6 p-4 rounded-2xl flex flex-wrap justify-between gap-3 items-center" style={{background:'var(--navy)',color:'#fff'}}><div><div className="text-xs text-white/75">Nilai Akhir Raport</div><div className="text-[30px] font-extrabold leading-none mt-1">{andiNilaiRaport} <span className="text-[14px] font-bold">• Predikat {predikat(andiNilaiRaport)}</span></div></div><span className="badge" style={{background:'#fff',color:'var(--navy)'}}>Sudah Dinilai</span></div>
                    <p className="text-xs text-[var(--muted)] mt-3 m-0">Nilai ini masuk ke Raport Semester.</p>
                    <button onClick={()=>setShowRaport(true)} className="btn btn-navy w-full mt-4 py-3"><Eye size={15}/> Lihat Nilai Raport</button>
                  </section>
                </div>
                <p className="text-xs text-[var(--muted)] mt-3 m-0">Nilai Sertifikat diperbarui oleh Pembimbing Industri / DUDIKA, Nilai Raport diperbarui oleh Pembimbing Sekolah di halaman Admin PKL.</p>
              </>
            )}
          </main>
          <footer className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 text-center text-xs text-slate-500">SI-PKL SMK • Portal Siswa — Cari mitra, ajukan PKL, jurnal, absensi, dan nilai sertifikat &amp; raport.</footer>
        </>
      )}

      {/* MODAL MITRA */}
      {showMitraForm && (
        <div className="fixed inset-0 overflow-y-auto z-50 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 bg-black/50 px-4" onClick={()=>setShowMitraForm(false)}>
          <div className="min-h-full flex items-center justify-center"><div className="bg-white w-full max-w-[520px] rounded-2xl p-5 shadow-xl" onClick={e=>e.stopPropagation()}>
            <div className="flex justify-between items-start"><div><h2 className="text-[18px] font-extrabold m-0">{editingMitra?'Edit Mitra':'Tambah Mitra'}</h2><p className="text-xs text-[var(--muted)] m-0 mt-1">Lengkapi data mitra DU/DI.</p></div><button onClick={()=>setShowMitraForm(false)} className="btn btn-ghost btn-sm"><X size={15}/></button></div>
            <div className="mt-4 space-y-3">
              <div><label className="label" htmlFor="m-nama">Nama Perusahaan</label><input id="m-nama" value={mitraForm.nama} onChange={e=>setMitraForm({...mitraForm,nama:e.target.value})} className="input" placeholder="PT Contoh Teknologi"/></div>
              <div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="m-bidang">Bidang</label><select id="m-bidang" value={mitraForm.bidang} onChange={e=>setMitraForm({...mitraForm,bidang:e.target.value})} className="input">{BIDANG.slice(1).map(b=><option key={b}>{b}</option>)}</select></div><div><label className="label" htmlFor="m-kota">Kota</label><input id="m-kota" value={mitraForm.kota} onChange={e=>setMitraForm({...mitraForm,kota:e.target.value})} className="input" placeholder="Jakarta"/></div></div>
              <div><label className="label" htmlFor="m-kuota">Kuota</label><input id="m-kuota" type="number" min={1} value={mitraForm.kuota} onChange={e=>setMitraForm({...mitraForm,kuota:e.target.value})} className="input" placeholder="10"/></div>
              <div><label className="label" htmlFor="m-desk">Deskripsi Singkat</label><textarea id="m-desk" rows={3} value={mitraForm.deskripsi} onChange={e=>setMitraForm({...mitraForm,deskripsi:e.target.value})} className="input" placeholder="Bidang usaha dan kegiatan siswa…"/></div>
              <div className="flex gap-2 pt-1"><button onClick={()=>setShowMitraForm(false)} className="btn btn-ghost flex-1">Batal</button><button onClick={saveMitra} disabled={busy} className="btn btn-navy flex-1">{busy?'Menyimpan…':'Simpan Mitra'}</button></div>
            </div>
          </div></div>
        </div>
      )}

      {/* MODAL SERTIFIKAT */}
      {showSertifikat && (
        <div className="fixed inset-0 overflow-y-auto z-50 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 bg-black/50 px-4" onClick={()=>setShowSertifikat(false)}>
          <div className="min-h-full flex items-center justify-center"><div className="bg-white w-full max-w-[620px] rounded-2xl overflow-hidden shadow-xl" onClick={e=>e.stopPropagation()}>
            <div className="p-5 sm:p-8 text-center" style={{border:'3px double var(--orange)',margin:12,borderRadius:14}}>
              <div className="text-[11px] tracking-[0.22em] font-extrabold" style={{color:'var(--orange)'}}>SMK NEGERI 1 NUSANTARA</div>
              <h2 className="text-[24px] sm:text-[30px] font-extrabold m-0 mt-2" style={{color:'var(--navy)'}}>SERTIFIKAT PKL</h2>
              <p className="text-[13px] text-[var(--muted)] m-0 mt-1">Sertifikat Contoh — Praktik Kerja Lapangan</p>
              <p className="text-[13px] text-[var(--muted)] mt-5 m-0">Diberikan kepada</p>
              <div className="text-[22px] font-extrabold mt-1">Andi Ramadhan</div>
              <p className="text-[13px] text-[var(--muted)] m-0">NIS 20231234 • XII TJKT 1</p>
              <p className="text-[13px] leading-relaxed mt-4 m-0">Telah menyelesaikan Praktik Kerja Lapangan di <b>PT Cahaya Teknologi</b> dengan Nilai Akhir Sertifikat <b>{andiNilaiSertifikat}</b> • Predikat {predikat(andiNilaiSertifikat)} — dinilai oleh Pembimbing Industri / DUDIKA: <b>{andiIndustri.pembimbingIndustri}</b>.</p>
              <div className="flex justify-between mt-8 text-left text-[12px]"><div><div className="h-[1px] bg-slate-300 w-28 mb-1"></div>Kepala Sekolah</div><div className="text-right"><div className="h-[1px] bg-slate-300 w-28 mb-1 ml-auto"></div>Pembimbing Industri</div></div>
              <p className="text-[11px] text-[var(--muted)] mt-5 m-0">Nomor: 042/PKL/SMKN1/XI/2025 • Jakarta, 24 November 2025</p>
            </div>
            <div className="p-4 flex gap-2 justify-end border-t border-[var(--line)] bg-[#F8FAFC]"><button onClick={()=>setShowSertifikat(false)} className="btn btn-ghost">Tutup</button><button onClick={()=>{showNotice('Ini sertifikat contoh untuk pratinjau.'); setShowSertifikat(false);}} className="btn btn-orange"><Download size={15}/> Unduh Contoh</button></div>
          </div></div>
        </div>
      )}

      {/* MODAL NILAI RAPORT */}
      {showRaport && (
        <div className="fixed inset-0 overflow-y-auto z-50 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 bg-black/50 px-4" onClick={()=>setShowRaport(false)}>
          <div className="min-h-full flex items-center justify-center"><div className="bg-white w-full max-w-[620px] rounded-2xl overflow-hidden shadow-xl" onClick={e=>e.stopPropagation()}>
            <div className="p-5 sm:p-8">
              <div className="text-[11px] tracking-[0.22em] font-extrabold" style={{color:'var(--navy)'}}>SMK NEGERI 1 NUSANTARA • RAPORT SEMESTER</div>
              <h2 className="text-[24px] sm:text-[28px] font-extrabold m-0 mt-2" style={{color:'var(--navy)'}}>Nilai Raport - Pembimbing Sekolah</h2>
              <p className="text-[13px] text-[var(--muted)] m-0 mt-1">Andi Ramadhan • NIS 20231234 • XII TJKT 1</p>
              <p className="text-[13px] m-0 mt-3">Pembimbing Sekolah: <b>{andiSekolah.pembimbingSekolah}</b></p>
              <div className="mt-5 space-y-4">{sekolahKriteria.map(c=>{ const v=andiSekolah[c.key]; return (<div key={c.key}><div className="flex justify-between text-[13px] font-bold mb-1.5"><span>{c.label}</span><span style={{color:'var(--navy)'}}>{v} / 100</span></div><div className="progress"><div style={{width:`${v}%`}}></div></div></div>)})}</div>
              <div className="mt-6 p-4 rounded-2xl flex flex-wrap justify-between gap-3 items-center" style={{background:'var(--navy)',color:'#fff'}}><div><div className="text-xs text-white/75">Nilai Akhir Raport</div><div className="text-[28px] font-extrabold leading-none mt-1">{andiNilaiRaport} • Predikat {predikat(andiNilaiRaport)}</div></div><span className="badge" style={{background:'#fff',color:'var(--navy)'}}>Masuk Raport Semester</span></div>
              <p className="text-xs text-[var(--muted)] mt-3 m-0">Nilai ini masuk ke Raport Semester. Nilai ini berbeda dari Nilai Sertifikat yang dinilai Pembimbing Industri / DUDIKA.</p>
            </div>
            <div className="p-4 flex gap-2 justify-end border-t border-[var(--line)] bg-[#F8FAFC]"><button onClick={()=>setShowRaport(false)} className="btn btn-ghost">Tutup</button></div>
          </div></div>
        </div>
      )}
    </div>
  );
}
