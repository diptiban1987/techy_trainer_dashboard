declare module 'pdfkit' {
  interface PDFDocumentOptions {
    margin?: number;
    size?: string | [number, number];
    [key: string]: any;
  }

  class PDFDocument {
    constructor(options?: PDFDocumentOptions);
    font(buffer: Buffer | string, name?: string): this;
    fontSize(size: number): this;
    text(text: string, options?: any): this;
    text(text: string, x?: number, y?: number, options?: any): this;
    moveDown(lines?: number): this;
    image(path: string, x?: number, y?: number, options?: any): this;
    on(event: string, callback: (...args: any[]) => void): this;
    end(): void;
    pipe(destination: NodeJS.WritableStream): this;
  }

  export default PDFDocument;
}
