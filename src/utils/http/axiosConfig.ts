import axios from 'axios';
import { deleteCookie, getCookie } from 'cookies-next';
import { toast } from 'react-toastify';

import { BASE_URL } from '../../config';

export const AUTH_EXPIRED_EVENT = 'auth-expired';

// 後端驗 token 失敗的訊息（auth middleware 與 socket 都用這句）
export const TOKEN_INVALID_MESSAGE = '請重新登入';

// 帶的是目前的 token 卻被拒 = 登入過期：清掉 token，交給 Layout 清使用者、提示一次。
// 其他情況（登入前/登出前發出的舊請求）不算，避免清掉新 token 或登出後又跳提示
export const handleAuthExpired = (sentToken?: string) => {
  const token = getCookie('token');
  if (!token || sentToken !== token) return false;
  deleteCookie('token');
  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  return true;
};

const service = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

axios.defaults.withCredentials = true;

service.interceptors.request.use(
  (config) => {
    const token = getCookie('token');
    if (token) {
      // eslint-disable-next-line no-param-reassign
      config.headers!.authorization = `Bearer ${token}`;
    }
    const params = config.data?.params;
    if (!params) {
      return config;
    }
    Object.keys(params).forEach((vo) => {
      if (!params[vo]) delete params[vo];
    });
    return config;
  },
  (error) => {
    return error;
  }
);

service.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const errorMsg = error.response?.data?.message;
    if (error.response?.status === 401 && errorMsg === TOKEN_INVALID_MESSAGE) {
      const sentAuth: string | undefined = error.config?.headers?.authorization;
      const sentToken = sentAuth?.replace(/^Bearer /, '');
      // 過期由 Layout 提示；舊請求不提示；從頭到尾沒 token 的訪客照常提示
      if (handleAuthExpired(sentToken) || sentToken || getCookie('token')) {
        return Promise.reject(error);
      }
    }
    if (errorMsg) toast.error(errorMsg);
    // eslint-disable-next-line prefer-promise-reject-errors
    return Promise.reject(error);
  }
);

export default service;
