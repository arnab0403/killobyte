// Settings the compressor needs; it has no database, Google or session settings by design.
export type CompressorConfig = {
  host: string;
  port: number;
  secret: string;
  concurrency: number;
};
