import {
  PDFDocument,
  PDFFont,
  PDFPage,
  StandardFonts,
  rgb,
} from "pdf-lib";

const PAGE_WIDTH = 612; // US Letter
const PAGE_HEIGHT = 792;
const MARGIN = 64;
const BODY_SIZE = 11;
const LINE_GAP = 5;

const INK = rgb(0.1, 0.14, 0.2);
const MUTED = rgb(0.35, 0.4, 0.47);
const BRAND = rgb(0.06, 0.29, 0.27);

/**
 * Minimal flowing-text PDF builder on top of pdf-lib
 * (pdf-lib has no built-in word wrap or pagination).
 */
export class PdfBuilder {
  private doc!: PDFDocument;
  private page!: PDFPage;
  private font!: PDFFont;
  private bold!: PDFFont;
  private y = 0;

  static async create(title: string): Promise<PdfBuilder> {
    const b = new PdfBuilder();
    b.doc = await PDFDocument.create();
    b.doc.setTitle(title);
    b.font = await b.doc.embedFont(StandardFonts.Helvetica);
    b.bold = await b.doc.embedFont(StandardFonts.HelveticaBold);
    b.addPage();
    return b;
  }

  private addPage() {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.y = PAGE_HEIGHT - MARGIN;
  }

  private ensureRoom(height: number) {
    if (this.y - height < MARGIN) this.addPage();
  }

  private wrap(text: string, font: PDFFont, size: number): string[] {
    const maxWidth = PAGE_WIDTH - MARGIN * 2;
    const lines: string[] = [];
    for (const rawLine of text.split("\n")) {
      const words = rawLine.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push("");
        continue;
      }
      let current = "";
      for (const word of words) {
        const attempt = current ? `${current} ${word}` : word;
        if (font.widthOfTextAtSize(attempt, size) <= maxWidth) {
          current = attempt;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);
    }
    return lines;
  }

  title(text: string) {
    this.ensureRoom(40);
    this.page.drawText(text, {
      x: MARGIN,
      y: this.y - 20,
      size: 18,
      font: this.bold,
      color: BRAND,
    });
    this.y -= 34;
  }

  heading(text: string) {
    this.ensureRoom(34);
    this.y -= 8;
    this.page.drawText(text, {
      x: MARGIN,
      y: this.y - 13,
      size: 12.5,
      font: this.bold,
      color: INK,
    });
    this.y -= 24;
  }

  paragraph(text: string, opts: { size?: number; muted?: boolean } = {}) {
    const size = opts.size ?? BODY_SIZE;
    const lines = this.wrap(text, this.font, size);
    for (const line of lines) {
      this.ensureRoom(size + LINE_GAP);
      if (line) {
        this.page.drawText(line, {
          x: MARGIN,
          y: this.y - size,
          size,
          font: this.font,
          color: opts.muted ? MUTED : INK,
        });
      }
      this.y -= size + LINE_GAP;
    }
    this.y -= 4;
  }

  bullet(text: string) {
    const size = BODY_SIZE;
    const lines = this.wrap(text, this.font, size);
    lines.forEach((line, i) => {
      this.ensureRoom(size + LINE_GAP);
      if (i === 0) {
        this.page.drawText("•", {
          x: MARGIN + 4,
          y: this.y - size,
          size,
          font: this.font,
          color: INK,
        });
      }
      this.page.drawText(line, {
        x: MARGIN + 18,
        y: this.y - size,
        size,
        font: this.font,
        color: INK,
      });
      this.y -= size + LINE_GAP;
    });
    this.y -= 2;
  }

  field(label: string, value: string) {
    const size = BODY_SIZE;
    this.ensureRoom(size + LINE_GAP);
    const labelText = `${label}: `;
    this.page.drawText(labelText, {
      x: MARGIN,
      y: this.y - size,
      size,
      font: this.bold,
      color: INK,
    });
    const labelWidth = this.bold.widthOfTextAtSize(labelText, size);
    this.page.drawText(value, {
      x: MARGIN + labelWidth,
      y: this.y - size,
      size,
      font: this.font,
      color: INK,
    });
    this.y -= size + LINE_GAP + 2;
  }

  signature(role: string, name: string | null, dateText: string | null) {
    this.ensureRoom(64);
    this.y -= 18;
    if (name) {
      // Typed signature rendered in oblique style above the line.
      this.page.drawText(name, {
        x: MARGIN,
        y: this.y - 4,
        size: 14,
        font: this.bold,
        color: INK,
      });
    }
    this.page.drawLine({
      start: { x: MARGIN, y: this.y - 8 },
      end: { x: MARGIN + 260, y: this.y - 8 },
      thickness: 1,
      color: INK,
    });
    this.page.drawText(
      `${role}${name ? ` - signed electronically` : ""}${dateText ? ` on ${dateText}` : ""}`,
      {
        x: MARGIN,
        y: this.y - 22,
        size: 9,
        font: this.font,
        color: MUTED,
      },
    );
    this.y -= 40;
  }

  spacer(height = 10) {
    this.ensureRoom(height);
    this.y -= height;
  }

  async toBytes(): Promise<Uint8Array> {
    return this.doc.save();
  }
}
