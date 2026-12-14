import emailRepository = require("./email.repository");
import emailTemplates = require("./email.templates");
import type { TemplateValues } from "./email.types";

type TemplatedEmail = {
  to: string | string[];
  subject: string;
  templateName: string;
  values: TemplateValues;
};

// Removes line breaks so a visitor's name can never split an email subject into extra headers.
function toSingleLine(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

// Renders a template from apps/api/email-template and sends it through Resend.
function sendTemplatedEmail({ to, subject, templateName, values }: TemplatedEmail) {
  const { html, text } = emailTemplates.renderTemplate(templateName, values);
  return emailRepository.sendWithResend({
    to: Array.isArray(to) ? to : [to],
    subject: toSingleLine(subject),
    html,
    text,
  });
}

export = {
  EmailNotConfiguredError: emailRepository.EmailNotConfiguredError,
  EmailDeliveryError: emailRepository.EmailDeliveryError,
  toSingleLine,
  sendTemplatedEmail,
};
