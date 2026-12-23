import type { Mode3D } from "./data3d";

/** Teks dua bahasa: [Indonesia, Inggris]. */
export type Dwi = [string, string];
type Butir = { t: Dwi; d: Dwi };

export interface IsiLayanan {
  slug: string;
  foto: string;
  kartu: string;
  nama: Dwi;
  judul: Dwi;
  ringkas: Dwi;
  /** Nama layanan yang tercatat di prospek. */
  prospek: string;
  mode: Mode3D;
  bab: Butir[];
  cocok: Dwi[];
  lingkup: Butir[];
  langkah: Butir[];
  proyek: string[];
  tanya: Butir[];
}

export const LAYANAN: IsiLayanan[] = [
  {
    slug: "gardu-induk",
    foto: "/assets/judul/gardu-induk.jpg",
    kartu: "/assets/generated/img-13f06096ee3641a2.jpg",
    nama: ["Gardu induk", "Substations"],
    judul: ["Gardu induk, dibangun tuntas sampai beroperasi.", "Substations, from bare ground to switch-on."],
    ringkas: ["Pembangunan dan perluasan gardu 70 sampai 500 kV, ditangani satu tim dari perencanaan hingga serah terima.", "Building and extending 70 to 500 kV substations for PLN and industrial estates."],
    prospek: "Gardu Induk",
    mode: "gardu",
    bab: [
      { t: ["Trafo, inti sebuah gardu", "The transformer, core of the substation"], d: ["Menurunkan tegangan tinggi supaya bisa dipakai kota dan pabrik. Pemasangannya butuh pondasi, alat angkat, dan perhitungan yang tepat.", "Steps high voltage down for cities and factories. Installing one takes sound foundations, lifting gear and careful planning."] },
      { t: ["Pemutus, pengaman utama", "The breaker, its safeguard"], d: ["Saat terjadi gangguan, bagian ini memutus listrik sebelum merusak peralatan lain.", "When something goes wrong, this cuts the power before other equipment is damaged."] },
      { t: ["Terhubung sebagai satu sistem", "All of it connected"], d: ["Struktur baja, kabel, pembumian, dan panel kendali dirangkai menjadi satu gardu yang siap diuji.", "Steelwork, cables, earthing and control panels come together as one substation, ready for testing."] },
    ],
    cocok: [
      ["Kawasan industri yang membutuhkan daya besar dari jaringan tegangan tinggi", "Industrial estates that need large amounts of power from the high-voltage grid"],
      ["Gardu yang perlu ditambah jalur atau trafo baru", "Substations that need another bay or transformer"],
      ["Kontraktor utama yang mencari pelaksana lapangan untuk paket gardu", "Main contractors looking for a field team for a substation package"],
    ],
    lingkup: [
      { t: ["Pemasangan peralatan utama", "Main equipment"], d: ["Trafo, pemutus, pemisah, dan struktur penyangganya.", "Transformers, breakers, disconnectors and their support structures."] },
      { t: ["Jaringan pembumian", "Earthing grid"], d: ["Jalur aman bagi arus gangguan agar orang dan peralatan terlindungi.", "A safe path for fault current, protecting people and equipment."] },
      { t: ["Panel dan pengkabelan", "Panels and cabling"], d: ["Panel kendali dan proteksi beserta kabel penghubungnya.", "Control and protection panels with all connecting cables."] },
      { t: ["Pengujian sampai penyalaan", "Testing to switch-on"], d: ["Setiap peralatan diuji, lalu dinyalakan bertahap bersama pemilik aset.", "Each item is tested, then energised step by step with the asset owner."] },
    ],
    langkah: [
      { t: ["Tinjau lokasi", "Site visit"], d: ["Melihat lahan, akses alat berat, dan titik sambung.", "We look at the land, heavy-equipment access and connection point."] },
      { t: ["Rencana dan penawaran", "Plan and quotation"], d: ["Gambar, jadwal, dan biaya disepakati lebih dulu.", "Drawings, schedule and cost are agreed first."] },
      { t: ["Pemasangan", "Installation"], d: ["Progres harian bisa Anda lihat di Portal Klien.", "Follow daily progress in the Client Portal."] },
      { t: ["Uji dan serah terima", "Test and handover"], d: ["Pengujian disaksikan bersama, dokumen lengkap diserahkan.", "Witnessed tests and a complete set of documents."] },
    ],
    proyek: ["tanjung-sauh", "deltamas", "abb-grounding"],
    tanya: [
      { t: ["Apakah bisa mengerjakan sebagian paket saja?", "Can you take on only part of the package?"], d: ["Bisa. Kami terbiasa mengerjakan bagian tertentu, misalnya pembumian, pemasangan peralatan, atau pengujian, bersama kontraktor utama.", "Yes. We often handle a specific part, such as earthing, equipment installation or testing, alongside a main contractor."] },
      { t: ["Bagaimana kalau gardu harus tetap beroperasi?", "What if the substation has to stay in service?"], d: ["Pekerjaan dibagi menurut jadwal padam yang disepakati, sehingga hanya bagian yang dikerjakan yang dimatikan.", "Work is split around agreed outage windows, so only the section being worked on is switched off."] },
      { t: ["Data apa yang perlu disiapkan?", "What information should we prepare?"], d: ["Lokasi, kebutuhan daya, dan gambar satu garis bila ada. Kalau belum ada, kami mulai dari tinjauan lokasi.", "The location, the power you need and a single-line diagram if you have one. If not, we start with a site visit."] },
    ],
  },
  {
    slug: "instalasi-listrik",
    foto: "/assets/judul/instalasi-listrik.jpg",
    kartu: "/assets/generated/img-c5772c64764fdec8.jpg",
    nama: ["Instalasi listrik", "Electrical installation"],
    judul: ["Instalasi listrik yang menjaga produksi tetap berjalan.", "Neat installations that are safe and easy to maintain."],
    ringkas: ["Panel, kabel, dan sistem kelistrikan untuk pabrik, gedung, dan fasilitas industri. Rapi, aman, dan mudah dirawat.", "Panels, cabling and power systems for factories, buildings and industrial sites."],
    prospek: "Instalasi",
    mode: "relay",
    bab: [
      { t: ["Panel sebagai pusat pembagi", "The panel shares out the power"], d: ["Listrik masuk ke sini, dibagi ke setiap mesin dan ruangan, dan dijaga agar tidak kelebihan beban.", "Power arrives here, is shared between machines and rooms, and is guarded against overload."] },
      { t: ["Setiap jalur diperiksa", "Every circuit is checked"], d: ["Sambungan, urutan kabel, dan pengamannya diuji sebelum panel ditutup.", "Joints, wiring order and protection are tested before the panel is closed."] },
      { t: ["Siap beroperasi, mudah dirawat", "Ready to run, easy to maintain"], d: ["Setiap kabel berlabel dan gambar akhir diserahkan, sehingga teknisi Anda dapat merawatnya dengan cepat.", "Cables are labelled and final drawings handed over, so your technicians know every circuit."] },
    ],
    cocok: [
      ["Pabrik baru atau pabrik yang menambah lini produksi", "New factories, or plants adding a production line"],
      ["Gedung dengan panel lama atau pengaman yang sering bekerja", "Buildings with ageing panels or frequent trips"],
      ["Penarikan kabel tegangan menengah antar gedung", "Medium-voltage cable runs between buildings"],
    ],
    lingkup: [
      { t: ["Panel distribusi", "Distribution panels"], d: ["Panel tegangan menengah dan rendah, termasuk penggantian panel lama.", "Medium and low-voltage panels, including replacing old ones."] },
      { t: ["Kabel daya", "Power cables"], d: ["Penarikan, penyambungan, dan pemasangan ujung kabel, di atas maupun di dalam tanah.", "Pulling, jointing and terminating cables, above or below ground."] },
      { t: ["Jalur bus duct", "Bus duct"], d: ["Jalur hantaran untuk arus besar di area pabrik.", "High-current distribution routes inside the plant."] },
      { t: ["Pembumian dan penangkal petir", "Earthing and lightning protection"], d: ["Melindungi orang, mesin, dan perangkat elektronik.", "Protects people, machines and electronics."] },
    ],
    langkah: [
      { t: ["Data beban", "Load data"], d: ["Mencatat mesin, jam kerja, dan rencana penambahan.", "We list machines, working hours and planned expansion."] },
      { t: ["Gambar dan bahan", "Drawings and materials"], d: ["Anda menyetujui gambar dan daftar bahan sebelum kami membeli.", "You approve drawings and the materials list before we buy."] },
      { t: ["Pemasangan", "Installation"], d: ["Disusun mengikuti jam operasi agar produksi tidak terganggu.", "Planned around operating hours to protect production."] },
      { t: ["Uji dan penyalaan", "Test and switch-on"], d: ["Hasil uji dan gambar akhir diserahkan.", "Test results and final drawings are handed over."] },
    ],
    proyek: ["krakatau-steel", "schneider-20kv", "abb-grounding"],
    tanya: [
      { t: ["Apakah produksi harus berhenti?", "Does production have to stop?"], d: ["Sebagian besar persiapan bisa dilakukan saat pabrik berjalan. Pemindahan akhir biasanya dijadwalkan di hari libur atau saat henti produksi.", "Most preparation can happen while the plant runs. The final changeover is usually scheduled for a holiday or planned stop."] },
      { t: ["Bisa memakai panel yang sudah kami beli?", "Can you use panels we already bought?"], d: ["Bisa. Kami periksa dulu kecocokannya dengan kebutuhan beban dan pengamannya.", "Yes. We first check that they suit your load and protection needs."] },
      { t: ["Apakah dibantu urusan sertifikat laik operasi?", "Do you help with the operating certificate?"], d: ["Kami menyiapkan instalasi, hasil uji, dan dokumen teknisnya. Sertifikat laik operasi diterbitkan melalui lembaga inspeksi yang berwenang.", "We prepare the installation, test results and technical documents. The certificate itself is issued through an authorised inspection body."] },
    ],
  },
  {
    slug: "plts",
    foto: "/assets/judul/kalkulator.jpg",
    kartu: "/assets/generated/img-5272f6841272ec39.jpg",
    nama: ["Tenaga surya (PLTS)", "Solar power"],
    judul: ["Tekan biaya listrik dari atap pabrik Anda.", "Cut energy costs from your factory roof."],
    ringkas: ["PLTS atap, terapung, dan hibrida dengan genset. Dirancang sesuai pola pemakaian Anda, dirawat setelah beroperasi.", "Rooftop, floating and diesel-hybrid solar, from planning to maintenance."],
    prospek: "PLTS",
    mode: "plts",
    bab: [
      { t: ["Listrik dari atap Anda", "Sunlight becomes electricity"], d: ["Panel berproduksi sepanjang siang, tepat saat kebutuhan listrik pabrik paling tinggi.", "Panels work silently through the day, just when factory machines are busiest."] },
      { t: ["Siap dipakai mesin Anda", "Converted for use"], d: ["Inverter menyelaraskan listrik dari panel dengan jaringan di fasilitas Anda.", "Inverters turn panel output into the same kind of power your machines use."] },
      { t: ["Langsung ke fasilitas Anda", "Straight to your facility"], d: ["Listrik matahari dipakai lebih dulu, dan sisanya tetap diambil dari jaringan.", "Solar power is used first, and the rest still comes from the grid."] },
    ],
    cocok: [
      ["Pabrik dan gudang beratap luas dengan pemakaian listrik siang hari", "Factories and warehouses with large roofs and daytime use"],
      ["Lokasi terpencil yang masih bergantung pada genset", "Remote sites that still depend on diesel generators"],
      ["Pemilik PLTS yang produksinya menurun dan perlu diperiksa", "Solar owners whose output has dropped and needs checking"],
    ],
    lingkup: [
      { t: ["Survei atap dan bayangan", "Roof and shading survey"], d: ["Kekuatan atap, arah, dan bayangan dicek sebelum menghitung.", "Roof strength, orientation and shading are checked before any numbers."] },
      { t: ["Pemasangan", "Installation"], d: ["Rangka, panel, inverter, dan sambungan ke panel listrik.", "Mounting, panels, inverters and connection to your switchboard."] },
      { t: ["Pemantauan produksi", "Output monitoring"], d: ["Hasil harian bisa dipantau, jadi penurunan cepat terlihat.", "Daily output is visible, so a drop is spotted quickly."] },
      { t: ["Perawatan", "Maintenance"], d: ["Pembersihan, pemeriksaan panas, dan pengukuran kinerja panel.", "Cleaning, thermal checks and panel performance measurements."] },
    ],
    langkah: [
      { t: ["Hitung perkiraan", "Estimate"], d: ["Mulai dari kalkulator di situs ini.", "Start with the calculator on this site."] },
      { t: ["Survei atap", "Roof survey"], d: ["Kami cek kondisi nyata dan pola pemakaian listrik.", "We check actual conditions and how you use power."] },
      { t: ["Desain dan izin", "Design and permits"], d: ["Kapasitas disesuaikan dengan kebutuhan dan kuota yang tersedia.", "Capacity is matched to your needs and the available quota."] },
      { t: ["Pasang dan rawat", "Install and maintain"], d: ["Dipasang, diuji, lalu dipantau.", "Installed, tested and then monitored."] },
    ],
    proyek: ["cirata", "indofood", "pertamina-ep"],
    tanya: [
      { t: ["Apakah kelebihan listrik bisa mengurangi tagihan?", "Does surplus power reduce the bill?"], d: ["Menurut Permen ESDM Nomor 2 Tahun 2024, kelebihan listrik PLTS atap yang masuk ke jaringan PLN tidak lagi dihitung sebagai pengurang tagihan bagi pelanggan baru. Karena itu kapasitas sebaiknya mengikuti pemakaian siang hari.", "Under Energy Ministry Regulation 2 of 2024, surplus rooftop solar sent to PLN no longer reduces the bill for new customers. That is why capacity should follow your daytime use."] },
      { t: ["Apakah tetap menyala saat PLN padam?", "Does it run when the grid is down?"], d: ["PLTS yang tersambung ke jaringan otomatis berhenti saat PLN padam demi keselamatan petugas. Agar tetap menyala dibutuhkan baterai atau gabungan dengan genset.", "Grid-connected solar stops automatically in an outage to keep line workers safe. Staying on requires batteries or a generator hybrid."] },
      { t: ["Bagaimana kalau mendung atau hujan?", "What about cloudy or rainy days?"], d: ["Panel tetap menghasilkan listrik, hanya lebih sedikit. Kekurangannya otomatis diambil dari jaringan.", "Panels still produce power, just less. The shortfall comes from the grid automatically."] },
    ],
  },
  {
    slug: "pemeliharaan",
    foto: "/assets/judul/pemeliharaan.jpg",
    kartu: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    nama: ["Pemeliharaan", "Maintenance"],
    judul: ["Cegah gangguan sebelum menghentikan produksi.", "Care costs less than a sudden outage."],
    ringkas: ["Perawatan berkala dan perbaikan besar untuk trafo, panel, proteksi, dan PLTS, dengan jadwal yang mengikuti operasi Anda.", "Scheduled care and major repairs for transformers, panels, protection and solar."],
    prospek: "Pemeliharaan",
    mode: "trafo",
    bab: [
      { t: ["Kondisi luar belum cukup", "Outside checks are not enough"], d: ["Banyak gangguan trafo tidak tampak dari luar. Pengukuran memberi gambaran kondisi yang sebenarnya.", "Many transformer problems can't be seen from outside, so looking is not enough."] },
      { t: ["Bagian dalam yang menentukan", "What matters is inside"], d: ["Inti dan kumparan tembaga bekerja terus-menerus. Kondisinya kami nilai lewat pengukuran.", "The core and copper windings work without rest. Measurements reveal their condition."] },
      { t: ["Minyak menunjukkan kondisi trafo", "The oil tells a story"], d: ["Analisis minyak mengungkap panas berlebih atau kelembapan sebelum berkembang menjadi kerusakan.", "An oil sample can show overheating or moisture before it becomes damage."] },
      { t: ["Kembali beroperasi", "Back in service"], d: ["Setelah diperbaiki dan diuji ulang, trafo dinyalakan lagi dengan catatan kondisi yang baru.", "Once repaired and retested, it returns to service with a fresh condition record."] },
    ],
    cocok: [
      ["Fasilitas dengan kerugian besar bila listrik padam", "Sites where an outage is costly"],
      ["Trafo atau panel yang sudah lama tidak diperiksa", "Transformers or panels that haven't been checked in a long time"],
      ["Perusahaan yang ingin jadwal perawatan tetap dalam satu kontrak", "Companies that want a fixed maintenance schedule in one contract"],
    ],
    lingkup: [
      { t: ["Pemeriksaan rutin", "Routine checks"], d: ["Kondisi fisik, suhu, sambungan, dan kebersihan peralatan.", "Physical condition, temperature, joints and cleanliness."] },
      { t: ["Minyak trafo", "Transformer oil"], d: ["Pengambilan contoh, penyaringan, dan penambahan minyak.", "Sampling, filtering and topping up."] },
      { t: ["Uji pengaman", "Protection checks"], d: ["Memastikan pemutus tetap bekerja saat benar-benar dibutuhkan.", "Making sure breakers still act when it counts."] },
      { t: ["Perbaikan besar", "Major overhaul"], d: ["Pembukaan trafo, penggantian paking, dan pengujian ulang.", "Opening the transformer, replacing gaskets and retesting."] },
    ],
    langkah: [
      { t: ["Periksa kondisi", "Check condition"], d: ["Kami catat semua peralatan dan keadaannya.", "We record all equipment and its state."] },
      { t: ["Susun prioritas", "Set priorities"], d: ["Yang paling berisiko dikerjakan lebih dulu.", "The riskiest items come first."] },
      { t: ["Kerjakan terjadwal", "Work to schedule"], d: ["Mengikuti jendela padam yang Anda tentukan.", "Inside the outage windows you choose."] },
      { t: ["Pantau perubahan", "Track changes"], d: ["Riwayat aset tersimpan di Portal Klien.", "Asset history is kept in the Client Portal."] },
    ],
    proyek: ["unilever-trafo", "bekaert", "pln-upt-jabar"],
    tanya: [
      { t: ["Seberapa sering harus diperiksa?", "How often should it be checked?"], d: ["Tergantung umur, beban, dan pentingnya peralatan. Setelah pemeriksaan awal, kami usulkan jadwal yang sesuai, bukan jadwal seragam.", "It depends on age, load and how critical the equipment is. After a first check we propose a schedule that fits, not a generic one."] },
      { t: ["Apakah listrik harus dimatikan?", "Does the power have to be off?"], d: ["Sebagian pemeriksaan bisa dilakukan saat menyala. Pengujian tertentu tetap perlu padam, dan jadwalnya disepakati lebih dulu.", "Some checks can be done live. Certain tests need an outage, which is agreed in advance."] },
      { t: ["Bisa merawat peralatan yang bukan kami beli dari Magflow?", "Can you maintain equipment you didn't install?"], d: ["Bisa. Kami mulai dengan pemeriksaan awal agar riwayatnya tercatat dengan benar.", "Yes. We begin with a first inspection so its history is recorded properly."] },
    ],
  },
  {
    slug: "otomasi-gardu",
    foto: "/assets/judul/otomasi-gardu.jpg",
    kartu: "/assets/generated/img-347402af3b67d3ea.jpg",
    nama: ["Otomasi gardu", "Substation automation"],
    judul: ["Kendali penuh atas gardu, dari satu layar.", "See your substation from one screen."],
    ringkas: ["Pemantauan dan kendali jarak jauh, agar gangguan diketahui dan ditangani lebih cepat.", "Remote monitoring and control, so faults are noticed and handled quickly."],
    prospek: "Otomasi",
    mode: "gardu",
    bab: [
      { t: ["Data peralatan, setiap saat", "Equipment data, at all times"], d: ["Suhu, arus, dan posisi peralatan terpantau terus tanpa menunggu pemeriksaan keliling.", "Temperature, current and switch positions are read constantly, without waiting for a patrol."] },
      { t: ["Gangguan langsung terdeteksi", "Faults show up at once"], d: ["Saat pemutus bekerja, petugas tahu bagian mana dan pukul berapa.", "When a breaker trips, operators know which one and exactly when."] },
      { t: ["Semua dari ruang kendali", "All from the control room"], d: ["Beberapa gardu bisa diawasi bersama dari satu tempat.", "Several substations can be supervised from one place."] },
    ],
    cocok: [
      ["Gardu yang masih dicatat manual", "Substations still logged by hand"],
      ["Pemilik beberapa gardu di lokasi berbeda", "Owners of several sites in different places"],
      ["Sistem lama yang suku cadangnya sulit dicari", "Older systems with hard-to-find spares"],
    ],
    lingkup: [
      { t: ["Pengumpul data", "Data collection"], d: ["Perangkat yang membaca kondisi peralatan di lapangan.", "Devices that read equipment status on site."] },
      { t: ["Jaringan komunikasi", "Communications"], d: ["Jalur data dari peralatan ke ruang kendali.", "Data links from equipment to the control room."] },
      { t: ["Layar pemantauan", "Monitoring screens"], d: ["Tampilan yang mudah dibaca petugas jaga.", "Displays that operators can read easily."] },
      { t: ["Uji titik demi titik", "Point-by-point testing"], d: ["Setiap sinyal dicocokkan antara lapangan dan layar.", "Every signal is matched between site and screen."] },
    ],
    langkah: [
      { t: ["Data peralatan", "Equipment list"], d: ["Apa yang sudah ada dan apa yang bisa dipakai lagi.", "What exists and what can be reused."] },
      { t: ["Rancangan sinyal", "Signal design"], d: ["Menentukan kondisi yang perlu dipantau.", "Deciding what needs monitoring."] },
      { t: ["Pasang dan sambung", "Install and connect"], d: ["Dikerjakan bertahap tanpa mematikan seluruh gardu.", "Done in stages without shutting everything down."] },
      { t: ["Uji dan pelatihan", "Test and training"], d: ["Petugas Anda dilatih memakai sistemnya.", "Your operators learn to use the system."] },
    ],
    proyek: ["scada-jabar", "pln-upt-jabar", "payakumbuh"],
    tanya: [
      { t: ["Apakah semua peralatan lama harus diganti?", "Do we have to replace all old equipment?"], d: ["Tidak selalu. Sering kali cukup menambahkan perangkat pembaca pada peralatan yang masih baik.", "Not always. Often it is enough to add monitoring devices to equipment that is still sound."] },
      { t: ["Bagaimana kalau jaringan datanya putus?", "What if the data link fails?"], d: ["Proteksi di gardu tetap bekerja sendiri. Yang terputus hanya pemantauan jarak jauhnya.", "Protection at the site keeps working by itself. Only remote monitoring is interrupted."] },
      { t: ["Bisa dimulai dari satu gardu dulu?", "Can we start with one site?"], d: ["Bisa, dan itu cara yang baik untuk menilai manfaatnya sebelum diperluas.", "Yes, and it is a good way to judge the benefit before expanding."] },
    ],
  },
];

export const KISAH_UJI: Butir[] = [
  { t: ["Perlindungan yang selalu aktif", "Protection that is always active"], d: ["Panel proteksi mengawasi arus listrik setiap saat dan memutusnya begitu terjadi gangguan.", "This panel watches the power every moment and cuts it as soon as something is wrong."] },
  { t: ["Simulasi gangguan yang terkendali", "A controlled fault simulation"], d: ["Alat uji menyimulasikan kondisi gangguan dengan arus kecil, sehingga peralatan Anda tetap aman.", "Test equipment sends a small current that imitates a real fault, without risk to your equipment."] },
  { t: ["Terbukti memutus tepat waktu", "Proven to trip on time"], d: ["Waktu kerjanya diukur dan dicatat. Setiap penyimpangan diperbaiki sebelum listrik dinyalakan.", "Reaction time is recorded. If it is slow, we fix it before the power goes on."] },
];

export const KISAH_TRAFO: Butir[] = [
  { t: ["Aset yang bekerja tanpa henti", "An asset that works nonstop"], d: ["Hampir semua listrik di fasilitas Anda melewati trafo. Perangkat ini beroperasi siang dan malam selama belasan tahun.", "Almost all the electricity you use passes through one. It works day and night, often for years without being opened."] },
  { t: ["Dua kumparan, satu inti besi", "Two windings, one iron core"], d: ["Kumparan luar dan dalam tidak saling menyentuh. Listrik berpindah lewat medan magnet di inti besi, dan jumlah lilitan menentukan tegangannya.", "The inner and outer windings never touch. Power crosses through the magnetic field in the core, and the number of turns sets the voltage."] },
  { t: ["Pendinginan yang terus bersirkulasi", "Oil that keeps moving"], d: ["Minyak panas naik, mendingin di sirip samping, lalu turun lagi. Minyak yang sama juga mencegah listrik melompat di dalam.", "Hot oil rises, cools in the side fins and sinks again. The same oil also keeps electricity from jumping inside."] },
  { t: ["Lindungi investasi Anda", "Care for it before it fails"], d: ["Biaya pemeriksaan jauh lebih kecil daripada biaya penggantian trafo dan produksi yang terhenti.", "Checking a transformer costs far less than waiting for a replacement."] },
];

export const FOTO_3D: Record<Mode3D, string> = {
  gardu: "/assets/generated/img-13f06096ee3641a2.jpg",
  relay: "/assets/generated/img-c5772c64764fdec8.jpg",
  plts: "/assets/generated/img-69238ca7f2343e93.jpg",
  trafo: "/assets/generated/img-95ea868c93ba0fbe.jpg",
};

export interface IsiSektor {
  id: string;
  foto: string;
  nama: Dwi;
  tantangan: Dwi;
  bantuan: Dwi[];
  proyek: string[];
  layanan: string;
}

export const SEKTOR: IsiSektor[] = [
  {
    id: "manufaktur",
    foto: "/assets/judul/sektor-manufaktur.jpg",
    nama: ["Manufaktur & kawasan industri", "Manufacturing & industrial estates"],
    tantangan: ["Satu jam listrik padam bisa menghentikan seluruh lini produksi.", "One hour without power can stop an entire production line."],
    bantuan: [["Panel dan kabel untuk lini baru", "Panels and cabling for new lines"], ["Perawatan trafo mengikuti jadwal henti produksi", "Transformer care timed to planned stops"], ["PLTS atap untuk menekan biaya listrik", "Rooftop solar to bring down power costs"]],
    proyek: ["unilever-trafo", "indofood", "krakatau-steel"],
    layanan: "instalasi-listrik",
  },
  {
    id: "utilitas",
    foto: "/assets/generated/img-e58d3287bac51485.jpg",
    nama: ["PLN & jaringan listrik", "PLN & the power grid"],
    tantangan: ["Gardu melayani banyak orang, jadi waktu padam sangat terbatas.", "Substations serve many people, so outage time is very limited."],
    bantuan: [["Pengujian dalam jendela padam yang ketat", "Testing inside tight outage windows"], ["Penambahan jalur dan trafo gardu", "New bays and transformers"], ["Pembaruan sistem pemantauan", "Monitoring system upgrades"]],
    proyek: ["pln-upt-jabar", "scada-jabar", "payakumbuh"],
    layanan: "gardu-induk",
  },
  {
    id: "energi-surya",
    foto: "/assets/generated/img-69238ca7f2343e93.jpg",
    nama: ["Pembangkit & tenaga surya", "Generation & solar"],
    tantangan: ["Panel yang kotor atau rusak menurunkan produksi energi tanpa disadari.", "Dirty or damaged panels cut output without being obvious from afar."],
    bantuan: [["Pemeriksaan panas dan kinerja panel", "Thermal and performance checks"], ["Pemasangan PLTS atap dan terapung", "Rooftop and floating installation"], ["Sambungan ke jaringan", "Grid connection"]],
    proyek: ["cirata", "indofood"],
    layanan: "plts",
  },
  {
    id: "migas",
    foto: "/assets/generated/img-2d5e8b343abf1b48.jpg",
    nama: ["Minyak, gas & lokasi terpencil", "Oil, gas & remote sites"],
    tantangan: ["Lokasi jauh dari jaringan, dengan biaya bahan bakar yang tinggi.", "Far from the grid, dependent on generators and fuel deliveries."],
    bantuan: [["Gabungan surya, baterai, dan genset", "Solar, battery and generator hybrids"], ["Pekerjaan dengan izin kerja dan aturan keselamatan ketat", "Work under strict permits and safety rules"], ["Perawatan yang direncanakan sekali jalan", "Maintenance planned into single trips"]],
    proyek: ["pertamina-ep"],
    layanan: "plts",
  },
];

export const TANYA_JAWAB: { judul: Dwi; isi: Butir[] }[] = [
  {
    judul: ["Memulai pekerjaan", "Getting started"],
    isi: [
      { t: ["Bagaimana cara meminta penawaran?", "How do I ask for a quotation?"], d: ["Isi formulir di halaman Kontak atau kirim pesan WhatsApp. Sebutkan lokasi, jenis pekerjaan, dan kapan dibutuhkan. Foto lokasi atau gambar lama sangat membantu.", "Fill in the form on the Contact page or send a WhatsApp message. Tell us the location, type of work and when you need it. Site photos or old drawings help a lot."] },
      { t: ["Apakah konsultasi awal berbayar?", "Is the first consultation paid?"], d: ["Tidak. Pembicaraan awal gratis. Kalau perlu survei ke lokasi yang jauh, biayanya disampaikan lebih dulu sebelum tim berangkat.", "No. The first discussion is free. If a survey at a distant site is needed, we tell you the cost before anyone travels."] },
      { t: ["Mengapa harganya tidak tercantum di situs?", "Why aren't prices listed?"], d: ["Biaya bergantung pada daya, jarak, kondisi peralatan, dan waktu padam yang tersedia. Dua pabrik dengan luas sama bisa berbeda jauh kebutuhannya.", "Cost depends on power, distance, equipment condition and available outage time. Two factories of the same size can need very different work."] },
      { t: ["Apakah menerima pekerjaan kecil?", "Do you take small jobs?"], d: ["Ya. Kami mengerjakan panel pabrik dan PLTS atap, bukan hanya gardu besar.", "Yes. We work on factory panels and rooftop solar, not only large substations."] },
    ],
  },
  {
    judul: ["Selama pekerjaan", "During the work"],
    isi: [
      { t: ["Bagaimana saya memantau progres?", "How do I follow progress?"], d: ["Lewat Portal Klien. Anda bisa melihat jadwal, laporan harian, foto lapangan, dokumen, dan tagihan proyek Anda.", "Through the Client Portal. You can see the schedule, daily reports, site photos, documents and invoices for your project."] },
      { t: ["Apakah listrik harus padam selama pengerjaan?", "Does the power have to be off throughout?"], d: ["Tidak selalu. Kami pisahkan pekerjaan yang bisa dilakukan saat menyala dan yang harus padam, lalu menyepakati jadwalnya dengan Anda.", "Not always. We separate the work that can be done live from what needs an outage, then agree the schedule with you."] },
      { t: ["Siapa yang bertanggung jawab atas keselamatan?", "Who is responsible for safety?"], d: ["Tim kami bekerja dengan izin kerja, pemeriksaan bahaya sebelum mulai, dan pengamanan agar listrik tidak menyala kembali tanpa sengaja. Aturan di lokasi Anda juga kami ikuti.", "Our team works with permits, hazard checks before starting and lockout measures so power can't come back by accident. We also follow your site's own rules."] },
      { t: ["Apakah bekerja di luar Jawa?", "Do you work outside Java?"], d: ["Ya. Proyek kami tersebar di beberapa pulau, antara lain Sumatera, Kepulauan Riau, dan Kalimantan.", "Yes. Our projects span several islands, including Sumatra, the Riau Islands and Kalimantan."] },
    ],
  },
  {
    judul: ["Setelah selesai", "After completion"],
    isi: [
      { t: ["Dokumen apa yang saya terima?", "What documents do I receive?"], d: ["Laporan hasil uji, berita acara serah terima, dan gambar akhir sesuai lingkup pekerjaan. Salinannya tersimpan di Portal Klien.", "Test reports, a handover record and final drawings according to the scope. Copies stay in the Client Portal."] },
      { t: ["Bagaimana dengan garansi?", "What about warranty?"], d: ["Lingkup dan masa garansi ditulis jelas di penawaran dan kontrak, karena berbeda menurut jenis pekerjaan dan peralatannya.", "Coverage and duration are written clearly in the quotation and contract, as they vary by type of work and equipment."] },
      { t: ["Bagaimana melaporkan kendala setelah serah terima?", "Where do I report a problem after handover?"], d: ["Buat laporan di Portal Klien supaya tercatat dan bisa dipantau, atau hubungi kami lewat WhatsApp bila mendesak.", "Raise a ticket in the Client Portal so it is recorded and tracked, or contact us on WhatsApp if it is urgent."] },
      { t: ["Apakah bisa lanjut kontrak perawatan?", "Can we continue with a maintenance contract?"], d: ["Bisa. Data dari pekerjaan sebelumnya menjadi dasar program perawatannya.", "Yes. Data from the completed work becomes the starting point, so nothing begins from zero."] },
    ],
  },
];
