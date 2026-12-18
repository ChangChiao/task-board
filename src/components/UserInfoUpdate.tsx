import { useEffect, useState } from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import { AxiosError } from 'axios';
import { SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useRecoilState } from 'recoil';
import * as Yup from 'yup';

import { userState } from '@/store/user';
import { patchUser } from '@/utils/http/user';

import Avatar from './atoms/Avatar';
import UploadFile from './UploadFile';

type FormValues = {
  name: string;
  contact: string;
};

const validationSchema = Yup.object().shape({
  name: Yup.string().required('暱稱為必填'),
  contact: Yup.string().required('聯絡方式為必填'),
});

const UserInfoUpdate = () => {
  const [avatar, setAvatar] = useState<string>('');
  const [file, setUploadFile] = useState<File | null>(null);
  // 換 key 讓 UploadFile 重新掛載，清掉 <input type="file"> 的值，才能再選同一張圖
  const [uploadKey, setUploadKey] = useState<number>(0);
  const resetUpload = () => {
    setUploadFile(null);
    setUploadKey((k) => k + 1);
  };
  const [user, setUser] = useRecoilState(userState);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: yupResolver(validationSchema),
  });

  const onSubmit: SubmitHandler<FormValues> = async (data: FormValues) => {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('contact', data.contact);
    if (file) {
      formData.append('avatar', file);
    }
    let res;
    try {
      res = await patchUser(formData);
    } catch (error) {
      // 後端有回 message 時 axios interceptor 已經 toast 過
      if (
        !(error as AxiosError<{ message?: string }>).response?.data?.message
      ) {
        toast.error('更新失敗，請稍後再試');
      }
      setAvatar(user.avatar!);
      resetUpload();
      return;
    }
    const {
      data: { name, contact, avatar: newAvatar },
      message,
      status,
    } = res;
    if (status === 'success') {
      setUser({
        ...user,
        name,
        contact,
        avatar: newAvatar,
      });
      resetUpload();
    }
    toast(message);
  };

  useEffect(() => {
    setAvatar(user.avatar!);
    reset({
      name: user.name,
      contact: user.contact,
    });
  }, [user]);

  useEffect(() => {
    if (file) {
      const binaryData = [];
      binaryData.push(file as Blob);
      const url = window.URL.createObjectURL(new Blob(binaryData));
      setAvatar(url);
    } else {
      // 圖片被清掉（例如選了不合格的檔案）：預覽回到目前的頭像
      setAvatar(user.avatar ?? '');
    }
  }, [file]);

  return (
    <form
      className="flex flex-col w-4/5 mx-auto"
      onSubmit={handleSubmit(onSubmit)}
    >
      <div className="flex items-center justify-center pt-10">
        <Avatar size={80} image={avatar} />
      </div>
      <UploadFile key={uploadKey} setUploadFile={setUploadFile} />
      <label className="py-4 text-white" htmlFor="name">
        名稱
      </label>
      <input id="name" className="field" {...register('name')} />
      {errors.name?.message && (
        <span className="text-sm text-red-500">{errors.name?.message}</span>
      )}
      <label className="py-4 text-white" htmlFor="name">
        聯絡方式
      </label>
      <textarea {...register('contact')} cols={30} rows={10}></textarea>
      {errors.contact?.message && (
        <span className="text-sm text-red-500">{errors.contact?.message}</span>
      )}
      <input className="mt-2 btn" value="送出" type="submit" />
    </form>
  );
};

export default UserInfoUpdate;
