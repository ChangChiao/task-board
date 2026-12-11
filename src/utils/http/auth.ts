import service from './axiosConfig';

const AUTH_PATH = `/auth`;

interface SignInParam {
  email: string;
  password: string;
}

interface SignUpParam {
  email: string;
}

interface VerifyEmailParam {
  code: string;
  password: string;
  confirmPassword: string;
}

interface ResetPasswordParam {
  token: string;
  password: string;
  confirmPassword: string;
}

interface EmailParam {
  email: string;
}

interface AuthResponse extends Api.ApiResponse {
  data: {
    user: User.UserInfo;
    tokens: {
      access: { token: string; expires: string };
      refresh: { token: string; expires: string };
    };
  };
}

export const signIn = async (param: SignInParam) =>
  service.post<SignInParam, AuthResponse>(`${AUTH_PATH}/login`, param);

export const signUp = async (param: SignUpParam) =>
  service.post<SignUpParam, Api.ApiResponse>(`${AUTH_PATH}/register`, param);

// 驗證信連結進來設定密碼，成功後直接登入
export const verifyEmail = async (param: VerifyEmailParam) =>
  service.post<VerifyEmailParam, AuthResponse>(
    `${AUTH_PATH}/verify-email`,
    param
  );

export const signOut = async () => service.post(`${AUTH_PATH}/logout`);

export const forgotPassword = async (param: EmailParam) =>
  service.post<EmailParam, Api.ApiResponse>(
    `${AUTH_PATH}/forgot-password`,
    param
  );

// 重設密碼信連結進來設定新密碼，成功後直接登入
export const resetPassword = async (param: ResetPasswordParam) =>
  service.post<ResetPasswordParam, AuthResponse>(
    `${AUTH_PATH}/reset-password`,
    param
  );

export const sendEmailVerify = async (param: EmailParam) =>
  service.post(`${AUTH_PATH}/send-verification-email`, param);
