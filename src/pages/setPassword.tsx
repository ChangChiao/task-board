import { useState } from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import { AxiosError } from 'axios';
import { setCookie } from 'cookies-next';
import { NextPage } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useRecoilState } from 'recoil';
import * as Yup from 'yup';

import { userState } from '@/store/user';
import { verifyEmail } from '@/utils/http/auth';
import { getUser } from '@/utils/http/user';

type FormValues = {
  password: string;
  confirmPassword: string;
};

const validationSchema = Yup.object().shape({
  password: Yup.string()
    .required('密碼為必填')
    .min(8, '密碼至少為8個字元')
    .max(16, '密碼不可超過16個字元')
    .matches(/[a-zA-Z]/, '密碼需包含英文字母')
    .matches(/\d/, '密碼需包含數字'),
  confirmPassword: Yup.string()
    .required('確認密碼為必填')
    .oneOf([Yup.ref('password'), null], '密碼不一致'),
});

// 驗證信連結：/setPassword?code=...，設定密碼後完成註冊並直接登入
const SetPassword: NextPage = () => {
  const router = useRouter();
  const [, setUser] = useRecoilState(userState);
  const [linkInvalid, setLinkInvalid] = useState<boolean>(false);
  const code = typeof router.query.code === 'string' ? router.query.code : '';
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: yupResolver(validationSchema),
  });

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      const res = await verifyEmail({ code, ...data });
      // cookie 跟 refresh token 一樣久（關掉瀏覽器不會登出）；access token 過期時
      // API 回 401，axios interceptor 會清掉 cookie 並提示重新登入
      setCookie('token', res.data.tokens.access.token, {
        expires: new Date(res.data.tokens.refresh.expires),
      });
      const userRes = await getUser();
      setUser(userRes.data);
      toast(res.message);
      router.replace('/');
    } catch (error) {
      // 錯誤訊息已由 axios interceptor toast；連結過期或無效就改顯示重新註冊的說明
      const message = (error as AxiosError<{ message?: string }>).response?.data
        ?.message;
      if (message === '驗證連結無效') setLinkInvalid(true);
    }
  };

  if ((router.isReady && !code) || linkInvalid) {
    return (
      <div className="py-20 text-center text-white">
        驗證連結無效或已過期，請重新註冊以取得新的驗證信。
      </div>
    );
  }

  return (
    <form
      className="flex flex-col w-4/5 max-w-md py-10 mx-auto text-white"
      onSubmit={handleSubmit(onSubmit)}
    >
      <Head>
        {/* 網址帶有可設定密碼的 code，不要經 Referer 外流 */}
        <meta name="referrer" content="no-referrer" />
      </Head>
      <h2 className="pb-6 text-xl font-bold text-center">設定密碼完成註冊</h2>
      <label className="py-2" htmlFor="password">
        密碼
      </label>
      <input
        id="password"
        className="text-black field"
        type="password"
        {...register('password')}
      />
      {errors.password?.message && (
        <span className="text-sm text-red-500">{errors.password?.message}</span>
      )}
      <label className="py-2" htmlFor="confirmPassword">
        確認密碼
      </label>
      <input
        id="confirmPassword"
        className="text-black field"
        type="password"
        {...register('confirmPassword')}
      />
      {errors.confirmPassword?.message && (
        <span className="text-sm text-red-500">
          {errors.confirmPassword?.message}
        </span>
      )}
      <input
        className="mt-4 btn"
        value="完成註冊"
        type="submit"
        disabled={isSubmitting}
      />
    </form>
  );
};

export default SetPassword;
