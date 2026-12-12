import { useEffect } from 'react';

import { AxiosError } from 'axios';
import { NextPage } from 'next';
import { useRouter } from 'next/router';
import { useRecoilState } from 'recoil';

import { userState } from '@/store/user';
import { getUser } from '@/utils/http/user';

export const CheckOrder: NextPage = () => {
  const router = useRouter();
  const [, setUser] = useRecoilState(userState);
  const orderId = router.query.id;
  const queryUser = async () => {
    try {
      const result = await getUser();
      const { status, data } = result;
      if (status === 'success') {
        setUser(data);
      }
    } catch (error) {
      const err = error as AxiosError;
      if (err?.response?.status === 401 && router.asPath !== '/') {
        router.push('/');
      }
    }
  };
  useEffect(() => {
    queryUser();
  }, []);
  // 靜態頁第一次 render 時 query 還是空的：等拿到 query 再決定顯示成功還是取消，不然取消的人會先閃一下「訂閱已完成」
  if (!router.isReady) return null;
  // 在 LINE Pay 按取消會導回這裡（後端 /linepay/cancel）
  if (router.query.status === 'cancel') {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-164px)] text-white">
        <h2 className="text-xl">已取消付款，這次沒有扣款</h2>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center h-[calc(100vh-164px)] text-white">
      <div>
        <h2 className="pb-10 text-xl">
          您的VIP訂閱已完成! 訂單編號
          <span className="pl-2 font-bold text-yellow-400">{orderId}</span>
        </h2>
        <img
          className="mx-auto h-36 w-36"
          src="/assets/images/finish.jpg"
          alt=""
        />
      </div>
    </div>
  );
};

export default CheckOrder;
