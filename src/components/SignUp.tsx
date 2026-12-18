import { useState } from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import { SubmitHandler, useForm } from 'react-hook-form';
import * as Yup from 'yup';

import { forgotPassword, signUp } from '@/utils/http/auth';

type FormValues = {
  email: string;
};

const validationSchema = Yup.object().shape({
  email: Yup.string().required('信箱為必填').email('信箱格式無效'),
});

// 只填信箱、寄出連結，到 /setPassword 設定密碼：
// signUp = 註冊驗證信；forgot = 忘記密碼的重設信
const MODES = {
  signUp: {
    request: signUp,
    submitText: '寄送驗證信',
    sentTitle: '驗證信已寄出',
    sentText: (email: string) =>
      `請到 ${email} 收信，點選連結設定密碼即可完成註冊。`,
  },
  forgot: {
    request: forgotPassword,
    submitText: '寄送重設密碼信',
    sentTitle: '重設密碼信已寄出',
    sentText: (email: string) =>
      `如果 ${email} 有註冊，會收到重設密碼信，請點選信中的連結設定新密碼。`,
  },
};

const SignUp = ({ mode = 'signUp' }: { mode?: keyof typeof MODES }) => {
  const { request, submitText, sentTitle, sentText } = MODES[mode];
  const [sentTo, setSentTo] = useState<string>('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: yupResolver(validationSchema),
  });
  const onSubmit: SubmitHandler<FormValues> = async (data: FormValues) => {
    try {
      await request({ email: data.email });
      setSentTo(data.email);
    } catch {
      // 錯誤訊息已由 axios interceptor toast
    }
  };

  if (sentTo) {
    return (
      <div className="pt-10 text-center">
        <p className="pb-2 font-bold">{sentTitle}</p>
        <p className="text-slate-600">{sentText(sentTo)}</p>
        <button className="mt-6 btn w-36" onClick={() => setSentTo('')}>
          重新寄送
        </button>
      </div>
    );
  }

  return (
    <div className="pt-2">
      <form className="flex flex-col" onSubmit={handleSubmit(onSubmit)}>
        <label htmlFor="email">信箱</label>
        <input
          id="email"
          className="field"
          placeholder="email"
          type="text"
          {...register('email')}
        />
        {errors.email?.message && (
          <span className="text-sm text-red-500">{errors.email?.message}</span>
        )}
        <input
          className="mt-2 btn"
          value={submitText}
          type="submit"
          disabled={isSubmitting}
        />
      </form>
    </div>
  );
};

export default SignUp;
