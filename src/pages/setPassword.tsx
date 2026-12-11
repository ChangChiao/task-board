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
import { resetPassword, verifyEmail } from '@/utils/http/auth';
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

// 兩種信件連結共用這頁，設定好密碼後直接登入：
// 註冊驗證信 /setPassword?code=...；重設密碼信 /setPassword?token=...
const TEXT = {
  verify: {
    title: '設定密碼完成註冊',
    submit: '完成註冊',
    invalid: '驗證連結無效或已過期，請重新註冊以取得新的驗證信。',
  },
  reset: {
    title: '重設密碼',
    submit: '重設密碼',
    invalid: '重設連結無效或已過期，請重新申請忘記密碼。',
  },
};
const INVALID_MESSAGES = ['驗證連結無效', '重設連結無效或已過期'];

const SetPassword: NextPage = () => {
  const router = useRouter();
  const [, setUser] = useRecoilState(userState);
  const [linkInvalid, setLinkInvalid] = useState<boolean>(false);
  const code = typeof router.query.code === 'string' ? router.query.code : '';
  const token =
    typeof router.query.token === 'string' ? router.query.token : '';
  const text = token ? TEXT.reset : TEXT.verify;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: yupResolver(validationSchema),
  });

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      const res = token
        ? await resetPassword({ token, ...data })
        : await verifyEmail({ code, ...data });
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
      // 錯誤訊息已由 axios interceptor toast；連結過期或無效就改顯示連結無效的說明
      const message = (error as AxiosError<{ message?: string }>).response?.data
        ?.message;
      if (message && INVALID_MESSAGES.includes(message)) setLinkInvalid(true);
    }
  };

  if ((router.isReady && !code && !token) || linkInvalid) {
    return <div className="py-20 text-center text-white">{text.invalid}</div>;
  }

  return (
    <form
      className="flex flex-col w-4/5 max-w-md py-10 mx-auto text-white"
      onSubmit={handleSubmit(onSubmit)}
    >
      <Head>
        {/* 網址帶有可設定密碼的 code／token，不要經 Referer 外流 */}
        <meta name="referrer" content="no-referrer" />
      </Head>
      <h2 className="pb-6 text-xl font-bold text-center">{text.title}</h2>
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
        value={text.submit}
        type="submit"
        disabled={isSubmitting}
      />
    </form>
  );
};

export default SetPassword;
