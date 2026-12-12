import { useState } from 'react';

import clsx from 'clsx';
import { useRouter } from 'next/router';

const errorList = {
  large: '圖片檔案過大，僅限 1mb 以下檔案',
  fileName: '圖片格式錯誤，僅限 JPG、PNG 圖片',
};
const imgType = ['image/jpeg', 'image/png'];

type UploadFileProp = {
  setUploadFile: (value: File | null) => void;
};

const UploadFile = ({ setUploadFile }: UploadFileProp) => {
  const [showError, setShowError] = useState<String>('');
  const router = useRouter();
  const uploadImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const inputRef = event.target as HTMLInputElement;
    const file = inputRef.files?.[0];
    const error =
      file &&
      ((!imgType.includes(file.type) && errorList.fileName) ||
        (file.size > 1024 * 1024 && errorList.large));
    // 不合格就清掉，不留著上一張合格的圖或這次選的檔名
    if (error) inputRef.value = '';
    setShowError(error || '');
    setUploadFile(file && !error ? file : null);
  };

  return (
    <div>
      <label
        className={clsx(
          'block mb-2 text-sm font-medium',
          router.pathname === '/userInfo' ? 'text-white' : 'text-gray-900'
        )}
        htmlFor="file_input"
      >
        上傳圖片
      </label>
      <input
        onChange={uploadImage}
        className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none "
        id="file_input"
        type="file"
        accept="image/jpeg,image/png"
      />
      {showError && <span className="text-sm text-red-500">{showError}</span>}
    </div>
  );
};

export default UploadFile;
