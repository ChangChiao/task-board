import { useState } from 'react';

import { usePopupContext } from '../../../hooks/usePopupContext';
import PopupTemplate from './PopupTemplate';

type ConfirmProps = {
  title: string;
  message: string;
  // 成功才關窗；失敗時 axios 已提示錯誤，保留視窗讓使用者再試或取消
  onConfirm: () => Promise<void>;
};
const ConfirmPop = ({ title, message, onConfirm }: ConfirmProps) => {
  const { showPopupName, setPopup } = usePopupContext();
  const [pending, setPending] = useState<boolean>(false);
  const closePopup = () => {
    setPopup('');
  };
  const handleClick = async () => {
    if (pending) return;
    setPending(true);
    try {
      await onConfirm();
      setPopup('');
    } catch (error) {
      // 錯誤訊息由 axios interceptor 顯示
    } finally {
      setPending(false);
    }
  };
  return (
    <>
      {showPopupName === 'confirm' && (
        <PopupTemplate isSmall={true} titleName={title}>
          <div className="text-center">
            <p className="py-4">{message}</p>
            <div className="flex">
              <button className="bg-gray-500 w-36 btn" onClick={closePopup}>
                取消
              </button>
              <button
                className="ml-2 w-36 btn disabled:opacity-50"
                onClick={handleClick}
                disabled={pending}
              >
                確定
              </button>
            </div>
          </div>
        </PopupTemplate>
      )}
    </>
  );
};

export default ConfirmPop;
