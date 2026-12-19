/** Seed CSVs are bundled as text by Vite/Vitest (`?raw`). */
declare module '*.csv?raw' {
  const text: string;
  export default text;
}
