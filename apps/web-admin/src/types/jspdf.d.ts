declare module "jspdf" {
  export class jsPDF {
    constructor(options?: any);
    addImage(
      imgData: string | HTMLImageElement | HTMLCanvasElement,
      format: string,
      x: number,
      y: number,
      width?: number,
      height?: number
    ): void;
    setFontSize(size: number): void;
    setFont(family: string, style?: string): void;
    setTextColor(r: number, g: number, b: number): void;
    setDrawColor(r: number, g: number, b: number): void;
    setFillColor(r: number, g: number, b: number): void;
    setLineWidth(width: number): void;
    text(text: string, x: number, y: number, options?: any): void;
    line(x1: number, y1: number, x2: number, y2: number): void;
    rect(x: number, y: number, w: number, h: number, style?: string): void;
    splitTextToSize(text: string, maxWidth: number): string[];
    addPage(): void;
    save(filename: string): void;
    y: number;
  }
}
