import { NextPage } from 'next';
import Link from 'next/link';

const NotFound: NextPage = () => {
  return (
    <div className="flex flex-col items-center justify-center py-32 text-white">
      <p className="text-6xl font-bold text-cyan-500">404</p>
      <p className="py-6 text-lg">找不到這個頁面</p>
      <Link href="/">
        <a className="flex items-center justify-center btn w-36">回首頁</a>
      </Link>
    </div>
  );
};

export default NotFound;
