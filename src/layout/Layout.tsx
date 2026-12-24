import React, { useEffect, useCallback, useState } from 'react';

import { getCookie } from 'cookies-next';
import { useRouter } from 'next/router';
import { toast } from 'react-toastify';
import { useRecoilState } from 'recoil';

import Loading from '@/components/atoms/Loading';
import SignInPop from '@/components/atoms/popup/SignInPop';
import VipPopup from '@/components/atoms/popup/VipPopup';
import ChatContainer from '@/components/chat/ChatContainer';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import Menu from '@/components/Menu';
import { useLoadingContext } from '@/hooks/useLoadingContext';
import { useMenuContext } from '@/hooks/useMenuContext';
import { usePopupContext } from '@/hooks/usePopupContext';
import { roomState } from '@/store/room';
import { userState } from '@/store/user';
import { AUTH_EXPIRED_EVENT } from '@/utils/http/axiosConfig';
import { getUser } from '@/utils/http/user';

// 不用登入也能看的頁面
const PUBLIC_PATHS = ['/', '/setPassword', '/404'];

const Layout = ({ children }: { children: React.ReactNode }) => {
  const { showPopupName, setPopup } = usePopupContext();
  const { isShowLoading } = useLoadingContext();
  const { isShowMenu, setShowMenu } = useMenuContext();
  const [, setRoom] = useRecoilState(roomState);
  const router = useRouter();
  const [, setUser] = useRecoilState(userState);
  useEffect(() => {
    if (isShowMenu) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  }, [isShowMenu]);
  // 換頁就關掉彈窗：彈窗狀態是全域的，不關的話會帶到下一頁（例如確認視窗少了要操作的任務）
  useEffect(() => {
    setPopup('');
  }, [router.pathname]);

  // 每次換頁都檢查：沒登入不能停在需要登入的頁面（含登出後按上一頁）。
  // 檢查過的頁面才 render，避免頁面先打 API、閃一下才被導走
  const isPublic = PUBLIC_PATHS.includes(router.pathname);
  const [checkedPath, setCheckedPath] = useState<string>('');
  useEffect(() => {
    if (!getCookie('token') && !PUBLIC_PATHS.includes(router.pathname)) {
      router.replace('/');
      return;
    }
    setCheckedPath(router.pathname);
  }, [router.pathname]);

  const queryUser = useCallback(async () => {
    // 沒有 token 就是沒登入：不用打 API（否則每個訪客都會看到「請重新登入」）
    if (!getCookie('token')) return;
    try {
      const result = await getUser();
      const { status, data } = result;
      if (status === 'success') {
        setUser(data);
      }
    } catch (error) {
      // 401（登入過期）由下面的 AUTH_EXPIRED_EVENT 處理
    }
  }, [setUser]);

  // 登入過期（axios 已清掉 token）：清使用者、提示一次、需要登入的頁面導回首頁
  useEffect(() => {
    const onExpired = () => {
      setUser({});
      setRoom([]);
      setShowMenu(false);
      toast.error('請重新登入', { toastId: AUTH_EXPIRED_EVENT });
      if (!PUBLIC_PATHS.includes(router.pathname)) router.replace('/');
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [router.pathname]);

  useEffect(() => {
    queryUser();
  }, [queryUser]);

  const renderComp = () => {
    switch (showPopupName) {
      case 'signIn':
        return <SignInPop />;
      case 'upgrade':
        return <VipPopup />;
      default:
        return null;
    }
  };
  return (
    <div className="h-screen">
      <Header />
      {isShowMenu && <Menu />}
      <main className="min-h-[calc(100%-150px)] mt-20 md:mt-0">
        {isPublic || checkedPath === router.pathname ? children : <Loading />}
      </main>
      <Footer />
      {renderComp()}
      <ChatContainer />
      {isShowLoading && <Loading />}
    </div>
  );
};

export default Layout;
