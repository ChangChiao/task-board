import { createContext, useContext, useState } from 'react';

type PopupType = {
  showPopupName: string;
  setPopup: (value: string) => void;
};

const Context = createContext<PopupType>({} as PopupType);

export const PopupContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [showPopupName, setPopup] = useState<string>('');
  return (
    <Context.Provider value={{ showPopupName, setPopup }}>
      {children}
    </Context.Provider>
  );
};

export const usePopupContext = () => {
  const popupContext = useContext(Context);
  return popupContext;
};
