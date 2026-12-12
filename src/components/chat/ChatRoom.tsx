import { useState, useRef, useEffect } from 'react';

import clsx from 'clsx';
import { useRouter } from 'next/router';
import { AiOutlineClose, AiOutlineMinus, AiOutlinePlus } from 'react-icons/ai';
import { MdArrowBackIosNew } from 'react-icons/md';
import { toast } from 'react-toastify';
import { useRecoilState } from 'recoil';
import io, { Socket } from 'socket.io-client';

import { BACKEND_URL } from '@/config';
import { roomState } from '@/store/room';
import { userState } from '@/store/user';
import { getCookie } from '@/utils/cookie';
import {
  handleAuthExpired,
  TOKEN_INVALID_MESSAGE,
} from '@/utils/http/axiosConfig';

import Avatar from '../atoms/Avatar';
import ChatLoading from './ChatLoading';
import ChatRoomInputBox from './ChatRoomInputBox';
import ChatRoomMessage from './ChatRoomMessage';

// 和後端 socket.service 的訊息一致
const NOT_MEMBER_MESSAGE = '無法進入這個聊天室';
const CHAT_UNAVAILABLE_MESSAGE = '聊天室暫時無法連線，請稍後再試';

type ChatRoomProps = Chat.RoomState & {
  // 手機版整頁的聊天室（Layout 的 ChatContainer 也會掛一個，只讓這個負責換頁）
  isPage?: boolean;
};

const ChatRoom = ({ roomId, name, avatar, isOpen, isPage }: ChatRoomProps) => {
  const router = useRouter();
  // 每個聊天視窗各自一條連線（原本共用一個變數，關掉一個視窗會斷到別的視窗）
  const socketRef = useRef<Socket | null>(null);
  const [room, setRoom] = useRecoilState(roomState);
  let timer: ReturnType<typeof setTimeout>;
  const msgEl = useRef<HTMLDivElement>(null);
  const [user] = useRecoilState(userState);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [typingFlag, setTypingFlag] = useState<boolean>(false);
  const [messageList, setMessageList] = useState<Chat.Msg[]>([]);
  const messageRef = useRef(messageList);
  const [newMsgFlag, setNewMsgFlag] = useState<boolean>(false);
  const fetchAllFlag = useRef<boolean>(false);
  const scrollRecord = useRef<number>(0);
  const latestFlagHistory = useRef<boolean>(false);
  const latestUser = useRef<Partial<User.UserInfo>>(user);

  useEffect(() => {
    latestUser.current = user;
  }, [user]);

  const getHistory = () => {
    if (fetchAllFlag.current) return;
    const info = {
      lastTime: messageRef.current?.[0]?.createdAt,
    };
    setIsLoading(true);
    socketRef.current?.emit('history', info);
  };

  const endTyping = () => {
    socketRef.current?.emit('typing', false);
  };

  const userTyping = (key: string) => {
    if (key === 'Enter') {
      endTyping();
      return;
    }
    socketRef.current?.emit('typing', true);
    clearTimeout(timer);
    timer = setTimeout(() => {
      endTyping();
    }, 1500);
  };

  const sendMessage = (msg: string) => {
    const sendMsg = {
      message: msg,
      sender: user._id,
    };
    socketRef.current?.emit('chatMessage', sendMsg);
  };

  const scrollBottom = async () => {
    setNewMsgFlag(false);
    msgEl.current!.scrollTop = msgEl.current!.scrollHeight;
  };

  const closeRoom = () => {
    const keepRoom = room.filter(
      (item: Chat.RoomState) => item.roomId !== roomId
    );
    setRoom(keepRoom);
  };

  const handleOpen = () => {
    const updatedRoom = room.map((item: Chat.RoomState) => {
      if (item.roomId === roomId) {
        return {
          ...item,
          isOpen: !item.isOpen,
        };
      }
      return item;
    });
    setRoom(updatedRoom);
  };

  const detectTop = () => {
    if (!msgEl.current) return;
    msgEl.current.addEventListener(
      'scroll',
      () => {
        if (msgEl.current?.scrollTop === 0) {
          scrollRecord.current = msgEl.current!.scrollHeight;
          getHistory();
        }
      },
      false
    );
  };

  const scrollToCorrect = async () => {
    if (!msgEl.current) return;
    msgEl.current.scrollTop = msgEl.current.scrollHeight - scrollRecord.current;
  };

  const toPrevPage = () => {
    router.back();
    setRoom([]);
  };

  useEffect(() => {
    const token = getCookie('token');
    if (!token) {
      toast.error('請先登入喔！');
      router.push('/');
    }
    // socket初始化
    // token 只放 auth，不放 query（網址會進 log）
    const socket = io(`${BACKEND_URL}/chat`, {
      query: {
        room: roomId,
      },
      auth: {
        token,
      },
    });
    socketRef.current = socket;
    let retryTimer: ReturnType<typeof setTimeout>;

    // 接收到別人傳的訊息
    socket.on('chatMessage', (msg) => {
      messageRef.current = [...messageRef.current, msg];
      setMessageList(messageRef.current);

      if (!msgEl.current) return;
      if (
        msgEl.current.scrollHeight - msgEl.current.scrollTop >
        msgEl.current.clientHeight
      ) {
        if (latestUser.current?._id !== msg.sender) {
          setNewMsgFlag(true);
        }
      } else {
        scrollBottom();
      }
    });

    // 接收歷史訊息
    socket.on('history', (msgList) => {
      setIsLoading(false);
      messageRef.current = [...msgList, ...messageRef.current];
      setMessageList(messageRef.current);
      if (msgList.length < 30) {
        fetchAllFlag.current = true;
      }
      if (!latestFlagHistory.current) {
        scrollBottom();
        latestFlagHistory.current = true;
      } else {
        scrollToCorrect();
      }
      // 滾輪調整
    });
    socket.on('typing', (boolean) => {
      setTypingFlag(boolean);
    });

    // 接收錯誤
    // 握手被拒（後端 auth middleware 回「請重新登入」）= token 過期
    // 不是這個聊天室的成員（後端拒絕連線，不會自動重連）：顯示原因並關掉這個聊天視窗。
    // 其他 connect_error 多半是網路問題，socket.io 會自己重連，不處理
    socket.on('connect_error', (error) => {
      if (error.message === TOKEN_INVALID_MESSAGE) handleAuthExpired(token);
      // 後端查詢失敗：保留視窗，過幾秒自己重連（中介層拒絕後 socket.io 不會自動重連）
      if (error.message === CHAT_UNAVAILABLE_MESSAGE) {
        toast.error(error.message, { toastId: CHAT_UNAVAILABLE_MESSAGE });
        retryTimer = setTimeout(() => socket.connect(), 5000);
      }
      if (error.message === NOT_MEMBER_MESSAGE) {
        toast.error(error.message, { toastId: NOT_MEMBER_MESSAGE });
        setRoom((rooms: Chat.RoomState[]) =>
          rooms.filter((item) => item.roomId !== roomId)
        );
        if (isPage) router.back();
      }
    });

    // 送訊息、讀歷史訊息失敗：只提示，不離開
    socket.on('chatError', (message) => {
      setIsLoading(false); // 讀歷史訊息失敗時收掉「載入中」，往上捲可以再試
      toast.error(message, { toastId: 'chatError' });
    });

    socket.on('error', (error) => {
      toast.error(error);
      router.push('/');
    });

    detectTop();

    return () => {
      clearTimeout(retryTimer);
      socket.emit('leaveRoom', roomId);
      socket.off();
      socket.disconnect();
      clearTimeout(timer);
    };
  }, []);

  return (
    <div
      className={clsx(
        'pointer-events-auto lg:ml-4 lg:w-[338px] overflow-hidden h-screen lg:h-[455px] rounded-tl-lg rounded-tr-lg relative',
        { 'lg:h-14': !isOpen }
      )}
    >
      <div className="flex items-center justify-between px-2 py-2 overflow-hidden text-white bg-cyan-800 h-14 lg:px-4">
        <div className="flex items-center">
          <MdArrowBackIosNew
            onClick={toPrevPage}
            className="block w-8 h-8 mr-2 text-white lg:hidden"
          />
          <Avatar image={avatar} />
          <span className="pl-4 font-bold">{name}</span>
          {typingFlag && (
            <span className="text-xs text-gray">對方正在輸入中...</span>
          )}
        </div>
        <div className="hidden lg:flex">
          {isOpen ? (
            <AiOutlineMinus
              className="w-6 h-6 cursor-pointer hover:opacity-50"
              onClick={handleOpen}
            />
          ) : (
            <AiOutlinePlus
              className="w-6 h-6 cursor-pointer hover:opacity-50"
              onClick={handleOpen}
            />
          )}
          <AiOutlineClose
            className="w-6 h-6 text-white cursor-pointer hover:opacity-50"
            onClick={closeRoom}
          />
        </div>
      </div>
      {isOpen && (
        <div
          id="messageContainer"
          ref={msgEl}
          className="h-[calc(100vh-56px-48px)] lg:h-[350px] relative bg-slate-100 overflow-y-auto"
        >
          {messageList.length === 0 && (
            <div className="py-2 text-sm text-center">開始聊天吧！</div>
          )}
          {isLoading && (
            <div className="flex items-center justify-center pt-2 text-slate-700">
              載入中
              <ChatLoading />
            </div>
          )}
          {messageList.map((message) => (
            <ChatRoomMessage key={message._id} {...message} />
          ))}
        </div>
      )}
      {newMsgFlag && (
        <div
          onClick={scrollBottom}
          className="absolute left-0 w-full h-12 p-2 text-white bg-black bottom-10 bg-opacity-40"
        >
          您有新訊息
        </div>
      )}
      {isOpen && (
        <ChatRoomInputBox userTyping={userTyping} sendMessage={sendMessage} />
      )}
    </div>
  );
};

export default ChatRoom;
