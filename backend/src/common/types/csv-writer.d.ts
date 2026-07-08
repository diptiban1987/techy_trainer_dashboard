declare module 'csv-writer' {
  interface HeaderItem {
    id: string;
    title: string;
  }

  interface ObjectCsvStringifierParams {
    header: HeaderItem[];
  }

  interface ObjectCsvStringifier {
    getHeaderString(): string;
    stringifyRecords(records: any[]): string;
  }

  export function createObjectCsvStringifier(params: ObjectCsvStringifierParams): ObjectCsvStringifier;
}
