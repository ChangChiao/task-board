import { useState } from 'react';

import { InView } from 'react-intersection-observer';

import { usePopupContext } from '@/hooks/usePopupContext';

import Card from './atoms/Card';
import CardSkeleton from './atoms/CardSkeleton';
import CardPopup from './atoms/popup/CardPopup';

const CardWall = ({
  data,
  hasMore = false,
  loadedPages = 0,
  onLoadMore,
}: {
  data: Task.TaskAPIResponse<Task.TaskDetail> | undefined;
  // 無限捲動：還有下一頁時，捲到列表底部會呼叫 onLoadMore
  hasMore?: boolean;
  // 每載完一頁換 key 重掛，底部還在畫面內就會再觸發（新頁全是重複的也不會卡住）
  loadedPages?: number;
  onLoadMore?: () => void;
}) => {
  const [detail, setDetail] = useState<Task.TaskDetail | undefined>(undefined);
  const { showPopupName } = usePopupContext();

  if (!data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 justify-around p-10 mx-auto max-w-[1600px]">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const list = data.data ?? [];

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 justify-around p-10 mx-auto max-w-[1600px]">
        {list.map((item: Task.TaskDetail) => (
          <Card key={item._id} {...item} setDetail={setDetail} />
        ))}
        {showPopupName === 'card' && detail && <CardPopup {...detail} />}
      </div>
      {hasMore && onLoadMore && (
        <InView
          key={loadedPages}
          rootMargin="400px"
          onChange={(inView) => inView && onLoadMore()}
          className="flex justify-center pb-10"
        >
          <span className="text-slate-400">載入中…</span>
        </InView>
      )}
      {list.length === 0 && (
        <div className="text-center text-slate-300">暫無資料</div>
      )}
    </div>
  );
};

export default CardWall;
