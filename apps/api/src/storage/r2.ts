import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { ApiConfig } from "../config.js";

export interface PresignedUpload {
  objectKey: string;
  uploadUrl: string;
  publicUrl: string;
  expiresInSeconds: number;
}

export interface StoragePresigner {
  presignUpload(params: {
    groupId: string;
    purpose: "group_cover" | "chat_attachment" | "meetup_memory";
    filename: string;
    mimeType: string;
    sizeBytes: number;
  }): Promise<PresignedUpload>;
}

const PRESIGN_TTL_SECONDS = 300;

function sanitizeFilename(filename: string): string {
  const cleaned = filename
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return cleaned || "file";
}

export function createR2Presigner(config: ApiConfig): StoragePresigner {
  const client = new S3Client({
    region: config.s3Region,
    endpoint: config.s3Endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.s3AccessKeyId,
      secretAccessKey: config.s3SecretAccessKey,
    },
  });

  const publicBase = config.s3PublicBaseUrl.replace(/\/$/, "");

  return {
    async presignUpload({ groupId, purpose, filename, mimeType, sizeBytes }) {
      const safeName = sanitizeFilename(filename);
      const objectKey = `groups/${groupId}/${purpose}/${randomUUID()}-${safeName}`;
      const command = new PutObjectCommand({
        Bucket: config.s3Bucket,
        Key: objectKey,
        ContentType: mimeType,
        ContentLength: sizeBytes,
      });
      const uploadUrl = await getSignedUrl(client, command, { expiresIn: PRESIGN_TTL_SECONDS });
      return {
        objectKey,
        uploadUrl,
        publicUrl: `${publicBase}/${objectKey}`,
        expiresInSeconds: PRESIGN_TTL_SECONDS,
      };
    },
  };
}
