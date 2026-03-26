import { ApiProperty } from '@nestjs/swagger';

export class AdminBodyDTO {
  @ApiProperty({ description: 'The ID of the Winner' })
  winnerId: number;
}
export class AdminBodyRejectDTO {
  @ApiProperty({ description: 'The ID of the Winner' })
  winnerId: number;
  @ApiProperty()
  invalidReasonId: number;
}

export interface IPushTemplateProcessParams {
  to: string;
  components: IComponents2[];
  namespace: string;
  name: string;
  pushMessageId?: any; // MongoDB ObjectId for tracking
}

export interface IComponents2 {
  type: 'header' | 'body' | 'button';
  parameters: IParameter2[];
}

interface IImage2 {
  link: string;
}

interface IVideo2 {
  link: string;
}

interface IDocument2 {
  link: string;
}

export interface IParameter2 {
  type: 'text' | 'document' | 'video' | 'image';
  text?: string;
  document?: IDocument2;
  video?: IVideo2;
  image?: IImage2;
}

export interface IQiscusReplyMessage {
  template: string;
  text: string;
  to: string;
  messageId: string;
  from: number;
}
