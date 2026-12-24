import { useCallback, useEffect, useState } from 'react';

import { setCookie } from 'cookies-next';
import { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import useSWRInfinite from 'swr/infinite';

import Ad from '@/components/Ad';
import AddButton from '@/components/atoms/button/AddButton';
import TaskAddPop from '@/components/atoms/popup/TaskAddPop';
import CardWall from '@/components/CardWall';
import SearchBar from '@/components/SearchBar';
import { usePopupContext } from '@/hooks/usePopupContext';
import { genQueryStr } from '@/utils';
import { getAllTask } from '@/utils/http';

export const getServerSideProps: GetServerSideProps = async ({
  req,
  res,
  query,
}) => {
  if (query.token) {
    setCookie('token', query.token, { req, res });
  }
  return { props: {} };
};

const PAGE_SIZE = 12;

const Index = () => {
  const router = useRouter();
  const { query: q } = router;
  const {
    data: pages,
    error,
    mutate,
    size,
    setSize,
  } = useSWRInfinite(
    (pageIndex, prev: Task.TaskAPIResponse<Task.TaskDetail> | null) => {
      // 上一頁不滿一頁 = 沒有下一頁了
      if (prev && (prev.data?.length ?? 0) < PAGE_SIZE) return null;
      return [
        '/task/all',
        pageIndex + 1,
        q.sortBy,
        q.sortOrder,
        q.city,
        q.keyword,
      ];
    },
    (_url: string, page: number) =>
      getAllTask({ ...q, page: String(page), limit: String(PAGE_SIZE) })
  );
  // 換頁之間有新任務或排序變動，offset 分頁會讓同一筆出現在兩頁：依 _id 去重。
  // ponytail: 往回移的任務仍可能漏掉一筆；要完全正確需改成 cursor 分頁（sort key + _id）
  const data = pages && {
    ...pages[pages.length - 1]!,
    data: pages
      .flatMap((page) => page.data ?? [])
      .filter((t, i, all) => all.findIndex((x) => x._id === t._id) === i),
  };
  const lastPage = pages?.[pages.length - 1];
  const hasMore = !error && (lastPage?.data?.length ?? 0) === PAGE_SIZE;
  // 已載入的頁數追上 size 才載下一頁，避免重複觸發
  const loadMore = () => {
    if (pages?.length === size) setSize(size + 1);
  };
  const [searchText, setSearchText] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [sortType, setSortType] = useState<string>('');
  const { showPopupName } = usePopupContext();

  const refreshData = async (query: string = '') => {
    router.push(router.pathname + query, undefined, { shallow: true });
    await mutate();
  };

  const queryCardList = useCallback(
    async (keyword?: string) => {
      const sortBy = sortType.split('_')[0]!;
      const sortOrder = sortType.split('_')[1]!;
      const param = {
        sortBy,
        sortOrder,
        city,
        keyword: keyword ?? searchText,
      };
      const query = `?${genQueryStr(param)}`;
      refreshData(query);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [city, sortType]
  );

  useEffect(() => {
    queryCardList();
  }, [city, sortType, queryCardList]);

  return (
    <>
      <SearchBar
        searchText={searchText}
        setSearchText={setSearchText}
        city={city}
        setCity={setCity}
        sortType={sortType}
        setSortType={setSortType}
        queryCardList={queryCardList}
      />
      <Ad />
      <CardWall
        data={data}
        hasMore={hasMore}
        loadedPages={pages?.length}
        onLoadMore={loadMore}
      />
      {error && (
        <div className="flex justify-center pb-10">
          <button className="btn" onClick={() => mutate()}>
            載入失敗，點此重試
          </button>
        </div>
      )}
      <AddButton />
      {showPopupName === 'taskAdd' && <TaskAddPop getList={refreshData} />}
    </>
  );
};
export default Index;
