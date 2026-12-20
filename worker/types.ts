export interface AssetsBinding {
  fetch(request: Request | string): Promise<Response>;
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface Env {
  ASSETS: AssetsBinding;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  CODEX_SESSION_SECRET?: string;
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_WEB_API_KEY?: string;
  FIREBASE_CLIENT_EMAIL?: string;
  FIREBASE_PRIVATE_KEY?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  ALLOWED_ORIGINS?: string;
  AUTHORIZED_EMAILS?: string;
  AUTHORIZED_PHONES?: string;
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_ALLOWED_HOSTNAMES?: string;
}

export interface FirebaseConfigJson {
  projectId: string;
  apiKey: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
}

export interface StudentTokenPayload {
  studentId: string;
  email: string;
  exp: number;
  iat?: number;
  typ?: 'access' | 'refresh';
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface RazorpayCredentials {
  keyId: string;
  keySecret: string;
  hasKeyId: boolean;
  hasKeySecret: boolean;
  configured: boolean;
  keyIdValid?: boolean;
  swapped?: boolean;
}

export interface WebsiteSettingsResponse {
  certificateFeeInr: number;
  domains: string[];
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  companyWebsite: string;
  signatoryName: string;
  signatoryTitle: string;
  certificateSubtitle: string;
}
