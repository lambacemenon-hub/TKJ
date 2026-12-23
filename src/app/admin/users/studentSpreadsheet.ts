import type { Row } from "write-excel-file/browser";

export const studentClasses = [
  "X TKJ 1",
  "X TKJ 2",
  "XI TKJ 1",
  "XI TKJ 2",
  "XII TKJ 1",
  "XII TKJ 2",
] as const;

export const studentGenders = ["Laki-laki", "Perempuan"] as const;

export type StudentImportRow = {
  rowNumber: number;
  name: string;
  studentId: string;
  className: string;
  gender: string;
};

export type StudentExportRow = {
  name: string;
  studentId: string;
  className: string;
  gender: string;
  email: string;
  createdAt: string;
};

const headers = ["Nama Lengkap", "NIS/NISN", "Kelas", "Jenis Kelamin"];
const allowedClasses = new Set<string>(studentClasses);
const allowedGenders = new Set<string>(studentGenders);

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function excelCellText(value: unknown) {
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  return "";
}

export async function downloadStudentTemplate() {
  const writeExcelFile = (await import("write-excel-file/browser")).default;
  const sheetData: Row[] = [
    [
      {
        value: headers[0],
        fontWeight: "bold",
        backgroundColor: "#004445",
        textColor: "#FFFFFF",
      },
      {
        value: headers[1],
        fontWeight: "bold",
        backgroundColor: "#004445",
        textColor: "#FFFFFF",
      },
      {
        value: headers[2],
        fontWeight: "bold",
        backgroundColor: "#004445",
        textColor: "#FFFFFF",
      },
      {
        value: headers[3],
        fontWeight: "bold",
        backgroundColor: "#004445",
        textColor: "#FFFFFF",
      },
    ],
    [
      { value: "", type: String },
      { value: "", type: String },
      { value: "", type: String },
      { value: "", type: String },
    ],
  ];
  const file = await writeExcelFile(sheetData, {
    sheet: "Data Siswa",
    columns: [{ width: 28 }, { width: 18 }, { width: 18 }, { width: 20 }],
    stickyRowsCount: 1,
  }).toBlob();

  downloadBlob(file, "format-akun-siswa.xlsx");
}

export async function readStudentImportFile(file: File) {
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    throw new Error("Pilih file Excel .xlsx dari format yang diunduh.");
  }

  const { readSheet } = await import("read-excel-file/browser");
  const rows = await readSheet(file);
  if (rows.length === 0) {
    throw new Error("File Excel tidak memiliki baris judul.");
  }

  const headerIndexes = new Map(
    rows[0].map((value, index) => [
      excelCellText(value).toLocaleLowerCase(),
      index,
    ]),
  );
  const requiredHeaders = [
    "nama lengkap",
    "nis/nisn",
    "kelas",
    "jenis kelamin",
  ];
  const missingHeaders = requiredHeaders.filter(
    (header) => !headerIndexes.has(header),
  );
  if (missingHeaders.length > 0) {
    throw new Error(
      `Kolom format tidak lengkap: ${missingHeaders.join(", ")}.`,
    );
  }

  const nameColumn = headerIndexes.get("nama lengkap")!;
  const studentIdColumn = headerIndexes.get("nis/nisn")!;
  const classColumn = headerIndexes.get("kelas")!;
  const genderColumn = headerIndexes.get("jenis kelamin")!;
  const seenStudentIds = new Set<string>();
  const students: StudentImportRow[] = [];
  const errors: string[] = [];

  rows.slice(1).forEach((row, index) => {
    const rowNumber = index + 2;
    const name = excelCellText(row[nameColumn]);
    const studentId = excelCellText(row[studentIdColumn]);
    const className = excelCellText(row[classColumn]);
    const gender = excelCellText(row[genderColumn]);

    if (!name && !studentId && !className && !gender) {
      return;
    }

    const rowErrors: string[] = [];
    if (!name) {
      rowErrors.push("nama wajib diisi");
    }
    if (!/^\d{6,}$/.test(studentId)) {
      rowErrors.push("NIS/NISN harus minimal 6 angka");
    } else if (seenStudentIds.has(studentId)) {
      rowErrors.push("NIS/NISN duplikat di dalam file");
    }
    if (!allowedClasses.has(className)) {
      rowErrors.push("kelas tidak sesuai pilihan");
    }
    if (!allowedGenders.has(gender)) {
      rowErrors.push("jenis kelamin tidak sesuai pilihan");
    }

    if (rowErrors.length > 0) {
      errors.push(`Baris ${rowNumber}: ${rowErrors.join(", ")}.`);
      return;
    }

    seenStudentIds.add(studentId);
    students.push({ rowNumber, name, studentId, className, gender });
  });

  return { students, errors };
}

export async function downloadStudentExcel(students: StudentExportRow[]) {
  const writeExcelFile = (await import("write-excel-file/browser")).default;
  const sheetData: Row[] = [
    [
      "Nama Lengkap",
      "NIS/NISN",
      "Kelas",
      "Jenis Kelamin",
      "Email",
      "Tanggal Dibuat",
    ],
    ...students.map((student) => [
      student.name,
      student.studentId,
      student.className,
      student.gender,
      student.email,
      student.createdAt,
    ]),
  ];
  const file = await writeExcelFile(sheetData, {
    sheet: "Data Siswa",
    columns: [
      { width: 28 },
      { width: 18 },
      { width: 18 },
      { width: 20 },
      { width: 32 },
      { width: 18 },
    ],
    stickyRowsCount: 1,
    autoFilter: true,
  }).toBlob();

  downloadBlob(file, "data-siswa.xlsx");
}

export async function downloadStudentPdf(students: StudentExportRow[]) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const pdf = new jsPDF({ orientation: "landscape" });
  pdf.setFontSize(15);
  pdf.text("Daftar Akun Siswa", 14, 16);
  autoTable(pdf, {
    startY: 23,
    head: [
      [
        "Nama Lengkap",
        "NIS/NISN",
        "Kelas",
        "Jenis Kelamin",
        "Email",
        "Tanggal Dibuat",
      ],
    ],
    body: students.map((student) => [
      student.name,
      student.studentId,
      student.className,
      student.gender,
      student.email,
      student.createdAt,
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [0, 68, 69] },
    margin: { left: 14, right: 14 },
  });
  pdf.save("data-siswa.pdf");
}
