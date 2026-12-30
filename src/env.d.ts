declare module 'opentype.js';
declare module 'subset-font' { export default function (f: Buffer, text: string, o: { targetFormat: string }): Promise<Buffer>; }
