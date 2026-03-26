export interface IQiscusDownloadPhotoQueue {
  sender: string;
  filename: string;
  mediaId: string;
}

export interface IQiscusIncomingMessageQueue {
  name: string;
  sender: string;
  message: string;
  rcvdTime: string;
  photo: string;
  messageType: string;
  messageId: string;
  qiscusWa: number;
}

export interface IQiscusOutgoingMessageQueue {
  messageId: string;
  senderFrom: number;
  sender: string;
  media: string;
  timestamp: string;
  message: string;
  reply: string;
  isJson: number;
  type: string;
}

export interface IResultIncomingMessageQueue {
  messageId: string;
  senderFrom: number;
  sender: string;
  media: number;
  timestamp: string;
  message: string;
  reply: string;
}
