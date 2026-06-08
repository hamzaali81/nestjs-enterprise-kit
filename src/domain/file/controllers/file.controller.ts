import {
  Controller, Post, Get, Delete, Param, UseGuards, UseInterceptors,
  UploadedFile, Version,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { FileService } from '../services/file.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';

@ApiTags('files')
@Controller('files')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FileController {
  constructor(private readonly fileService: FileService) {}

  @Post('upload')
  @Version('1')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a file' })
  async upload(
    @CurrentUser('sub') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.fileService.upload(userId, file);
  }

  @Get(':id/signed-url')
  @Version('1')
  @ApiOperation({ summary: 'Get signed download URL' })
  async getSignedUrl(@Param('id') id: string) {
    return { url: await this.fileService.getSignedUrl(id) };
  }

  @Delete(':id')
  @Version('1')
  @ApiOperation({ summary: 'Delete a file' })
  async delete(@Param('id') id: string) {
    return this.fileService.delete(id);
  }
}
