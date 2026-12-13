import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Readable } from 'node:stream';
import {
  canonicalMimeType,
  SUPPORTED_FILE_EXTENSIONS,
  SUPPORTED_MIMETYPES,
  UPLOAD_MAX_SIZE
} from '@microrealestate/shared';
import type { RequestHandler } from 'express';
import { fileTypeFromFile } from 'file-type';
import multer from 'multer';
import sanitizeFilename from 'sanitize-filename';
import logger, { formatError } from './logger';
import ServiceError from './serviceerror';

export function sanitizeSegment(name = '') {
  return sanitizeFilename(name, { replacement: '_' });
}

export function attachmentHeader(name = '') {
  const safe = name || 'document';
  // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping C0 controls is intentional
  const ascii = safe.replace(/[\x00-\x1f"\\]/g, '');
  const encoded = encodeURIComponent(safe).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

async function _moveFile(src: string, dest: string) {
  try {
    await fs.promises.rename(src, dest);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EXDEV') {
      throw error;
    }
    await fs.promises.copyFile(src, dest);
    await fs.promises.rm(src, { force: true });
  }
}

export async function persistDocument({
  stagedPath,
  key,
  fileName,
  uploadsDir
}: {
  stagedPath: string;
  key: string;
  fileName: string;
  uploadsDir: string;
}): Promise<{ fileName: string; key: string }> {
  try {
    const dest = path.resolve(uploadsDir, key);
    await fs.promises.mkdir(path.dirname(dest), { recursive: true });
    await _moveFile(stagedPath, dest);
    return { fileName, key };
  } finally {
    await fs.promises.rm(stagedPath, { force: true }).catch(() => {});
  }
}

export async function deleteDocuments(
  files: { url?: string }[],
  { uploadsDir }: { uploadsDir: string }
): Promise<void> {
  const fileList = files.filter((file): file is { url: string } => !!file.url);
  if (!fileList.length) {
    return;
  }

  await Promise.all(
    fileList.map(async ({ url }) => {
      const filePath = resolveWithinDir(uploadsDir, url);
      if (!filePath) {
        logger.error('document url attempts path traversal');
        return;
      }
      try {
        await fs.promises.rm(filePath, { force: true });
      } catch (error) {
        logger.error(`failed to remove local file ${url}`);
        logger.error(formatError(error as Error));
      }
    })
  );
}

function resolveWithinDir(
  baseDir: string,
  relativePath: string
): string | undefined {
  const base = path.resolve(baseDir);
  const target = path.resolve(base, relativePath);
  const rel = path.relative(base, target);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    return undefined;
  }
  return target;
}

export async function getDocumentStream(
  url: string,
  { uploadsDir }: { uploadsDir: string }
): Promise<Readable> {
  const filePath = resolveWithinDir(uploadsDir, url);
  if (!filePath) {
    logger.error('document url attempts path traversal');
    throw new ServiceError('missing fields', 422);
  }
  if (fs.existsSync(filePath)) {
    return fs.createReadStream(filePath);
  }

  throw new ServiceError('document not found', 404);
}

export function streamToFile(
  source: Readable,
  target: fs.WriteStream,
  filePath: string,
  {
    timeoutMs,
    stallMessage,
    expectedBytes
  }: { timeoutMs: number; stallMessage: string; expectedBytes?: number }
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false;
    let timer: NodeJS.Timeout | undefined;

    const clearTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }
    };
    const armTimer = () => {
      clearTimer();
      timer = setTimeout(() => fail(new Error(stallMessage)), timeoutMs);
    };

    function fail(error: Error) {
      if (settled) {
        return;
      }
      settled = true;
      clearTimer();
      source.destroy();
      target.destroy();
      reject(error);
    }

    source.on('data', armTimer);
    source.on('error', fail);
    target.on('error', fail);
    target.on('close', () => {
      if (settled) {
        return;
      }
      clearTimer();
      if (
        expectedBytes !== undefined &&
        target.bytesWritten !== expectedBytes
      ) {
        return fail(
          new Error(
            `truncated download: ${target.bytesWritten} of ${expectedBytes} bytes`
          )
        );
      }
      settled = true;
      resolve(filePath);
    });

    armTimer();
    source.pipe(target);
  });
}

function realmFolder(realmName: string, realmId: string) {
  return `${sanitizeSegment(realmName)}-${sanitizeSegment(realmId)}`;
}

export function isInRealmFolder(
  key: unknown,
  realmName: string,
  realmId: string
): boolean {
  return (
    typeof key === 'string' &&
    path.posix.normalize(key) === key &&
    key.startsWith(`${realmFolder(realmName, realmId)}/`)
  );
}

export function buildStorageKey({
  realmName,
  realmId,
  folder,
  fileName,
  mimeType
}: {
  realmName: string;
  realmId: string;
  folder: string;
  fileName: string;
  mimeType: string;
}) {
  const extension = SUPPORTED_FILE_EXTENSIONS[mimeType];
  if (!extension) {
    throw new ServiceError('file not supported', 422);
  }
  const suffix = randomUUID();
  const safeName = sanitizeSegment(
    `${fileName || 'noname'}-${suffix}.${extension}`
  );
  const dir = [realmFolder(realmName, realmId)]
    .concat(
      folder
        .split('/')
        .map((part) => sanitizeSegment(part))
        .filter(Boolean)
    )
    .join('/');
  return { key: `${dir}/${safeName}`, fileName: safeName };
}

async function _discardStagedFile(filePath: string) {
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    logger.error(`could not remove staged file ${filePath}`);
    logger.error(formatError(error as Error));
  }
}

export function stageUploadMiddleware({
  uploadsDir,
  maxSize = UPLOAD_MAX_SIZE
}: {
  uploadsDir: string;
  maxSize?: number;
}): RequestHandler {
  const stagingDir = path.join(uploadsDir, '.staging');
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      try {
        fs.mkdirSync(stagingDir, { recursive: true });
        cb(null, stagingDir);
      } catch (error) {
        cb(error as Error, stagingDir);
      }
    },
    filename: (_req, file, cb) => {
      if (!SUPPORTED_MIMETYPES.includes(file.mimetype)) {
        return cb(new Error('file not supported'), '');
      }
      const extension = SUPPORTED_FILE_EXTENSIONS[file.mimetype];
      cb(null, sanitizeSegment(`upload-${randomUUID()}.${extension}`));
    }
  });

  const upload = multer({
    storage,
    limits: { fileSize: maxSize },
    fileFilter: (_req, file, cb) => {
      if (!SUPPORTED_MIMETYPES.includes(file.mimetype)) {
        return cb(new Error('file not supported'));
      }
      cb(null, true);
    }
  }).single('file') as unknown as (
    req: unknown,
    res: unknown,
    cb: (err?: unknown) => void
  ) => void;

  const middleware: RequestHandler = (req, res, next) => {
    upload(req, res, async (err) => {
      if (err) {
        if ((err as { code?: string }).code === 'LIMIT_FILE_SIZE') {
          return next(new ServiceError('file too large', 413));
        }
        if ((err as Error).message === 'file not supported') {
          return next(new ServiceError('file not supported', 422));
        }
        logger.error(formatError(err as Error));
        return next(err);
      }

      const file = (req as { file?: { path: string; mimetype: string } }).file;
      if (!file) {
        return next();
      }
      try {
        const detected = await fileTypeFromFile(file.path);
        if (detected?.mime !== canonicalMimeType(file.mimetype)) {
          await _discardStagedFile(file.path);
          return next(new ServiceError('file not supported', 422));
        }
      } catch (error) {
        logger.error(formatError(error as Error));
        await _discardStagedFile(file.path);
        return next(new ServiceError('file not supported', 422));
      }
      next();
    });
  };
  return middleware;
}
