import { io } from "socket.io-client";

const URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:3001";

export const socket = io(URL, {
  autoConnect: true,
});

export function emitAck(event, payload, timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (!socket.connected) {
      resolve({ error: "未连上服务器，请确认后端已启动后刷新页面" });
      return;
    }
    const timer = setTimeout(() => {
      resolve({ error: "请求超时，请稍后重试" });
    }, timeoutMs);
    socket.emit(event, payload, (res) => {
      clearTimeout(timer);
      resolve(res || {});
    });
  });
}