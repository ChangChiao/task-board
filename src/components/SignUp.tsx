import { useState } from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import { SubmitHandler, useForm } from 'react-hook-form';
import * as Yup from 'yup';

import { signUp } from '@/utils/http/auth';

type FormValues = {
  email: string;
};

const validationSchema = Yup.object().shape({
  email: Yup.string().required('信箱為必填').email('信箱格式無效'),
});

// 註冊只填信箱；密碼在驗證信連結的 /setPassword 頁設定
const SignUp = () => {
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
      await signUp({ email: data.email });
      setSentTo(data.email);
    } catch {
      // 錯誤訊息已由 axios interceptor toast
    }
  };

  if (sentTo) {
    return (
      <div className="pt-10 text-center">
        <p className="pb-2 font-bold">驗證信已寄出</p>
        <p className="text-slate-600">
          請到 {sentTo} 收信，點選連結設定密碼即可完成註冊。
        </p>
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
          value="寄送驗證信"
          type="submit"
          disabled={isSubmitting}
        />
      </form>
    </div>
  );
};

export default SignUp;
