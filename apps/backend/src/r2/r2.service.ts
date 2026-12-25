import { Injectable, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

@Injectable()
export class R2Service {
  private readonly logger = new Logger(R2Service.name);

  // Cloudflare R2 configuration
  private readonly s3Client = new S3Client({
    endpoint: process.env.S3_ENDPOINT || '',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY || '',
      secretAccessKey: process.env.S3_SECRET_KEY || '',
    },
    region: 'auto',
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  private readonly bucketName = process.env.S3_BUCKET_NAME || 'sinea-media';

  constructor() {
    this.logger.log(`[R2 CONFIG DETECTED] S3_ENDPOINT: "${process.env.S3_ENDPOINT || 'EMPTY/UNDEFINED'}", BUCKET: "${this.bucketName}"`);
  }

  /**
   * Upload file tunggal ke Cloudflare R2
   */
  async uploadToStorage(
    folder: string,
    fileName: string,
    fileBuffer: Buffer,
    contentType: string = 'application/octet-stream',
  ): Promise<string> {
    const key = `${folder}/${fileName}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
      }),
    );

    const publicUrl = `${process.env.MEDIA_HOST || 'https://media.sinea.id'}/${key}`;
    this.logger.log(`Uploaded file to R2: ${key}`);
    return publicUrl;
  }

  /**
   * Hapus file tunggal dari Cloudflare R2
   */
  async deleteFromStorage(folder: string, fileName: string): Promise<void> {
    const key = `${folder}/${fileName}`;

    await this.s3Client.send(
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );
    this.logger.log(`Deleted file from R2: ${key}`);
  }

  /**
   * Upload seluruh folder HLS (index.m3u8 + segment_*.ts) ke Cloudflare R2 secara asinkron
   */
  async uploadHlsFolder(localFolderPath: string, r2FolderPath: string): Promise<void> {
    if (!fs.existsSync(localFolderPath)) {
      throw new Error(`Direktori lokal tidak ditemukan: ${localFolderPath}`);
    }

    const files = fs.readdirSync(localFolderPath);
    for (const file of files) {
      const filePath = path.join(localFolderPath, file);
      const stat = fs.statSync(filePath);

      if (stat.isFile()) {
        const fileContent = fs.readFileSync(filePath);
        const r2Key = `${r2FolderPath}/${file}`;

        let contentType = 'application/octet-stream';
        let cacheControl = 'no-cache, must-revalidate';
        if (file.endsWith('.m3u8')) {
          contentType = 'application/x-mpegURL';
          cacheControl = 'no-cache, no-store, must-revalidate';
        } else if (file.endsWith('.ts')) {
          contentType = 'video/MP2T';
          cacheControl = r2FolderPath.includes('/v-')
            ? 'public, max-age=31536000, immutable'
            : 'no-cache, must-revalidate';
        }

        await this.s3Client.send(
          new PutObjectCommand({
            Bucket: this.bucketName,
            Key: r2Key,
            Body: fileContent,
            ContentType: contentType,
            CacheControl: cacheControl,
          }),
        );
        this.logger.log(`Uploaded HLS file to R2: ${r2Key}`);
      }
    }
  }

  /**
   * Menghapus seluruh folder video di R2 (opsional mempertahankan key tertentu seperti video.mp4)
   */
  async deleteHlsFolder(r2FolderPath: string, excludeKeys: string[] = []): Promise<void> {
    try {
      const prefix = r2FolderPath.endsWith('/') ? r2FolderPath : `${r2FolderPath}/`;
      this.logger.log(`Deleting all objects in R2 with prefix: ${prefix}`);

      // 1. List all objects with prefix
      const listCommand = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
      });

      const listResponse = await this.s3Client.send(listCommand);

      const excludeSet = new Set(excludeKeys);
      const filteredContents = (listResponse.Contents || []).filter(
        (obj) => obj.Key && !excludeSet.has(obj.Key),
      );

      if (filteredContents.length === 0) {
        this.logger.log(`No objects to delete in R2 with prefix: ${prefix}`);
        return;
      }

      // 2. Prepare objects for deletion
      const objectsToDelete = filteredContents.map((obj) => ({
        Key: obj.Key,
      }));

      // 3. Send delete objects command
      const deleteCommand = new DeleteObjectsCommand({
        Bucket: this.bucketName,
        Delete: {
          Objects: objectsToDelete,
          Quiet: true,
        },
      });

      await this.s3Client.send(deleteCommand);
      this.logger.log(`Successfully deleted ${objectsToDelete.length} objects from R2 prefix: ${prefix}`);
    } catch (err: any) {
      this.logger.error(`Failed to delete folder HLS from R2 (${r2FolderPath}): ${err.message}`);
    }
  }

  /**
   * Mengunduh file dari Cloudflare R2 ke local filesystem VPS
   */
  async downloadFromStorage(key: string, localFilePath: string): Promise<void> {
    const response = await this.s3Client.send(
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );

    return new Promise((resolve, reject) => {
      const stream = response.Body as Readable;
      const fileStream = fs.createWriteStream(localFilePath);
      stream.pipe(fileStream);
      stream.on('error', (err) => {
        this.logger.error(`Stream error downloading ${key}: ${err.message}`);
        reject(err);
      });
      fileStream.on('finish', () => {
        this.logger.log(`Successfully downloaded R2 file ${key} to ${localFilePath}`);
        resolve();
      });
      fileStream.on('error', (err) => {
        this.logger.error(`FileStream error writing to ${localFilePath}: ${err.message}`);
        reject(err);
      });
    });
  }

  /**
   * Mengambil file dari Cloudflare R2 sebagai Buffer
   */
  async getFromStorage(key: string): Promise<Buffer> {
    const response = await this.s3Client.send(
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );
    const stream = response.Body as Readable;
    return new Promise((resolve, reject) => {
      const chunks: any[] = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('error', (err) => {
        this.logger.error(`Stream error reading ${key}: ${err.message}`);
        reject(err);
      });
      stream.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  /**
   * Mendapatkan link upload langsung (presigned URL) ke Cloudflare R2 untuk client-side upload
   */
  async getPresignedUploadUrl(key: string, contentType: string = 'video/mp4'): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ContentType: contentType,
    });
    // Link aktif selama 15 menit (900 detik)
    const url = await getSignedUrl(this.s3Client, command, { expiresIn: 900 });
    this.logger.log(`Generated presigned upload URL for: ${key}`);
    return url;
  }

  /**
   * Upload dokumen privat (KTP/Kartu Pelajar/Dokumen Pendukung) ke R2 tanpa URL publik
   */
  async uploadPrivateBuffer(
    key: string,
    fileBuffer: Buffer,
    contentType: string = 'application/octet-stream',
  ): Promise<string> {
    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
      }),
    );
    this.logger.log(`Uploaded private document to R2: ${key}`);
    return key;
  }

  /**
   * Generate Presigned URL sementara (default 5 menit) untuk Admin melihat dokumen privat
   */
  async getPresignedReadUrl(key: string, expiresInSeconds: number = 300): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    return getSignedUrl(this.s3Client, command, { expiresIn: expiresInSeconds });
  }

  /**
   * Menambahkan watermark pelindung pada foto KTP maupun dokumen PDF sebelum disimpan
   */
  async watermarkKtpBuffer(buffer: Buffer, mimeType: string): Promise<Buffer> {
    const dateStr = new Date().toISOString().slice(0, 10);

    if (mimeType === 'application/pdf') {
      try {
        const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const pages = pdfDoc.getPages();

        for (const page of pages) {
          const { width, height } = page.getSize();
          const fontSize = Math.max(18, Math.min(34, Math.floor(width / 18)));
          const line1 = 'KHUSUS VERIFIKASI SINEA.ID';
          const line2 = `TANGGAL: ${dateStr}`;

          page.drawText(line1, {
            x: width * 0.16,
            y: height * 0.45,
            size: fontSize,
            font,
            color: rgb(0.15, 0.25, 0.45),
            opacity: 0.24,
            rotate: degrees(32),
          });
          page.drawText(line2, {
            x: width * 0.22,
            y: height * 0.38,
            size: Math.floor(fontSize * 0.78),
            font,
            color: rgb(0.15, 0.25, 0.45),
            opacity: 0.24,
            rotate: degrees(32),
          });
        }

        const pdfBytes = await pdfDoc.save();
        return Buffer.from(pdfBytes);
      } catch (err: any) {
        this.logger.warn(`Gagal menambahkan watermark PDF, menyimpan file asli: ${err.message}`);
        return buffer;
      }
    }

    if (!mimeType.startsWith('image/')) {
      return buffer;
    }
    try {
      const metadata = await sharp(buffer).metadata();
      const width = metadata.width || 800;
      const height = metadata.height || 500;
      const fontSize = Math.max(18, Math.floor(width / 22));

      const svgOverlay = Buffer.from(`
        <svg width="${width}" height="${height}">
          <g transform="rotate(-25 ${width / 2} ${height / 2})">
            <text x="50%" y="45%" text-anchor="middle" fill="rgba(255,255,255,0.45)" stroke="rgba(0,0,0,0.45)" stroke-width="1" font-family="Arial, sans-serif" font-weight="bold" font-size="${fontSize}">
              KHUSUS VERIFIKASI SINEA.ID
            </text>
            <text x="50%" y="55%" text-anchor="middle" fill="rgba(255,255,255,0.45)" stroke="rgba(0,0,0,0.45)" stroke-width="1" font-family="Arial, sans-serif" font-weight="bold" font-size="${Math.floor(fontSize * 0.8)}">
              TANGGAL: ${dateStr}
            </text>
          </g>
        </svg>
      `);

      return await sharp(buffer)
        .composite([{ input: svgOverlay, gravity: 'center' }])
        .jpeg({ quality: 88 })
        .toBuffer();
    } catch (err: any) {
      this.logger.warn(`Gagal menambahkan watermark KTP, menyimpan file asli: ${err.message}`);
      return buffer;
    }
  }
}
