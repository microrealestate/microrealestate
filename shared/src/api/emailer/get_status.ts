import type { EmailName } from '../../entities/email';

export type RequestParams = {
  startTerm: string;
  endTerm?: string;
};

export type RequestBody = Record<string, never>;

export type ResponseBody = Array<{
  templateName: EmailName;
  recordId: string;
  params?: { term?: number };
  sentTo: string[];
  sentDate?: string;
}>;
