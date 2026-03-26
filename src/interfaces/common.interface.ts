export interface IPushReply {
  template: string;
  text: string;
  to: string;
  messageId: string;
  from: number;
  isJson: number;
  type: string;
}

export interface IDownloadPhoto {
  sender: string;
  filename: string;
  mediaId: string;
}

export interface ParsedText {
  text: string[];
  button?: any;
  image?: string[];
  list?: any;
  header?: any;
  body?: any;
  parameters?: any;
}
