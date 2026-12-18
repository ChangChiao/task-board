// 正式環境的後端網址（Render，#30）：在前端的 Vercel 專案設 NEXT_PUBLIC_BACKEND_URL。
// 不寫死預設值：猜錯網址會把使用者的 token 送到別人的伺服器；沒設就讓 build 失敗
const ENV_BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(
  /\/+$/,
  ''
);
if (process.env.NODE_ENV === 'production' && !ENV_BACKEND_URL) {
  throw new Error('請設定 NEXT_PUBLIC_BACKEND_URL（後端的 Render 網址）');
}
export const PRD_URL = ENV_BACKEND_URL;
export const DEV_URL = 'http://localhost:3008';
export const BACKEND_URL =
  process.env.NODE_ENV === 'development' ? `${DEV_URL}` : `${PRD_URL}`;
export const BASE_URL =
  process.env.NODE_ENV === 'development' ? `${DEV_URL}/v1` : `${PRD_URL}/v1`;
export const MENU = [
  { id: 'create', text: '我發的任務', link: '/createTask' },
  { id: 'accept', text: '我接的任務', link: '/acceptedTask' },
  { id: 'favorite', text: '收藏清單', link: '/favorite' },
  { id: 'chat', text: '聊天紀錄', link: '/chatRecord' },
  { id: 'vip', text: '成為vip', link: '/' },
  // { id: 'signIn', text: '登入', link: '/' },
];

export const TASK_STATUS = {
  '0': '進行中',
  '1': '已結束',
  '2': '已過期',
};

export const CITY_LIST = [
  { label: '臺北市', value: 'Taipei' },
  { label: '新北市', value: 'NewTaipei' },
  { label: '桃園市', value: 'Taoyuan' },
  { label: '臺中市', value: 'Taichung' },
  { label: '臺南市', value: 'Tainan' },
  { label: '高雄市', value: 'Kaohsiung' },
  { label: '基隆市', value: 'Keelung' },
  { label: '新竹市', value: 'Hsinchu' },
  { label: '新竹縣', value: 'HsinchuCounty' },
  { label: '苗栗縣', value: 'MiaoliCounty' },
  { label: '彰化縣', value: 'ChanghuaCounty' },
  { label: '南投縣', value: 'NantouCounty' },
  { label: '雲林縣', value: 'YunlinCounty' },
  { label: '嘉義縣', value: 'ChiayiCounty' },
  { label: '嘉義市', value: 'Chiayi' },
  { label: '屏東縣', value: 'PingtungCounty' },
  { label: '宜蘭縣', value: 'YilanCounty' },
  { label: '花蓮縣', value: 'HualienCounty' },
  { label: '臺東縣', value: 'TaitungCounty' },
  { label: '金門縣', value: 'KinmenCounty' },
  { label: '澎湖縣', value: 'PenghuCounty' },
  { label: '連江縣', value: 'LienchiangCounty' },
];
