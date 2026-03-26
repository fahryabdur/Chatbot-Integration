import { CommonService } from '@common/services/services.service';
import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Res,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Response } from 'express';
import { AppService } from './app.service';

@ApiExcludeController()
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly commonService: CommonService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('image/:filename')
  async getImage(@Param('filename') filename: string, @Res() res: Response) {
    try {
      // Validate filename format (should contain .jpeg extension)
      if (!filename.match(/^[a-zA-Z0-9_-]+\.jpeg$/)) {
        throw new HttpException(
          'Format filename tidak valid',
          HttpStatus.BAD_REQUEST,
        );
      }

      const imageBuffer = await this.commonService.getImageS3(filename);

      // Set appropriate headers for image response
      res.set({
        'Content-Type': 'image/jpeg',
        'Content-Length': imageBuffer.length.toString(),
        'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type',
      });

      res.send(imageBuffer);
    } catch (error) {
      console.error('Error getting image:', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException('Gambar tidak ditemukan', HttpStatus.NOT_FOUND);
    }
  }

  // Backward compatibility endpoint - keep the old route but with better validation
  @Get(':filename')
  async getImageLegacy(
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    // Only handle requests that look like image filenames
    if (!filename.match(/^[a-zA-Z0-9_-]+\.jpeg$/)) {
      throw new HttpException('Endpoint tidak ditemukan', HttpStatus.NOT_FOUND);
    }

    // Redirect to the new endpoint
    return this.getImage(filename, res);
  }
}
