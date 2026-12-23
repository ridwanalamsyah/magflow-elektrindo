import type { Dwi } from "./isi-layanan";

export interface IsiPanduan {
  slug: string;
  foto: string;
  judul: Dwi;
  ringkas: Dwi;
  menit: number;
  bagian: { t: Dwi; p?: Dwi[]; daftar?: Dwi[] }[];
  sumber?: { nama: string; url: string };
  lanjut: { teks: Dwi; href: string };
}

export const PANDUAN: IsiPanduan[] = [
  {
    slug: "tanda-trafo-perlu-diperiksa",
    foto: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    judul: ["Tujuh tanda trafo Anda perlu diperiksa", "Seven signs your transformer needs a check"],
    ringkas: ["Hal-hal yang bisa dilihat, didengar, dan dicium oleh petugas tanpa alat khusus.", "Things your staff can see, hear and smell without special tools."],
    menit: 4,
    bagian: [
      { t: ["Yang bisa diperhatikan dari jarak aman", "What to notice from a safe distance"], p: [["Kerusakan trafo hampir selalu didahului tanda, tetapi tanda itu muncul perlahan sehingga sering terlewat. Minta petugas mencatat hal berikut pada setiap pemeriksaan.", "Transformers rarely fail without warning. The trouble is that the warnings appear slowly and start to look normal. Have your staff note the following on every round."]], daftar: [
        ["Suhu minyak lebih tinggi dari biasanya pada beban yang sama", "Oil temperature higher than usual at the same load"],
        ["Dengung berubah menjadi lebih keras atau bergetar", "The hum becomes louder or starts to rattle"],
        ["Ada rembesan minyak di sambungan, katup, atau lantai", "Oil seeping at joints, valves or on the floor"],
        ["Ketinggian minyak turun dari garis normal", "Oil level below the normal mark"],
        ["Isolator kotor, retak, atau ada bekas hangus", "Bushings that are dirty, cracked or show burn marks"],
        ["Butiran pengering udara berubah warna", "Breather crystals have changed colour"],
        ["Pengaman sering bekerja tanpa sebab yang jelas", "Protection trips often for no clear reason"],
      ] },
      { t: ["Kapan harus segera bertindak", "When to act at once"], p: [["Bila terdengar letupan, tercium bau terbakar, atau minyak keluar deras, jauhkan semua orang dan ikuti prosedur darurat di tempat Anda. Jangan mendekat untuk memastikan.", "If you hear crackling, smell burning or see oil pouring out, keep everyone away and follow your site's emergency procedure. Do not go closer to check."], ["Bila pengaman trafo bekerja, jangan langsung menyalakannya kembali. Cari dulu penyebabnya, karena menyalakan trafo yang bermasalah bisa memperparah kerusakan.", "If the transformer's protection has tripped, don't simply switch it back on. Find the cause first, because energising a faulty transformer can make the damage worse."]] },
      { t: ["Apa yang dilakukan saat pemeriksaan", "What happens during a check"], p: [["Pemeriksaan biasanya dimulai dari kondisi luar, lalu contoh minyak, kemudian pengukuran saat trafo dipadamkan. Gas yang terlarut di minyak dapat menunjukkan adanya panas berlebih di dalam, jauh sebelum terlihat dari luar.", "A check usually starts with the exterior, then an oil sample, then measurements with the transformer off. Gases dissolved in the oil can reveal overheating inside, long before anything shows outside."], ["Satu hasil saja belum cukup. Yang paling berguna adalah membandingkan hasil dari waktu ke waktu, jadi simpan semua laporannya.", "One result is not enough. The real value lies in comparing results over time, so keep every report."]] },
    ],
    lanjut: { teks: ["Lihat isi trafo dalam 3D", "See inside a transformer in 3D"], href: "/di-dalam-trafo" },
  },
  {
    slug: "sebelum-listrik-dinyalakan",
    foto: "/assets/generated/img-0814ae070b6a2ae6.jpg",
    judul: ["Persiapan sebelum listrik dinyalakan", "Get these ready before switch-on"],
    ringkas: ["Daftar persiapan untuk pemilik fasilitas menjelang hari penyalaan.", "A preparation list for facility owners ahead of switch-on day."],
    menit: 4,
    bagian: [
      { t: ["Mengapa sering mundur", "Why it often slips"], p: [["Hari penyalaan jarang tertunda karena alat ujinya. Yang lebih sering terjadi adalah gambar tidak sesuai kondisi, akses terkunci, atau orang yang harus menyaksikan tidak hadir.", "Switch-on is rarely delayed by test equipment. More often the drawings don't match the site, access is locked or a required witness is missing."]] },
      { t: ["Dua minggu sebelumnya", "Two weeks before"], daftar: [
        ["Gambar terbaru sudah sama dengan yang terpasang", "The latest drawings match what is installed"],
        ["Semua pemasangan dan pembersihan selesai", "All installation and cleaning is complete"],
        ["Jadwal padam disetujui semua pihak", "All parties have agreed the outage schedule"],
        ["Nama saksi dan nomor teleponnya tercatat", "Witness names and phone numbers are recorded"],
      ] },
      { t: ["Sehari sebelumnya", "The day before"], daftar: [
        ["Area dibatasi dan rambu dipasang", "The area is closed off and signs are up"],
        ["Kunci panel dan ruang tersedia", "Panel and room keys are available"],
        ["Alat pemadam mudah dijangkau", "Fire extinguishers are within reach"],
        ["Peralatan dalam keadaan bersih dan kering", "Equipment is clean and dry"],
      ] },
      { t: ["Saat penyalaan", "On the day"], p: [["Listrik dinyalakan bertahap, dari hulu ke hilir, sambil memeriksa tegangan dan urutan fasa di setiap tahap. Beban mesin ditambahkan sedikit demi sedikit, bukan sekaligus.", "Power is switched on in stages, from the source downward, checking voltage and phase order each time. Machine load is added gradually, not all at once."], ["Tentukan satu orang yang memberi perintah. Terlalu banyak pemberi perintah adalah risiko terbesar di hari itu.", "Name one person who gives the orders. Too many voices is the biggest risk of the day."]] },
    ],
    lanjut: { teks: ["Cara kami menguji peralatan", "How we test equipment"], href: "/tc" },
  },
  {
    slug: "plts-atap-pabrik",
    foto: "/assets/generated/img-5272f6841272ec39.jpg",
    judul: ["Apakah atap pabrik Anda cocok untuk PLTS?", "Is your factory roof right for solar?"],
    ringkas: ["Lima hal yang menentukan, sebelum bicara merek panel dan harga.", "Five things that decide it, before talking about brands and prices."],
    menit: 5,
    bagian: [
      { t: ["1. Pemakaian listrik siang hari", "1. Daytime use"], p: [["Ini yang paling menentukan. Panel menghasilkan listrik di siang hari, jadi pabrik yang ramai di siang hari paling diuntungkan. Pabrik yang lebih banyak bekerja malam perlu hitungan yang lebih hati-hati.", "This matters most. Panels produce during the day, so plants that are busy in daytime gain most. A plant that mainly runs at night needs a more careful calculation."]] },
      { t: ["2. Kekuatan atap", "2. Roof strength"], p: [["Panel dan rangkanya menambah beban selama puluhan tahun. Struktur atap harus dihitung, dan atap yang sudah tua sebaiknya diganti sebelum panel dipasang.", "Panels and mounting add weight for decades. The structure has to be calculated, and an old roof is best replaced before panels go up."]] },
      { t: ["3. Bayangan", "3. Shading"], p: [["Cerobong, gedung sebelah, atau tangki air bisa menurunkan hasil. Bayangan kecil pun berpengaruh karena panel tersambung berangkaian.", "Chimneys, nearby buildings or water tanks can cut output. Even small shadows matter, because panels are wired together in strings."]] },
      { t: ["4. Aturan yang berlaku", "4. The rules"], p: [["Permen ESDM Nomor 2 Tahun 2024 mengubah hitungan PLTS atap. Bagi pelanggan baru, kelebihan listrik yang masuk ke jaringan PLN tidak lagi mengurangi tagihan, dan kapasitasnya mengikuti kuota yang tersedia.", "Energy Ministry Regulation 2 of 2024 changed the calculation. For new customers, surplus power sent to PLN no longer reduces the bill, and capacity follows the available quota."], ["Akibatnya, memasang sebesar-besarnya belum tentu paling menguntungkan. Ukuran yang pas adalah yang sebagian besar hasilnya langsung terpakai.", "As a result, the biggest system isn't always the best. The right size is one whose output you mostly use on the spot."]] },
      { t: ["5. Siapa yang merawat", "5. Who looks after it"], p: [["Debu pabrik menurunkan hasil. Pastikan ada akses aman ke atap, jadwal pembersihan, dan orang yang memantau produksinya.", "Factory dust reduces output. Make sure there is safe roof access, a cleaning schedule and someone watching the numbers."]] },
    ],
    sumber: { nama: "Permen ESDM Nomor 2 Tahun 2024", url: "https://jdih.esdm.go.id/storage/document/Permen%20ESDM%20Nomor%202%20Tahun%202024.pdf" },
    lanjut: { teks: ["Hitung perkiraan penghematan", "Estimate your savings"], href: "/kalkulator" },
  },
  {
    slug: "membaca-tagihan-listrik-pabrik",
    foto: "/assets/generated/img-c5772c64764fdec8.jpg",
    judul: ["Membaca tagihan listrik pabrik", "Reading a factory electricity bill"],
    ringkas: ["Kenali bagian tagihan yang bisa ditekan tanpa mengurangi produksi.", "Find the parts of the bill you can cut without cutting production."],
    menit: 4,
    bagian: [
      { t: ["Pemakaian siang dan malam dihitung berbeda", "Peak and off-peak differ"], p: [["Pelanggan industri dengan daya besar biasanya dikenai dua harga: waktu beban puncak di malam hari yang lebih mahal, dan di luar waktu itu. Kalau ada pekerjaan yang bisa digeser, misalnya mengisi tangki atau mendinginkan gudang, menggesernya langsung terasa di tagihan.", "Larger industrial customers usually pay two rates: a higher one in the evening peak, and a lower one the rest of the day. If a task can move, such as filling tanks or cooling a store, shifting it shows on the bill."]] },
      { t: ["Biaya daya reaktif", "Reactive power charge"], p: [["Motor, trafo, dan las menarik daya yang tidak menjadi kerja, tetapi tetap membebani jaringan. Bila terlalu besar, PLN menagihnya sebagai pemakaian kVArh.", "Motors, transformers and welders draw power that does no work but still loads the network. When it is too high, PLN bills it as kVArh."], ["Kalau baris ini muncul setiap bulan, artinya ada perbaikan yang bisa dihitung untung ruginya.", "If this line appears every month, there is an improvement worth calculating."]] },
      { t: ["Daya terpasang", "Contracted power"], p: [["Bandingkan daya terpasang dengan pemakaian tertinggi selama setahun. Daya yang terlalu besar berarti membayar lebih dari yang perlu, sedangkan yang terlalu kecil membuat pengaman sering turun.", "Compare contracted power with your highest use over a year. Too much means paying more than needed, while too little causes frequent trips."]] },
      { t: ["Mulai dari mana", "Where to start"], daftar: [
        ["Kumpulkan tagihan dua belas bulan terakhir", "Collect the last twelve monthly bills"],
        ["Tandai bulan yang melonjak dan cari kejadian di bulan itu", "Mark the spikes and find out what happened then"],
        ["Catat mesin yang menyala saat tidak ada produksi", "List machines running outside production"],
        ["Ukur pemakaian per area, bukan hanya di meter utama", "Measure by area, not only at the main meter"],
      ] },
    ],
    lanjut: { teks: ["Bicarakan kebutuhan Anda", "Talk through your needs"], href: "/kontak" },
  },
  {
    slug: "sertifikat-laik-operasi",
    foto: "/assets/generated/img-55f1d0b21cf73983.jpg",
    judul: ["Apa itu Sertifikat Laik Operasi (SLO)?", "What is an operating certificate (SLO)?"],
    ringkas: ["Bukti bahwa instalasi listrik Anda aman dioperasikan, dan cara menyiapkannya.", "Proof that your installation is safe to operate, and how to prepare for it."],
    menit: 3,
    bagian: [
      { t: ["Singkatnya", "In short"], p: [["SLO adalah pengakuan resmi bahwa instalasi tenaga listrik sudah memenuhi persyaratan dan laik dioperasikan. Undang-Undang Ketenagalistrikan mewajibkan setiap instalasi tenaga listrik yang beroperasi untuk memilikinya.", "An SLO is formal recognition that an electrical installation meets requirements and is fit to operate. Indonesia's Electricity Law requires every operating installation to have one."]] },
      { t: ["Kapan perlu diurus lagi", "When you need a new one"], p: [["SLO tidak berlaku lagi bila kapasitas atau instalasinya berubah, atau bila peralatannya direkondisi atau dipindahkan. Jadi rencanakan pengurusannya sejak awal setiap kali Anda memperluas pabrik.", "An SLO is no longer valid if the capacity or installation changes, or if equipment is reconditioned or relocated. Plan for it from the start whenever you expand."]] },
      { t: ["Dokumen yang mempercepat pemeriksaan", "What speeds up inspection"], daftar: [
        ["Gambar instalasi sesuai kondisi terakhir", "Drawings that match the current installation"],
        ["Hasil uji tahanan isolasi dan pembumian", "Insulation and earthing test results"],
        ["Daftar peralatan beserta spesifikasinya", "An equipment list with specifications"],
        ["Panel berlabel jelas dan mudah diakses", "Clearly labelled, accessible panels"],
      ] },
      { t: ["Peran kami", "Our part"], p: [["Kami menyiapkan instalasi, melakukan pengujian, dan menyusun dokumen teknisnya. Sertifikatnya diterbitkan melalui lembaga inspeksi yang berwenang, supaya penilaiannya tetap mandiri.", "We prepare the installation, run the tests and compile technical documents. The certificate is issued through an authorised inspection body, so the assessment stays independent."]] },
    ],
    sumber: { nama: "Tanya jawab SLO, Direktorat Jenderal Ketenagalistrikan", url: "https://gatrik.esdm.go.id/assets/uploads/download_index/files/81afd-faq-slo-07082024.pdf" },
    lanjut: { teks: ["Layanan instalasi listrik", "Electrical installation service"], href: "/layanan/instalasi-listrik" },
  },
  {
    slug: "menyusun-jadwal-perawatan",
    foto: "/assets/generated/img-32ae3cdc287f6d2e.jpg",
    judul: ["Menyusun jadwal perawatan yang benar-benar dijalankan", "A maintenance schedule people actually follow"],
    ringkas: ["Mulai dari peralatan yang paling merugikan bila rusak.", "Start with the equipment that would hurt most if it failed."],
    menit: 3,
    bagian: [
      { t: ["Mulai dari peralatan terpenting", "Don't start with everything"], p: [["Jadwal yang terlalu lengkap biasanya berhenti di bulan ketiga. Mulailah dengan pertanyaan sederhana: kalau alat ini mati sekarang, apa yang ikut berhenti?", "A schedule that covers everything usually stops by month three. Begin with a simple question: if this failed right now, what else would stop?"]] },
      { t: ["Tiga kelompok sudah cukup", "Three groups are enough"], daftar: [
        ["Utama: bila rusak, seluruh fasilitas berhenti. Periksa paling sering dan siapkan suku cadang.", "Critical: failure stops the whole site. Check most often and keep spares."],
        ["Penting: bila rusak, sebagian produksi terganggu. Jadwalkan bersama henti produksi.", "Important: failure disrupts part of production. Align with planned stops."],
        ["Pendukung: ada cadangannya. Cukup diperiksa saat ada kesempatan.", "Supporting: there is a backup. Check when convenient."],
      ] },
      { t: ["Catat, lalu bandingkan", "Record, then compare"], p: [["Angka hari ini belum banyak berarti. Angka yang sama selama dua tahun akan menunjukkan arah. Simpan suhu, hasil ukur, dan foto di satu tempat yang bisa dibuka semua petugas.", "Today's number means little. The same number over two years shows a trend. Keep temperatures, readings and photos in one place all staff can open."]] },
      { t: ["Tetapkan pemilik", "Give it an owner"], p: [["Setiap kegiatan perlu satu nama, satu tanggal, dan satu tempat melapor. Tanpa penanggung jawab yang jelas, jadwal sulit berjalan konsisten.", "Each task needs one name, one date and one place to report. Without a clear owner, a schedule rarely holds."]] },
    ],
    lanjut: { teks: ["Layanan pemeliharaan", "Maintenance service"], href: "/layanan/pemeliharaan" },
  },
];
