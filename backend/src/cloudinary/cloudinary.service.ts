
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import * as https from 'node:https';

import type { IncomingMessage } from 'node:http';
import type { LookupFunction } from 'node:net';

import { fileTypeFromBuffer } from 'file-type';
import ipaddr from 'ipaddr.js';

import {
  v2 as cloudinary,
  type UploadApiOptions,
  type UploadApiResponse,
} from 'cloudinary';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const REQUEST_TIMEOUT_MS = 10_000;

const ALLOWED_FORMATS = ['jpg', 'jpeg', 'png', 'webp'] as const;

const MIME_FORMATS: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};

export type CloudinaryFolder = 'organizations' | 'events';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);

  constructor() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error(
        'Cloudinary configuration is missing. Check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.',
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }

  async uploadBuffer(
    buffer: Buffer,
    mimeType: string,
    folder: CloudinaryFolder = 'organizations',
  ): Promise<UploadApiResponse> {
    this.validateBuffer(buffer);

    const detectedType = await fileTypeFromBuffer(buffer);

    if (
      !detectedType ||
      !ALLOWED_FORMATS.includes(
        detectedType.ext as (typeof ALLOWED_FORMATS)[number],
      )
    ) {
      throw new BadRequestException(
        'Only valid JPG, PNG and WEBP images are supported.',
      );
    }

    const allowedMimeFormats = MIME_FORMATS[mimeType];

    if (
      !allowedMimeFormats ||
      !allowedMimeFormats.includes(detectedType.ext)
    ) {
      throw new BadRequestException(
        'The uploaded file content does not match its image type.',
      );
    }

    return this.uploadVerifiedBuffer(buffer, folder);
  }

  async importFromUrl(
    url: string,
    folder: CloudinaryFolder = 'organizations',
  ): Promise<UploadApiResponse> {
    const buffer = await this.downloadPublicImage(url);

    const detectedType = await fileTypeFromBuffer(buffer);

    if (
      !detectedType ||
      !ALLOWED_FORMATS.includes(
        detectedType.ext as (typeof ALLOWED_FORMATS)[number],
      )
    ) {
      throw new BadRequestException(
        'The URL must point to a valid JPG, PNG or WEBP image.',
      );
    }

    return this.uploadVerifiedBuffer(buffer, folder);
  }

  async delete(publicId: string | null | undefined): Promise<void> {
    if (!publicId) return;

    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true,
      });

      if (
        result.result !== 'ok' &&
        result.result !== 'not found'
      ) {
        this.logger.warn(
          `Cloudinary deletion returned "${result.result}" for ${publicId}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to delete Cloudinary asset ${publicId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private validateBuffer(buffer: Buffer): void {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new BadRequestException('An image file is required.');
    }

    if (buffer.length > MAX_IMAGE_SIZE) {
      throw new BadRequestException(
        'Image size must not exceed 5 MB.',
      );
    }
  }

  private async uploadVerifiedBuffer(
    buffer: Buffer,
    folder: CloudinaryFolder,
  ): Promise<UploadApiResponse> {
    const isEventImage = folder === 'events';

    const options: UploadApiOptions = {
      folder: `eventx/${folder}`,
      resource_type: 'image',
      allowed_formats: [...ALLOWED_FORMATS],
      transformation: [
        {
          width: isEventImage ? 1600 : 600,
          height: isEventImage ? 900 : 600,
          crop: 'limit',
          quality: 'auto',
          fetch_format: 'auto',
        },
      ],
    };

    try {
      return await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          options,
          (error, result) => {
            if (error || !result) {
              reject(error ?? new Error('Cloudinary returned no result.'));
              return;
            }

            resolve(result);
          },
        );

        stream.on('error', reject);
        stream.end(buffer);
      });
    } catch (error) {
      this.logger.error(
        'Cloudinary image upload failed',
        error instanceof Error ? error.stack : String(error),
      );

      throw new ServiceUnavailableException(
        'Image storage is temporarily unavailable. Please try again.',
      );
    }
  }

  private async downloadPublicImage(input: string): Promise<Buffer> {
    let url: URL;

    try {
      url = new URL(input);
    } catch {
      throw new BadRequestException('Please provide a valid image URL.');
    }

    for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect++) {
      await this.validatePublicUrl(url);

      const response = await this.requestImage(url);

      if (
        response.statusCode &&
        [301, 302, 303, 307, 308].includes(response.statusCode)
      ) {
        const location = response.headers.location;
        response.resume();

        if (!location) {
          throw new BadRequestException('Invalid image URL redirect.');
        }

        if (redirect === MAX_REDIRECTS) {
          throw new BadRequestException(
            'The image URL has too many redirects.',
          );
        }

        try {
          url = new URL(location, url);
        } catch {
          throw new BadRequestException('Invalid image URL redirect.');
        }

        continue;
      }

      if (response.statusCode !== 200) {
        response.resume();

        throw new BadRequestException(
          'Unable to retrieve the image from the supplied URL.',
        );
      }

      const contentLength = Number(response.headers['content-length']);

      if (
        Number.isFinite(contentLength) &&
        contentLength > MAX_IMAGE_SIZE
      ) {
        response.destroy();

        throw new BadRequestException(
          'Image size must not exceed 5 MB.',
        );
      }

      return this.readLimitedResponse(response);
    }

    throw new BadRequestException('Unable to retrieve the image.');
  }

  private async validatePublicUrl(url: URL): Promise<void> {
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port && url.port !== '443' ||
      !url.hostname
    ) {
      throw new BadRequestException(
        'Only public HTTPS image URLs on port 443 are supported.',
      );
    }

    const hostname = url.hostname
      .toLowerCase()
      .replace(/^\[|\]$/g, '')
      .replace(/\.$/, '');

    if (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.test') ||
      hostname.endsWith('.invalid') ||
      isIP(hostname) !== 0
    ) {
      throw new BadRequestException(
        'Private and IP-based image URLs are not allowed.',
      );
    }

    let addresses: Awaited<ReturnType<typeof lookup>>[];

    try {
      const results = await lookup(hostname, {
        all: true,
        verbatim: true,
      });

      addresses = results;
    } catch {
      throw new BadRequestException(
        'The image URL hostname could not be resolved.',
      );
    }

    if (!addresses.length) {
      throw new BadRequestException(
        'The image URL hostname could not be resolved.',
      );
    }

    for (const address of addresses) {
      try {
        const parsedAddress = ipaddr.process(address.address);

        if (parsedAddress.range() !== 'unicast') {
          throw new BadRequestException(
            'Image URLs resolving to private or reserved IP addresses are not allowed.',
          );
        }
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw error;
        }

        throw new BadRequestException(
          'The image URL resolves to an invalid IP address.',
        );
      }
    }
  }

  private async requestImage(url: URL): Promise<IncomingMessage> {
    const hostname = url.hostname.replace(/^\[|\]$/g, '');

    let addresses: Awaited<ReturnType<typeof lookup>>[];

    try {
      addresses = await lookup(hostname, {
        all: true,
        verbatim: true,
      });
    } catch {
      throw new BadRequestException(
        'The image URL hostname could not be resolved.',
      );
    }

    if (!addresses.length) {
      throw new BadRequestException(
        'The image URL hostname could not be resolved.',
      );
    }

    for (const address of addresses) {
      const parsedAddress = ipaddr.process(address.address);

      if (parsedAddress.range() !== 'unicast') {
        throw new BadRequestException(
          'The image URL resolves to a restricted IP address.',
        );
      }
    }

    const selectedAddress = addresses[0];

    const pinnedLookup = (((
      _hostname: string,
      options: number | { all?: boolean },
      callback: (...args: any[]) => void,
    ) => {
      if (typeof options === 'object' && options.all) {
        callback(null, [selectedAddress]);
      } else {
        callback(
          null,
          selectedAddress.address,
          selectedAddress.family,
        );
      }
    }) as unknown) as LookupFunction;

    return new Promise((resolve, reject) => {
      const request = https.request(
        {
          protocol: 'https:',
          hostname,
          port: 443,
          method: 'GET',
          path: `${url.pathname}${url.search}`,
          servername: hostname,
          lookup: pinnedLookup,
          headers: {
            Accept: 'image/jpeg,image/png,image/webp',
            'User-Agent': 'EventX-Image-Importer/1.0',
          },
        },
        resolve,
      );

      request.setTimeout(REQUEST_TIMEOUT_MS, () => {
        request.destroy(new Error('Image request timed out.'));
      });

      request.on('error', () => {
        reject(
          new BadRequestException(
            'Unable to retrieve the image from the supplied URL.',
          ),
        );
      });

      request.end();
    });
  }

  private async readLimitedResponse(
    response: IncomingMessage,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let totalSize = 0;

      response.on('data', (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(chunk);

        totalSize += buffer.length;

        if (totalSize > MAX_IMAGE_SIZE) {
          response.destroy();

          reject(
            new BadRequestException(
              'Image size must not exceed 5 MB.',
            ),
          );

          return;
        }

        chunks.push(buffer);
      });

      response.on('end', () => {
        if (totalSize === 0) {
          reject(new BadRequestException('The image is empty.'));
          return;
        }

        resolve(Buffer.concat(chunks));
      });

      response.on('error', () => {
        reject(
          new BadRequestException(
            'Unable to download the supplied image.',
          ),
        );
      });
    });
  }
}
