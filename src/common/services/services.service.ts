import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import { Upload } from '@aws-sdk/lib-storage';
import {
  GetObjectCommand,
  PutObjectCommandInput,
  S3,
} from '@aws-sdk/client-s3';
import { ConfigApiService } from '@common/config/api/api.service';

@Injectable()
export class CommonService {
  private s3Client: S3;
  constructor(private readonly configApiService: ConfigApiService) {
    this.s3Client = new S3({
      region: this.configApiService.AWS_BUCKET_REGION,
      endpoint: this.configApiService.AWS_BUCKET_URL,
      credentials: {
        accessKeyId: this.configApiService.AWS_ACCESS_KEY,
        secretAccessKey: this.configApiService.AWS_SECRET_ACCESS_KEY,
      },
      forcePathStyle: true,
      requestHandler: {
        requestTimeout: 30000, // 30 seconds timeout
        connectionTimeout: 10000, // 10 seconds connection timeout
      },
    });
  }

  public changePhone(hp: string, convertTo: string): string {
    const phone = hp.replace(/\D/g, '');
    if (phone.length < 6 || phone.length >= 15) {
      return '';
    }

    if (convertTo == '62') {
      if (phone.substring(0, 2) == '62') {
        return phone;
      } else if (phone.substring(0, 2) == '08') {
        return `62${phone.substring(1)}`;
      }
    }

    if (convertTo == '08') {
      if (phone.substring(0, 2) == '08') {
        return phone;
      } else if (phone.substring(0, 2) == '62') {
        return `08${phone.substring(2)}`;
      } else {
        return '';
      }
    }

    return phone;
  }

  public async randString(
    length: number,
    chars: string,
    frontText: string,
  ): Promise<string> {
    let result = `${frontText}`;
    const rand = (char: string) => {
      let result = ``;
      for (let i = char.length + frontText.length; i > 0; --i)
        result += chars[Math.floor(Math.random() * chars.length)];
      return result;
    };
    const afterRand: string = frontText + (await rand(chars));
    for (let i = length - frontText.length; i > 0; --i)
      result += afterRand[Math.floor(Math.random() * afterRand.length)];
    return result;
  }

  public convertEmoji(text: string) {
    return text.replace(
      /\p{Extended_Pictographic}/gu,
      (m: any) => `[e-${m.codePointAt(0).toString(16)}]`,
    );
  }

  public async uploadToS3(filePath: string, filename: string) {
    try {
      const fileContent = fs.readFileSync(filePath);

      const params: PutObjectCommandInput = {
        Bucket: this.configApiService.AWS_BUCKET_NAME,
        Key: filename,
        Body: fileContent,
        ContentType: 'image/jpeg',
      };

      const upload = new Upload({
        client: this.s3Client,
        params,
      });

      await upload.done();

      return;
    } catch (error) {
      throw new Error('Error uploading photo to S3: ' + error.message);
    }
  }

  public async getImageS3(filename: string) {
    try {
      console.log(`Attempting to get image from S3: ${filename}`);
      console.log(`S3 Bucket: ${this.configApiService.AWS_BUCKET_NAME}`);
      console.log(`S3 Region: ${this.configApiService.AWS_BUCKET_REGION}`);
      console.log(`S3 Endpoint: ${this.configApiService.AWS_BUCKET_URL}`);

      const getData = await this.s3Client.send(
        new GetObjectCommand({
          Bucket: this.configApiService.AWS_BUCKET_NAME,
          Key: filename,
        }),
      );

      if (!getData?.Body) {
        throw new Error('No data received from S3');
      }

      const getImage = (await getData.Body.transformToString(
        'base64',
      )) as string;
      const getBuffer = Buffer.from(getImage, 'base64');

      console.log(
        `Successfully retrieved image: ${filename}, size: ${getBuffer.length} bytes`,
      );
      return getBuffer;
    } catch (error) {
      console.error(`Error getting image from S3: ${filename}`, error);
      throw error;
    }
  }
}
