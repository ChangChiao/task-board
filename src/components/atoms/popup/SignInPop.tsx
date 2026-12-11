import { useMemo, useState } from 'react';

import SignIn from '../../SignIn';
import SignUp from '../../SignUp';
import Tab from '../Tab';
import PopupTemplate from './PopupTemplate';

const tabList = [
  { id: 0, name: '登入' },
  { id: 1, name: '註冊' },
];

const SignInPop = () => {
  const [tab, setTab] = useState<number>(0);
  const [forgot, setForgot] = useState<boolean>(false);
  const popTitle = useMemo(() => {
    if (forgot) return '忘記密碼';
    return tabList.find((item) => item.id === tab)?.name as string;
  }, [tab, forgot]);
  const changeTab = (id: number) => {
    setForgot(false);
    setTab(id);
  };
  return (
    <>
      <PopupTemplate titleName={popTitle}>
        {forgot && <SignUp mode="forgot" />}
        {!forgot && tab === 0 && <SignIn onForgot={() => setForgot(true)} />}
        {!forgot && tab === 1 && <SignUp />}
        <div className="absolute left-0 right-0 bottom-5">
          <Tab
            style="justify-center"
            tab={forgot ? -1 : tab}
            setTab={changeTab}
            tabList={tabList}
          />
        </div>
      </PopupTemplate>
    </>
  );
};

export default SignInPop;
