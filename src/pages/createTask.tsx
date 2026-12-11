import { useCallback, useEffect, useMemo, useState } from 'react';

import { NextPage } from 'next';
import { toast } from 'react-toastify';

import ListItemSkeleton from '@/components/atoms/ListItemSkeleton';
import ApplicantPop from '@/components/atoms/popup/ApplicantPop';
import ConfirmPop from '@/components/atoms/popup/ConfirmPop';
import TaskAddPop from '@/components/atoms/popup/TaskAddPop';
import Tab from '@/components/atoms/Tab';
import CreateTaskItem from '@/components/createTask/CreateTaskItem';
import { usePopupContext } from '@/hooks/usePopupContext';
import { deleteTask, getUserCreateTaskList } from '@/utils/http/task';

const tabList = [
  { name: '進行中', id: 0 },
  { name: '已結束', id: 1 },
  { name: '已過期', id: 2 },
];

const CreateTask: NextPage = () => {
  const [tab, setTab] = useState<number>(0);
  const [pending, setPending] = useState<boolean>(false);
  const [taskId, setTaskId] = useState<string>('');
  const [taskList, setTaskList] = useState<Task.TaskWithApplicant[] | []>([]);
  const { showPopupName } = usePopupContext();
  const getList = useCallback(async () => {
    setPending(true);
    const res = await getUserCreateTaskList();
    setPending(false);
    if (res.status === 'success') {
      setTaskList(res.data as Task.TaskWithApplicant[]);
    }
  }, []);
  useEffect(() => {
    getList();
  }, []);

  const selectedTask = useMemo(() => {
    return taskList.find((item) => item._id === taskId);
  }, [taskList, taskId]);
  const applicantList = selectedTask?.applicant;

  const filterTaskList = useMemo(() => {
    return taskList.filter((item) => item.status === tab);
  }, [taskList, tab]);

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
      {filterTaskList?.map((item) => (
        <CreateTaskItem setTaskId={setTaskId} key={item._id} {...item} />
      ))}
      {applicantList && (
        <ApplicantPop applicantList={applicantList} taskId={taskId} />
      )}

      {showPopupName === 'taskEdit' && selectedTask && (
        <TaskAddPop
          key={selectedTask._id}
          task={selectedTask}
          getList={getList}
        />
      )}
      {showPopupName === 'confirm' && (
        <ConfirmPop
          title="刪除任務"
          message="您確定要刪除任務?"
          onConfirm={async () => {
            const result = await deleteTask(taskId);
            if (result.status === 'success') {
              toast('刪除成功');
              getList();
            }
          }}
        />
      )}
    </div>
  );
};
export default CreateTask;
