import type { API, AuthType, EmailName } from '@microrealestate/shared';

export interface RunContext {
  realmId: string;
  locale: string;
  currency: string;
  authorization: string;
}

export interface Envelope {
  to?: string[];
  bcc?: string[];
  from: string;
  replyTo?: string;
}

export interface Attachment {
  filename: string;
  content: Buffer;
}

export type Sender = 'landlord' | 'app';

export const AUTH_BY_SENDER: Record<Sender, AuthType> = {
  landlord: 'accessToken',
  app: 'internalKey'
};

export interface EmailRef {
  recordId: string;
  params?: Record<string, unknown>;
}

export interface OnDemand<Ref extends EmailRef = EmailRef> {
  refsFromRequest(
    recordId: string,
    params: API.Emailer.PostSendEmail.SendEmailParams
  ): Promise<Ref[]>;
}

export interface EmailDefinition<
  Ref extends EmailRef = EmailRef,
  TemplateData = unknown
> {
  name: EmailName;

  sender: Sender;

  onDemand: OnDemand<Ref>;

  data(ref: Ref, ctx: RunContext): Promise<TemplateData>;

  attachments?(
    data: NoInfer<TemplateData>,
    ctx: RunContext
  ): Promise<Attachment[]>;
}

export interface SendResult {
  name: string;
  recipients: string[];
  emailId?: string;
  error?: string;
}

export function defineEmail<Ref extends EmailRef, TemplateData>(
  definition: EmailDefinition<Ref, TemplateData>
): EmailDefinition<Ref, TemplateData> {
  return definition;
}
