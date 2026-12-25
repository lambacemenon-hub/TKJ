export type PklRosterPdfRow = {
  studentName: string;
  gender: string;
  className: string;
  partnerName: string;
  schoolMentorName: string;
};

export type PklRosterPdfLogos = {
  province: string | null;
  school: string | null;
};

async function loadLogoAsPng(src: string): Promise<string> {
  const response = await fetch(src);
  if (!response.ok) {
    throw new Error("Logo kop gagal dimuat untuk PDF.");
  }

  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) {
    throw new Error("Berkas logo kop bukan gambar yang valid.");
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Logo kop tidak dapat diproses untuk PDF.");
    }

    context.drawImage(image, 0, 0);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function downloadPklRosterPdf(
  rows: PklRosterPdfRow[],
  logos: PklRosterPdfLogos,
) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const pdf = new jsPDF({ orientation: "landscape" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const [provinceLogo, schoolLogo] = await Promise.all([
    logos.province ? loadLogoAsPng(logos.province) : null,
    logos.school ? loadLogoAsPng(logos.school) : null,
  ]);

  if (provinceLogo) pdf.addImage(provinceLogo, "PNG", 14, 8, 21, 21);
  if (schoolLogo) pdf.addImage(schoolLogo, "PNG", pageWidth - 37, 8, 21, 21);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);
  pdf.text("PEMERINTAH SULAWESI TENGGARA", pageWidth / 2, 13, {
    align: "center",
  });
  pdf.text("DINAS PENDIDIKAN DAN KEBUDAYAAN", pageWidth / 2, 19, {
    align: "center",
  });
  pdf.setFontSize(13);
  pdf.text(
    "SEKOLAH MENENGAH KEJURUAN (SMK) NEGERI 2 KOLAKA",
    pageWidth / 2,
    26,
    { align: "center" },
  );
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text(
    "Jln. Poros Kolaka - Pomalaa KM. 16 Kec. Baula Kab. Kolaka Provinsi SULTRA",
    pageWidth / 2,
    32,
    { align: "center" },
  );
  pdf.text(
    "E-mail: smknsatubaula@yahoo.co.id  HP. 085338143249",
    pageWidth / 2,
    36,
    { align: "center" },
  );
  pdf.text(
    "Website: www.smkn1baula.sch.id  Server: sisfo.smkn1baula.sch.id",
    pageWidth / 2,
    40,
    { align: "center" },
  );
  pdf.setLineWidth(0.7);
  pdf.line(14, 45, pageWidth - 14, 45);
  pdf.setLineWidth(0.25);
  pdf.line(14, 46.5, pageWidth - 14, 46.5);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.text("DAFTAR SISWA PRAKTIK KERJA LAPANGAN", pageWidth / 2, 53, {
    align: "center",
  });
  autoTable(pdf, {
    startY: 58,
    head: [
      [
        "Nama Siswa",
        "Jenis Kelamin",
        "Kelas",
        "Penempatan / DU/DI",
        "Pembimbing Sekolah",
      ],
    ],
    body: rows.map((row) => [
      row.studentName,
      row.gender,
      row.className,
      row.partnerName,
      row.schoolMentorName,
    ]),
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [0, 68, 69] },
    margin: { left: 14, right: 14 },
  });

  pdf.save("daftar-siswa-pkl.pdf");
}
