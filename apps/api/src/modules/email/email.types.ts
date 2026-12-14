// One message ready to hand to the email provider.
export type OutgoingEmail = {
  to: string[];
  subject: string;
  html: string;
  text: string;
};

// Values that fill the {{placeholders}} of one template in apps/api/email-template.
export type TemplateValues = Record<string, string>;
