import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

// 画像(アイコンの写真)の保存場所。置く・読む・消すの3つだけを用意する。
// - S3_BUCKET があれば、AWS の S3 に置く(開発用のバケット・本番のバケット)
//   キーは .env の AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY、本番の EC2 では IAM ロールから読まれる
// - S3_BUCKET が無ければ、サーバーのフォルダ(LOCAL_STORAGE_DIR)に置く(E2E テスト、S3 の用意ができる前の開発)

export type Storage = {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** 読む。無ければ null */
  get(key: string): Promise<Buffer | null>;
  /** 消す。もう無くてもエラーにしない */
  delete(key: string): Promise<void>;
};

function s3Storage(bucket: string): Storage {
  const client = new S3Client({ region: process.env.AWS_REGION ?? "ap-northeast-1" });
  return {
    async put(key, body, contentType) {
      await client.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }),
      );
    },
    async get(key) {
      try {
        const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        if (!res.Body) return null;
        return Buffer.from(await res.Body.transformToByteArray());
      } catch (e) {
        if (e instanceof NoSuchKey) return null;
        throw e;
      }
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
  };
}

function localStorage(dir: string): Storage {
  // キー("avatars/users/1/xxx.webp")を、フォルダの中のファイルの場所にする。
  // キーはサーバーで作ったものだけを使うが、念のためフォルダの外を指せないようにする
  function filePath(key: string) {
    const p = path.resolve(dir, key);
    if (!p.startsWith(path.resolve(dir) + path.sep)) {
      throw new Error(`保存場所のキーが正しくありません: ${key}`);
    }
    return p;
  }
  return {
    async put(key, body) {
      const p = filePath(key);
      await mkdir(path.dirname(p), { recursive: true });
      await writeFile(p, body);
    },
    async get(key) {
      try {
        return await readFile(filePath(key));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw e;
      }
    },
    async delete(key) {
      await rm(filePath(key), { force: true });
    },
  };
}

function createStorage(): Storage {
  const bucket = process.env.S3_BUCKET;
  if (bucket) return s3Storage(bucket);
  // フォルダの指定が無ければ、リポジトリの .data/storage に置く(.gitignore 済み)
  return localStorage(
    process.env.LOCAL_STORAGE_DIR ?? path.resolve(import.meta.dirname, "../../../.data/storage"),
  );
}

export const storage: Storage = createStorage();
