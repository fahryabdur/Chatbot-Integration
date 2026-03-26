export class QiscusBodyDTO {
  app_code: string;
  channel_id: number;
  contacts: ContactDTO[];
  messages: MessageDTO[];
  phone_number_id: string;
  statuses: StatusDTO[];
}

class ContactDTO {
  profile: {
    name: string;
  };
  wa_id: string;
}

class MessageDTO {
  from: string;
  id: string;
  text?: {
    body: string;
  };
  interactive?: interactiveDTO;
  image: ImageDTO;
  timestamp: string;
  type: string;
}

class interactiveDTO {
  button_reply?: ButtonDTO;
  list_reply?: ListReplyDTO;
  nfm_reply?: NFMReplyDTO;
  type: string;
}

class NFMReplyDTO {
  body: string;
  name: string;
  response_json: string;
}

class ListReplyDTO {
  id: number | string;
  title: string;
  description: string;
}

class ButtonDTO {
  id: number | string;
  title: string;
}

class ImageDTO {
  id: string;
  mime_type: string;
  sha256: string;
  caption: string;
}

class StatusDTO {
  conversation: {
    expiration_timestamp: string;
    id: string;
  };
  origin: {
    type: string;
  };
  id: string;
  pricing: {
    billable: boolean;
    category: string;
    pricing_model: string;
  };
  recipient_id: string;
  status: string;
  timestamp: string;
}
