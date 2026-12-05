export interface ApiConfig {
  port: number;
  databaseUrl: string;
  sessionSecret: string;
  publicWebUrl: string;
  s3Endpoint: string;
  s3Region: string;
  s3Bucket: string;
  s3AccessKeyId: string;
  s3SecretAccessKey: string;
  s3PublicBaseUrl: string;
  googlePlacesApiKey: string | null;
  catalogProvider: "stub" | "live";
  tmdbApiKey: string | null;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const databaseUrl = env.DATABASE_URL ?? "postgres://favo:favo_dev_password@127.0.0.1:5432/favo";
  const sessionSecret = env.SESSION_SECRET ?? "dev-only-session-secret-change-in-production-32ch";

  return {
    port: Number(env.PORT ?? 3333),
    databaseUrl,
    sessionSecret,
    publicWebUrl: env.PUBLIC_WEB_URL ?? "http://127.0.0.1:4321",
    s3Endpoint: env.S3_ENDPOINT ?? "http://127.0.0.1:9000",
    s3Region: env.S3_REGION ?? "auto",
    s3Bucket: env.S3_BUCKET ?? "favo-media",
    s3AccessKeyId: env.S3_ACCESS_KEY_ID ?? "favo_minio_key",
    s3SecretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "favo_minio_secret",
    s3PublicBaseUrl: env.S3_PUBLIC_BASE_URL ?? "http://127.0.0.1:9000/favo-media",
    googlePlacesApiKey: env.GOOGLE_PLACES_API_KEY?.trim() || null,
    catalogProvider: env.CATALOG_PROVIDER === "live" ? "live" : "stub",
    tmdbApiKey: env.TMDB_API_KEY?.trim() || null,
  };
}
