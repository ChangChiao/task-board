import { useEffect, useState } from 'react';

import { getCookie } from 'cookies-next';
import { useRecoilState } from 'recoil';

import { usePopupContext } from '@/hooks/usePopupContext';
import { userState } from '@/store/user';
import { AUTH_EXPIRED_EVENT } from '@/utils/http/axiosConfig';

// 首頁任務牆上方的 VIP 廣告；已經是 VIP 就不顯示
const Ad = () => {
  const [user] = useRecoilState(userState);
  const { setPopup } = usePopupContext();
  // 掛載後才讀 cookie（避免 SSR 和第一次 render 不一致）；有 token 但使用者還沒載入時先不顯示
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  useEffect(() => setHasToken(!!getCookie('token')), [user._id]);
  // 登入過期：cookie 已刪、user 仍是 {}，_id 不會變，要另外聽
  useEffect(() => {
    const onExpired = () => setHasToken(false);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);
  // ponytail: /user 因網路或 5xx 失敗時橫幅不顯示（此時也無法付款），重新整理才會再試
  if (hasToken === null || user.isVip || (hasToken && !user._id)) return null;
  // 付款要先登入：沒登入就先開登入彈窗
  const handleClick = () => setPopup(user._id ? 'upgrade' : 'signIn');
  return (
    <div className="px-10 mx-auto max-w-[1600px]">
      <div className="flex items-center gap-4 p-4 overflow-hidden text-white rounded-lg bg-slate-800">
        <img
          src="/assets/images/vip.jpg"
          alt=""
          className="hidden object-cover w-32 h-20 rounded sm:block"
        />
        <div className="flex-1">
          <p className="font-bold text-yellow-400">成為 VIP，任務優先曝光</p>
          <p className="text-sm text-slate-300">
            現在只要 299 元，刊登的任務會優先排在任務牆前面
          </p>
        </div>
        <button className="w-28 btn" onClick={handleClick}>
          成為VIP
        </button>
      </div>
    </div>
  );
};

export default Ad;
