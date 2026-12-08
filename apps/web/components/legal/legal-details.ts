// Shared facts quoted by the privacy policy and terms, so both pages always agree.
export const LEGAL_DETAILS = {
  serviceName: "Killobyte",
  websiteUrl: "https://www.killobyte.in",
  // TODO: Replace with the monitored support address before submitting for Google verification.
  contactEmail: "support@killobyte.in",
  effectiveDate: "December 8, 2026",
  driveOutputFolder: "optimise",
  sessionLifetime: "8 hours",
  deletionWindow: "30 days",
} as const;

export const GOOGLE_USER_DATA_POLICY_URL = "https://developers.google.com/terms/api-services-user-data-policy";
export const GOOGLE_LIMITED_USE_URL =
  "https://developers.google.com/terms/api-services-user-data-policy#additional_requirements_for_specific_api_scopes";
export const GOOGLE_ACCOUNT_PERMISSIONS_URL = "https://myaccount.google.com/permissions";
