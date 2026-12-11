import { useEffect, useMemo, useState } from 'react';

import { toast } from 'react-toastify';

import AcceptedTaskItem from '@/components/applyTask/AcceptedTaskItem';
import ListItemSkeleton from '@/components/atoms/ListItemSkeleton';
import ConfirmPop from '@/components/atoms/popup/ConfirmPop';
import Tab from '@/components/atoms/Tab';
import { usePopupContext } from '@/hooks/usePopupContext';
import { cancelApplyTask, getUserApplyTaskList } from '@/utils/http';

const tabList = [
  { name: '進行中', id: 0 },
  { name: '已結束', id: 1 },
  { name: '已過期', id: 2 },
];

const AcceptedTask = () => {
  const [taskList, setTaskList] = useState<Task.TaskWithContact[] | []>([]);
  const [tab, setTab] = useState<number>(0);
  const [pending, setPending] = useState<boolean>(false);
  const [cancelId, setCancelId] = useState<string>('');
  const { showPopupName, setPopup } = usePopupContext();
  const askCancel = (taskId: string) => {
    setCancelId(taskId);
    setPopup('confirm');
  };
  const getList = async () => {
    setPending(true);
    const res = await getUserApplyTaskList();
    setPending(false);
    if (res.status === 'success' && res.data) {
      setTaskList(res.data);
    }
  };

  const filterTaskList = useMemo(() => {
    return taskList.filter((item) => item.status === tab);
  }, [taskList, tab]);
  useEffect(() => {
    getList();
  }, []);
  return (
    <div className="wrapper">
      <Tab tab={tab} setTab={setTab} tabList={tabList} isDark={true} />
      {pending &&
        Array.from({ length: 4 }).map((_, i) => <ListItemSkeleton key={i} />)}
      {filterTaskList.length === 0 && !pending && (
        <div className="py-2 mx-auto text-center text-slate-400">
          <span>暫無紀錄</span>
        </div>
      )}
      {filterTaskList.map((item) => (
        <AcceptedTaskItem key={item._id} {...item} onCancel={askCancel} />
      ))}
      {showPopupName === 'confirm' && (
        <ConfirmPop
          title="取消申請"
          message="確定要取消申請這個任務嗎？"
          onConfirm={async () => {
            const result = await cancelApplyTask(cancelId);
            toast(result.message);
            getList();
          }}
        />
      )}
    </div>
  );
};
export default AcceptedTask;
