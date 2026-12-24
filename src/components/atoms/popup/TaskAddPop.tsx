import { useState } from 'react';

import { yupResolver } from '@hookform/resolvers/yup';
import DatePicker from 'react-datepicker';
import { Resolver, SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import * as Yup from 'yup';

import 'react-datepicker/dist/react-datepicker.css';
import { useLoadingContext } from '../../../hooks/useLoadingContext';
import { usePopupContext } from '../../../hooks/usePopupContext';
// eslint-disable-next-line import/no-cycle
import { addTask, updateTask } from '../../../utils/http';
import UploadFile from '../../UploadFile';
import CitySelect from '../CitySelect';
import PopupTemplate from './PopupTemplate';

const validationSchema = Yup.object().shape({
  title: Yup.string().max(100, '標題最多 100 字').required('標題為必填'),
  reward: Yup.number()
    .min(170)
    .max(99999999, '酬勞最多 99,999,999')
    .required('酬勞為必填'),
  description: Yup.string()
    .max(2000, '內容最多 2000 字')
    .required('內容為必填'),
});

// 截止日算到當天結束，選今天也不會已經過期
const endOfDay = (date: Date) => {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
};

type TaskAddPopProps = {
  getList: () => void;
  // 有帶 task 就是編輯：表單帶入原本的值，封面可以不換
  task?: Task.TaskDetail;
};

const TaskAddPop = ({ getList, task }: TaskAddPopProps) => {
  const { showPopupName, setPopup } = usePopupContext();
  const { setLoading } = useLoadingContext();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Task.TaskCreate>({
    // schema 只驗證部分欄位，其他欄位原樣保留
    resolver: yupResolver(
      validationSchema
    ) as unknown as Resolver<Task.TaskCreate>,
    defaultValues: task && {
      title: task.title,
      reward: task.reward,
      description: task.description,
    },
  });
  const [file, setUploadFile] = useState<File | null>(null);
  const [endDate, setEndDate] = useState<Date>(
    task ? new Date(task.expire) : endOfDay(new Date())
  );
  const [city, setCity] = useState<string>(task?.city ?? 'Taipei');
  const [unit, setUnit] = useState<string>(String(task?.unit ?? 0));
  const onSubmit: SubmitHandler<Task.TaskCreate> = async (data) => {
    const { title, reward, description } = data;
    const formData = new FormData();
    if (file) {
      formData.append('cover', file);
    } else if (!task) {
      toast.error('請上傳封面照！');
      return;
    }
    formData.append('title', title);
    formData.append('reward', reward.toString());
    formData.append('description', description);
    // 編輯時沒改截止日就不送（已過期但排程還沒結案的任務，也能改其他欄位）
    if (!task || endDate.getTime() !== new Date(task.expire).getTime()) {
      formData.append('expire', endDate.toISOString());
    }
    formData.append('city', city);
    formData.append('unit', unit.toString());
    setLoading(true);
    try {
      const res = task
        ? await updateTask(task._id, formData)
        : await addTask(formData);

      if (res?.status === 'success') {
        getList();
        toast(res.message);
        setPopup('');
      }
    } catch (error) {
      setPopup('');
    } finally {
      setLoading(false);
    }
  };

  const handleCityChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setCity(event.target.value);
  };

  const handleUnitChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setUnit(event.target.value);
  };
  return (
    <>
      {showPopupName === (task ? 'taskEdit' : 'taskAdd') && (
        <PopupTemplate titleName={task ? '編輯任務' : '新增任務'}>
          <form action="" onSubmit={handleSubmit(onSubmit)}>
            <label htmlFor="title">標題</label>
            <input
              id="title"
              className="field"
              placeholder="標題"
              maxLength={100}
              {...register('title')}
            />
            {errors.title?.message && (
              <p className="text-sm text-red-500">{errors.title?.message}</p>
            )}
            <label htmlFor="unit">計費方式</label>
            <select
              onChange={handleUnitChange}
              value={unit}
              className="ml-2"
              name=""
              id="unit"
            >
              <option value="0">一次</option>
              <option value="1">一小時</option>
            </select>
            <div>
              <label htmlFor="reward">酬勞</label>
              <input
                id="reward"
                maxLength={8}
                className="field"
                placeholder="酬勞"
                {...register('reward')}
              />
            </div>
            {errors.reward?.message && (
              <p className="text-sm text-red-500">{errors.reward?.message}</p>
            )}
            <label htmlFor="description">工作內容描述</label>
            <textarea
              id="description"
              placeholder="描述"
              className="w-full p-1"
              maxLength={2000}
              {...register('description')}
            />
            {errors.description?.message && (
              <p className="text-sm text-red-500">
                {errors.description?.message}
              </p>
            )}
            <div className="flex py-2">
              <span className="block w-20 font-bold text-slate-700">
                截止日
              </span>
              <DatePicker
                selected={endDate}
                minDate={new Date()}
                // 清空輸入框時 date 是 null：保留原本的截止日
                onChange={(date: Date | null) =>
                  date && setEndDate(endOfDay(date))
                }
              />
            </div>
            <div className="mb-2">
              <span className="pr-2 font-bold">地區</span>
              <CitySelect city={city} handleCityChange={handleCityChange} />
            </div>
            <UploadFile setUploadFile={setUploadFile} />
            <input className="my-3 cursor-pointer btn" type="submit" />
          </form>
        </PopupTemplate>
      )}
    </>
  );
};

export default TaskAddPop;
