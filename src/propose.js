import React, { useState, useEffect } from "react";
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { Info } from "lucide-react";

// --- ⚠️ PENTING: TEMPEL KODE FIREBASE BAPAK DI BAWAH INI ---
// Pastikan kurung kurawal { } tetap ada!
const firebaseConfig = {
  apiKey: "AIzaSyApKAhWz_d6-VDDJglrE1jdOyw6ypfjVIs",
  authDomain: "survei-phd-ardi.firebaseapp.com",
  projectId: "survei-phd-ardi",
  storageBucket: "survei-phd-ardi.firebasestorage.app",
  messagingSenderId: "37726621020",
  appId: "1:37726621020:web:01c26a1164254f31d34599",
};
// ----------------------------------------------------------

// Inisialisasi Firebase
let db;
let auth;
// Cek apakah config sudah diisi (apiKey ada isinya)
const isConfigured = firebaseConfig && firebaseConfig.apiKey;

if (isConfigured) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
  } catch (error) {
    console.error("Firebase Init Error:", error);
  }
}

// --- DATA PERTANYAAN ---
const questionsData = [
  {
    id: "TI",
    title: "🖥️ Infrastruktur Teknologi",
    description: "Kondisi infrastruktur TI di RS Anda.",
    items: [
      { id: "TI1", text: "Konektivitas jaringan internet stabil & andal." },
      { id: "TI2", text: "Komputer memadai untuk analisis data." },
      { id: "TI3", text: "Sistem data klinis terintegrasi antar-unit." },
      { id: "TI4", text: "Keamanan data pasien sudah memadai." },
    ],
  },
  {
    id: "OS",
    title: "🤝 Dukungan Organisasi",
    description: "Dukungan manajemen terhadap inisiatif data.",
    items: [
      { id: "OS1", text: "Manajemen puncak berkomitmen pada data." },
      { id: "OS2", text: "Tersedia pelatihan data berkala." },
      { id: "OS3", text: "Ada insentif untuk penggunaan data." },
      { id: "OS4", text: "Bantuan teknis responsif." },
    ],
  },
  {
    id: "DC",
    title: "📊 Kapabilitas Data",
    description: "Kualitas dan tata kelola data.",
    items: [
      { id: "DC1", text: "Data akurat dan dapat dipercaya." },
      { id: "DC2", text: "Akses data mudah dan cepat." },
      { id: "DC3", text: "Format data standar (seragam)." },
      { id: "DC4", text: "Aturan akses data jelas." },
    ],
  },
  {
    id: "TAM_PEOU",
    title: "⚡ Kemudahan Penggunaan",
    description: "Persepsi kemudahan sistem.",
    items: [
      { id: "PEOU1", text: "Sistem mudah dipelajari." },
      { id: "PEOU2", text: "Interaksi jelas & mudah dimengerti." },
      { id: "PEOU3", text: "Tidak butuh usaha mental besar." },
      { id: "PEOU4", text: "Secara umum user-friendly." },
    ],
  },
  {
    id: "TAM_PU",
    title: "🚀 Kegunaan",
    description: "Manfaat bagi pekerjaan.",
    items: [
      { id: "PU1", text: "Meningkatkan kinerja saya." },
      { id: "PU2", text: "Meningkatkan produktivitas." },
      { id: "PU3", text: "Keputusan lebih efektif." },
      { id: "PU4", text: "Bermanfaat bagi pekerjaan." },
    ],
  },
  {
    id: "TAM_BI",
    title: "🎯 Niat Menggunakan",
    description: "Keinginan masa depan.",
    items: [
      { id: "BI1", text: "Berniat menggunakan rutin." },
      { id: "BI2", text: "Akan pakai sesering mungkin." },
      { id: "BI3", text: "Akan merekomendasikan ke rekan." },
    ],
  },
  {
    id: "READ",
    title: "🏥 Kesiapan Organisasi",
    description: "Penilaian kesiapan RS.",
    items: [
      { id: "READ1", text: "RS punya SOP integrasi data." },
      { id: "READ2", text: "RS punya Tim khusus data/AI." },
      { id: "READ3", text: "Ada Anggaran khusus teknologi." },
      { id: "READ4", text: "Budaya terbuka pada inovasi." },
      { id: "READ_G1", text: "Secara umum, RS SUDAH SIAP adopsi AI." },
    ],
  },
];

const DEMOGRAPHICS = [
  {
    id: "hospitalType",
    label: "Jenis Rumah Sakit",
    options: ["RS Pemerintah (Publik)", "RS Swasta (Privat)"],
  },
  {
    id: "hospitalClass",
    label: "Kelas Rumah Sakit",
    options: ["Kelas B", "Kelas C"],
  },
  {
    id: "region",
    label: "Wilayah / Pulau",
    options: [
      "Sumatera",
      "Jawa",
      "Kalimantan",
      "Sulawesi",
      "Bali & Nusa Tenggara",
      "Maluku & Papua",
    ],
  },
  {
    id: "profession",
    label: "Profesi/Jabatan",
    options: [
      "Medis (Dokter Spesialis/Umum)",
      "Keperawatan/Bidan",
      "Penunjang Medis (Farmasi, Lab, Radiologi)",
      "Manajemen/Administrasi",
      "Staf TI/Sistem Informasi",
    ],
  },
  {
    id: "experience",
    label: "Pengalaman Kerja di RS Ini",
    options: ["< 1 Tahun", "1 – 5 Tahun", "> 5 Tahun"],
  },
];

export default function App() {
  const [step, setStep] = useState("intro");
  const [sectIdx, setSectIdx] = useState(0);
  const [res, setRes] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isConfigured && auth) signInAnonymously(auth).catch(console.error);
    window.scrollTo(0, 0);
  }, [step, sectIdx]);

  const save = async () => {
    if (!isConfigured) return alert("Config Firebase belum dipasang!");
    setLoading(true);
    try {
      await addDoc(collection(db, "survei-rs-phd"), {
        ...res,
        time: serverTimestamp(),
      });
      setStep("done");
    } catch (e) {
      alert("Gagal simpan: " + e.message);
    }
    setLoading(false);
  };

  // --- HALAMAN DEPAN (INTRO - DENGAN EDUKASI) ---
  if (step === "intro")
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-blue-600 p-8 text-center">
            <h1 className="text-3xl font-extrabold text-white mb-2 tracking-tight">
              Survei BDA-AI
            </h1>
            <p className="text-blue-100 font-medium">
              Studi Doktoral Teknik Industri
            </p>
            <div className="mt-4 inline-block bg-blue-700 px-4 py-1 rounded-full text-xs text-white opacity-80">
              Universitas Andalas
            </div>
          </div>

          <div className="p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-gray-700 font-medium text-lg leading-relaxed">
                Yth. Bapak/Ibu Responden,
              </p>
              <p className="text-gray-600 leading-relaxed">
                Kami memohon kesediaan Anda untuk mengisi kuesioner singkat
                mengenai kesiapan adopsi teknologi data di rumah sakit.
              </p>
            </div>

            {/* --- KOTAK EDUKASI BDA-AI --- */}
            <div className="bg-blue-50 p-5 rounded-xl border border-blue-100 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10">
                <Info size={64} className="text-blue-600" />
              </div>
              <h3 className="text-blue-800 font-bold mb-2 flex items-center gap-2">
                <Info size={18} /> Apa itu BDA-AI?
              </h3>
              <p className="text-sm text-blue-900 leading-relaxed text-justify">
                <b>Big Data Analytics (BDA)</b> dan{" "}
                <b>Artificial Intelligence (AI)</b> adalah penggunaan teknologi
                untuk mengolah data kesehatan dalam jumlah besar (seperti rekam
                medis & data operasional) guna membantu:
              </p>
              <ul className="text-sm text-blue-800 mt-2 list-disc list-inside space-y-1 ml-1">
                <li>Pengambilan keputusan klinis yang lebih cepat.</li>
                <li>Prediksi kebutuhan layanan (misal: antrean).</li>
                <li>Efisiensi operasional rumah sakit.</li>
              </ul>
            </div>
            {/* --------------------------- */}

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span>Waktu pengisian: ± 5-7 menit</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span>Data dijamin 100% anonim</span>
              </div>
            </div>

            {!isConfigured && (
              <div className="bg-red-50 text-red-600 p-3 text-center text-sm rounded border border-red-200">
                ⚠️ Config Firebase Belum Dipasang di CodeSandbox
              </div>
            )}

            <button
              onClick={() => setStep("demo")}
              className="w-full bg-blue-600 hover:bg-blue-700 active:scale-95 transition-all text-white text-lg font-bold py-4 rounded-xl shadow-lg shadow-blue-200"
            >
              Mulai Survei
            </button>
          </div>
        </div>
      </div>
    );

  // --- HALAMAN PROFIL ---
  if (step === "demo")
    return (
      <div className="min-h-screen bg-slate-50 p-4 font-sans">
        <div className="max-w-lg mx-auto">
          <div className="mb-6 pt-4">
            <h2 className="text-2xl font-bold text-gray-800 mb-1">
              👤 Profil Responden
            </h2>
            <p className="text-gray-500">
              Mohon lengkapi identitas profesi Anda.
            </p>
          </div>

          <div className="space-y-6">
            {DEMOGRAPHICS.map((d) => (
              <div
                key={d.id}
                className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100"
              >
                <label className="block text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">
                  {d.label}
                </label>
                <div className="space-y-2">
                  {d.options.map((o) => (
                    <button
                      key={o}
                      onClick={() => setRes({ ...res, [d.id]: o })}
                      // Style inline untuk memastikan warna biru muncul
                      style={{
                        backgroundColor: res[d.id] === o ? "#2563eb" : "white",
                        color: res[d.id] === o ? "white" : "#4b5563",
                        borderColor: res[d.id] === o ? "#2563eb" : "#e2e8f0",
                      }}
                      className={`w-full text-left px-4 py-3 rounded-xl border transition-all duration-200 flex items-center justify-between shadow-sm`}
                    >
                      <span>{o}</span>
                      {res[d.id] === o && <span>✓</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="sticky bottom-4 mt-8">
            <button
              onClick={() =>
                Object.keys(res).length >= 5
                  ? setStep("survey")
                  : alert("Mohon lengkapi semua data profil.")
              }
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold py-4 rounded-xl shadow-xl transition-all active:scale-95"
            >
              Lanjut ke Pertanyaan
            </button>
          </div>
        </div>
      </div>
    );

  // --- HALAMAN PERTANYAAN (LIKERT) ---
  if (step === "survey") {
    const s = questionsData[sectIdx];
    const isValid = s.items.every((i) => res[i.id]);
    const progress = Math.round((sectIdx / questionsData.length) * 100);

    return (
      <div className="min-h-screen bg-slate-50 p-4 pb-32 font-sans">
        <div className="max-w-xl mx-auto">
          {/* Header Progress */}
          <div className="mb-6 sticky top-0 bg-slate-50 pt-4 z-10 pb-2 shadow-sm">
            <div className="flex justify-between text-xs font-bold text-gray-400 mb-2">
              <span>PROGRESS</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-500"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border-l-8 border-blue-600 mb-6">
            <div className="text-sm font-bold text-blue-600 mb-1">
              BAGIAN {sectIdx + 1} DARI {questionsData.length}
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">{s.title}</h2>
            <p className="text-gray-600">{s.description}</p>
          </div>

          <div className="space-y-6">
            {s.items.map((i) => (
              <div
                key={i.id}
                className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100"
              >
                {/* --- PERUBAHAN: NOMOR & BOLD EXTRA --- */}
                <div className="flex items-start gap-3 mb-5">
                  <div className="bg-blue-100 text-blue-700 font-bold px-3 py-1 rounded-lg text-sm shrink-0 mt-1">
                    {i.id}
                  </div>
                  <p className="font-extrabold text-gray-900 text-lg sm:text-xl leading-snug tracking-tight">
                    {i.text}
                  </p>
                </div>
                {/* ------------------------------------ */}

                <div className="flex justify-between text-xs font-bold text-gray-400 mb-3 px-1">
                  <span className="text-red-400">Sangat Tdk Setuju</span>
                  <span className="text-green-500">Sangat Setuju</span>
                </div>

                <div className="flex justify-between gap-2 sm:gap-3">
                  {[1, 2, 3, 4, 5, 6, 7].map((v) => {
                    const isSelected = res[i.id] === v;
                    return (
                      <button
                        key={v}
                        onClick={() => setRes({ ...res, [i.id]: v })}
                        // Style inline untuk JAMINAN warna berubah
                        style={{
                          backgroundColor: isSelected ? "#2563eb" : "#f8fafc", // Biru atau Abu muda
                          color: isSelected ? "white" : "#64748b", // Putih atau Abu tua
                          borderColor: isSelected ? "#2563eb" : "#e2e8f0",
                          transform: isSelected ? "scale(1.1)" : "scale(1)",
                        }}
                        className={`
                          flex-1 aspect-square rounded-lg font-bold text-sm sm:text-base transition-all duration-200 flex items-center justify-center border-2 shadow-sm
                        `}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>

                {/* FEEDBACK TEKS: Muncul setelah memilih */}
                {res[i.id] && (
                  <div className="mt-3 text-center animate-pulse">
                    <span className="text-xs font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      Anda memilih: {res[i.id]}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Navigasi Bawah */}
          <div className="fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-md p-4 border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-50">
            <div className="max-w-xl mx-auto flex gap-3">
              <button
                onClick={() =>
                  sectIdx > 0 ? setSectIdx(sectIdx - 1) : setStep("demo")
                }
                className="px-6 py-3 rounded-xl font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Kembali
              </button>
              <button
                onClick={() => {
                  if (!isValid) {
                    alert(
                      "Mohon isi semua pertanyaan di halaman ini sebelum lanjut."
                    );
                    return;
                  }
                  sectIdx < questionsData.length - 1
                    ? setSectIdx(sectIdx + 1)
                    : save();
                }}
                className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-blue-700 active:scale-95 transition-all"
              >
                {loading
                  ? "Menyimpan..."
                  : sectIdx < questionsData.length - 1
                  ? "Lanjut"
                  : "Kirim Jawaban"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- HALAMAN SUKSES ---
  return (
    <div className="min-h-screen bg-blue-600 flex items-center justify-center p-6 font-sans text-center">
      <div className="bg-white p-10 rounded-3xl shadow-2xl max-w-sm w-full">
        <div className="w-24 h-24 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6 text-5xl shadow-inner">
          ✓
        </div>
        <h2 className="text-3xl font-extrabold text-gray-800 mb-4">
          Terima Kasih!
        </h2>
        <p className="text-gray-600 mb-8 leading-relaxed">
          Jawaban Anda telah berhasil kami simpan. Data ini sangat berharga
          untuk penelitian kami.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="text-blue-600 font-bold hover:underline text-sm uppercase tracking-wide"
        >
          Isi untuk responden lain
        </button>
      </div>
    </div>
  );
}
