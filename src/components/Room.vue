<template>
  <div class="room" :style="{ backgroundImage: `url(${roomBg})` }">
    <div class="shell">
      <header class="top">
        <div class="top-row">
          <button
            type="button"
            class="room-id"
            title="点击复制房间号"
            @click="copyText(roomId, '房间号')"
          >
            房间号：{{ roomId }}
          </button>
          <span class="meta">{{ soupType }} · {{ isHost ? "主持人" : "玩家" }}</span>
          <div class="top-right">
            <div class="online-wrap">
              <button
                type="button"
                class="online-btn"
                @click="showPlayers = !showPlayers"
              >
                在线 {{ localPlayers.length }}
              </button>
              <div v-if="showPlayers" class="player-popover">
                <div
                  v-for="p in localPlayers"
                  :key="p.id"
                  class="player-chip"
                  :class="{ host: p.role === 'host' }"
                >
                  {{ p.name }}{{ p.role === "host" ? "·主持" : "" }}
                </div>
              </div>
            </div>
            <ImgBtn
              class="exit-btn"
              :src="exitRoomImg"
              alt="退出房间"
              width="72px"
              @click="$emit('exit')"
            />
          </div>
        </div>

        <button type="button" class="fold-btn" @click="showSurface = !showSurface">
          {{ showSurface ? "收起汤面" : "查看汤面" }}
        </button>
        <p
          v-if="showSurface"
          class="fold-body selectable"
          @dblclick="copyText(surface, '汤面')"
        >
          {{ surface }}
        </p>

        <template v-if="isHost || revealed">
          <button
            type="button"
            class="fold-btn"
            @click="showBottom = !showBottom"
          >
            {{ showBottom ? "收起汤底" : revealed ? "查看汤底（已揭晓）" : "查看汤底" }}
          </button>
          <p
            v-if="showBottom"
            class="fold-body bottom selectable"
            @dblclick="copyText(visibleBottom, '汤底')"
          >
            {{ visibleBottom }}
          </p>
        </template>

        <button
          v-if="isHost && !revealed"
          type="button"
          class="reveal-btn"
          @click="revealBottom"
        >
          揭底
        </button>
      </header>

      <div ref="listEl" class="messages">
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="msg"
          :class="msgClass(msg)"
        >
          <p v-if="msg.type === 'system'" class="system-text">{{ msg.content }}</p>
          <template v-else>
            <span class="name">{{ msg.senderName || "我" }}</span>
            <div class="msg-row">
              <div
                v-if="!msg.mine"
                class="avatar"
                :style="{ background: avatarColor(msg.senderName) }"
              >
                {{ avatarLetter(msg.senderName) }}
              </div>
              <div class="bubble-wrap">
                <div
                  class="bubble selectable"
                  :class="{ answer: msg.type === 'answer' }"
                  @dblclick="copyText(msg.content, '消息')"
                >
                  <div v-if="msg.replyTo" class="quote">
                    <span class="quote-name">{{ msg.replyTo.senderName }}</span>
                    <span class="quote-text">{{ msg.replyTo.content }}</span>
                  </div>
                  {{ msg.content }}
                </div>
                <button
                  type="button"
                  class="reply-btn"
                  title="回复"
                  aria-label="回复"
                  @click="startReply(msg)"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M10 9V5L3 12l7 7v-4.1c5 0 8.5 1.6 11 5.1-1.5-7-5.5-11-11-11z"
                      fill="currentColor"
                    />
                  </svg>
                </button>
              </div>
              <div
                v-if="msg.mine"
                class="avatar"
                :style="{ background: avatarColor(msg.senderName || '我') }"
              >
                {{ avatarLetter(msg.senderName || "我") }}
              </div>
            </div>
          </template>
        </div>
      </div>

      <p v-if="copyHint" class="copy-hint">{{ copyHint }}</p>

      <footer class="composer">
        <div v-if="replyingTo" class="reply-bar">
          <div class="reply-bar-text">
            <span class="reply-bar-label">回复 {{ replyingTo.senderName }}</span>
            <span class="reply-bar-preview">{{ replyingTo.content }}</span>
          </div>
          <button type="button" class="reply-cancel" @click="cancelReply">×</button>
        </div>
        <div v-if="isHost" class="quick">
          <button
            v-for="label in quickAnswers"
            :key="label"
            type="button"
            class="quick-btn"
            @click="sendAnswer(label)"
          >
            {{ label }}
          </button>
        </div>
        <form class="input-row" @submit.prevent="sendText">
          <div class="input-grow">
            <textarea
              ref="inputEl"
              v-model="draft"
              class="input"
              rows="1"
              :placeholder="
                replyingTo
                  ? `回复 ${replyingTo.senderName}…`
                  : isHost
                    ? '输入回复或说明…'
                    : '向主持人提问…'
              "
              maxlength="800"
              autocomplete="off"
              @focus="autoResize"
              @input="autoResize"
              @keydown.enter.exact.prevent="sendText"
            />
          </div>
          <button type="submit" class="send" :disabled="!draft.trim()">发送</button>
        </form>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { socket } from "../socket.js";
import roomBg from "../assets/room-bg.png";
import exitRoomImg from "../assets/exit-room.png";
import ImgBtn from "./ImgBtn.vue";

const props = defineProps({
  roomId: String,
  soupType: String,
  surface: String,
  bottom: String,
  isHost: Boolean,
  players: {
    type: Array,
    default: () => [],
  },
  initialMessages: {
    type: Array,
    default: () => [],
  },
  initialStatus: {
    type: String,
    default: "playing",
  },
});

defineEmits(["exit"]);

const quickAnswers = ["是", "不是", "是也不是", "不重要"];
const AVATAR_COLORS = [
  "#5B8FF9",
  "#5AD8A6",
  "#F6BD16",
  "#E8684A",
  "#6DC8EC",
  "#9270CA",
  "#FF9D4D",
  "#269A99",
];

const showSurface = ref(false);
const showBottom = ref(false);
const showPlayers = ref(false);
const revealed = ref(props.initialStatus === "revealed");
const revealedBottom = ref(
  props.initialStatus === "revealed" ? props.bottom || "" : "",
);
const draft = ref("");
const listEl = ref(null);
const inputEl = ref(null);
const replyingTo = ref(null);
const copyHint = ref("");
let copyHintTimer = null;

const visibleBottom = computed(
  () => revealedBottom.value || props.bottom || "",
);

async function copyText(text, label = "内容") {
  const value = String(text || "").trim();
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    copyHint.value = `已复制${label}`;
  } catch {
    copyHint.value = "复制失败，请长按手动选择";
  }
  clearTimeout(copyHintTimer);
  copyHintTimer = setTimeout(() => {
    copyHint.value = "";
  }, 1500);
}

const localPlayers = ref([...(props.players || [])]);

function mapHistoryMessage(msg) {
  return {
    ...msg,
    mine: msg.senderId === socket.id,
  };
}

const history = (props.initialMessages || []).map(mapHistoryMessage);
const messages = ref(
  history.length
    ? history
    : [
        {
          id: 0,
          type: "system",
          content: "已进入房间，开始提问吧",
          mine: false,
          senderName: "",
        },
      ],
);

function msgClass(msg) {
  if (msg.type === "system") return "is-system";
  return msg.mine ? "is-mine" : "is-other";
}

function onPlayers(list) {
  localPlayers.value = Array.isArray(list) ? list : [];
}

function onReveal(payload) {
  revealed.value = true;
  revealedBottom.value = payload?.bottom || "";
  // 不自动展开，和主持人一样：点「查看汤底」再看
}

function revealBottom() {
  if (!props.isHost || revealed.value) return;
  socket.emit("room:reveal");
}

function avatarLetter(name) {
  const text = (name || "?").trim();
  return text.slice(0, 1);
}

function avatarColor(name) {
  const text = name || "?";
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

async function scrollToBottom() {
  await nextTick();
  const el = listEl.value;
  if (el) el.scrollTop = el.scrollHeight;
}

function onChatMessage(msg) {
  messages.value.push({
    ...msg,
    mine: msg.senderId === socket.id,
  });
  scrollToBottom();
}

onMounted(() => {
  socket.on("chat:message", onChatMessage);
  socket.on("room:players", onPlayers);
  socket.on("room:reveal", onReveal);
  scrollToBottom();
  nextTick(autoResize);
});

onUnmounted(() => {
  socket.off("chat:message", onChatMessage);
  socket.off("room:players", onPlayers);
  socket.off("room:reveal", onReveal);
});

function startReply(msg) {
  replyingTo.value = {
    id: msg.id,
    senderName: msg.senderName || "匿名",
    content: msg.content,
  };
  nextTick(() => inputEl.value?.focus());
}

function cancelReply() {
  replyingTo.value = null;
}

function takeReplySnapshot() {
  if (!replyingTo.value) return null;
  const snapshot = { ...replyingTo.value };
  replyingTo.value = null;
  return snapshot;
}

function autoResize() {
  const el = inputEl.value;
  if (!el) return;
  const parent = el.parentElement;
  if (parent) {
    const style = getComputedStyle(parent);
    const inner =
      parent.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    if (inner > 0) el.style.width = `${inner}px`;
  }
  el.style.height = "auto";
  const max = parseFloat(getComputedStyle(el).maxHeight);
  const next = el.scrollHeight;
  if (Number.isFinite(max) && next > max) {
    el.style.height = `${max}px`;
    el.style.overflowY = "auto";
  } else {
    el.style.height = `${next}px`;
    el.style.overflowY = "hidden";
  }
}

function sendText() {
  const content = draft.value.trim();
  if (!content) return;
  const replyTo = takeReplySnapshot();
  draft.value = "";
  nextTick(autoResize);
  if (props.isHost) {
    socket.emit("chat:answer", { content, replyTo });
  } else {
    socket.emit("chat:question", { content, replyTo });
  }
}

function sendAnswer(label) {
  if (!props.isHost) return;
  const replyTo = takeReplySnapshot();
  socket.emit("chat:answer", { content: label, replyTo });
}
</script>

<style scoped>
.room {
  height: 100%;
  background-size: cover;
  background-position: center;
  box-sizing: border-box;
  padding: 12px;
  display: flex;
  justify-content: center;
}

.shell {
  width: min(420px, 100%);
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: rgba(0, 0, 0, 0.35);
  border-radius: 14px;
  overflow: hidden;
  backdrop-filter: blur(2px);
}

.top {
  flex-shrink: 0;
  padding: 10px 12px 8px;
  background: transparent;
}

.top-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
}

.room-id {
  display: inline-block;
  background: #fff;
  color: #222;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  padding: 6px 10px;
  z-index: 1;
  cursor: pointer;
  user-select: text;
  -webkit-user-select: text;
}

.selectable {
  user-select: text;
  -webkit-user-select: text;
  -webkit-touch-callout: default;
  cursor: text;
}

.copy-hint {
  margin: 0 0 8px;
  text-align: center;
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
}

.meta {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  color: #f2f2f2;
  font-size: 12px;
  white-space: nowrap;
  pointer-events: none;
}

.top-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  z-index: 2;
}

.online-wrap {
  position: relative;
}

.online-btn {
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
  color: #f5f5f5;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}

.player-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 120px;
  padding: 8px;
  border-radius: 10px;
  background: rgba(20, 20, 20, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  gap: 6px;
  z-index: 20;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}

.exit-btn {
  flex-shrink: 0;
}

.player-chip {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: #f5f5f5;
  font-size: 12px;
}

.player-chip.host {
  background: rgba(246, 189, 22, 0.28);
  color: #ffe9a8;
}

.fold-btn {
  margin-top: 8px;
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f5f5f5;
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 13px;
  cursor: pointer;
}

.reveal-btn {
  margin-top: 8px;
  width: 100%;
  border: 1px solid rgba(246, 189, 22, 0.45);
  background: rgba(246, 189, 22, 0.22);
  color: #ffe9a8;
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 13px;
  cursor: pointer;
}

.fold-body {
  margin: 8px 0 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.35);
  color: #fff;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.msg {
  display: flex;
  flex-direction: column;
  max-width: 88%;
}

.msg.is-mine {
  align-self: flex-end;
  align-items: flex-end;
}

.msg.is-other {
  align-self: flex-start;
  align-items: flex-start;
}

.msg.is-system {
  align-self: center;
  max-width: 90%;
}

.msg-row {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 8px;
  max-width: 100%;
}

.avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  user-select: none;
}

.system-text {
  margin: 0;
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  text-align: center;
}

.name {
  margin: 0 0 4px 44px;
  color: rgba(255, 255, 255, 0.65);
  font-size: 11px;
}

.is-mine .name {
  margin: 0 44px 4px 0;
  text-align: right;
}

.bubble-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: calc(100% - 44px);
}

.is-mine .bubble-wrap {
  flex-direction: row-reverse;
}

.bubble {
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.45;
  word-break: break-word;
  min-width: 0;
}

.quote {
  margin: 0 0 6px;
  padding: 4px 8px;
  border-radius: 6px;
  border-left: 2px solid rgba(0, 0, 0, 0.25);
  font-size: 12px;
  line-height: 1.35;
  opacity: 0.85;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.is-other .quote {
  background: rgba(0, 0, 0, 0.2);
  border-left-color: rgba(255, 255, 255, 0.45);
}

.is-mine .quote {
  background: rgba(0, 0, 0, 0.06);
}

.quote-name {
  font-weight: 600;
}

.quote-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 180px;
}

.reply-btn {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.reply-btn svg {
  width: 16px;
  height: 16px;
  display: block;
}

.reply-btn:active {
  background: rgba(255, 255, 255, 0.28);
}

.is-other .bubble {
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  border-top-left-radius: 4px;
}

.is-mine .bubble {
  background: #fff;
  color: #111;
  border-top-right-radius: 4px;
}

.bubble.answer {
  font-weight: 600;
  letter-spacing: 0.02em;
}

.is-other .bubble.answer {
  background: rgba(255, 214, 120, 0.28);
  color: #ffe9a8;
  border: 1px solid rgba(255, 214, 120, 0.35);
}

.is-mine .bubble.answer {
  background: #fff;
  font-weight: 700;
}

.composer {
  flex-shrink: 0;
  padding: 8px 10px 12px;
  background: transparent;
}

.reply-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.reply-bar-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.reply-bar-label {
  font-size: 12px;
  font-weight: 600;
}

.reply-bar-preview {
  font-size: 12px;
  opacity: 0.75;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reply-cancel {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.quick {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.quick-btn {
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
}

.quick-btn:active {
  background: rgba(255, 255, 255, 0.2);
}

.input-row {
  display: flex;
  gap: 8px;
  align-items: flex-end;
}

.input-grow {
  flex: 1;
  min-width: 0;
  box-sizing: border-box;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff;
}

.input {
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  border: none;
  border-radius: 0;
  box-sizing: border-box;
  font-size: 16px;
  line-height: 1.4;
  background: transparent;
  color: #222;
  outline: none;
  resize: none;
  overflow: hidden;
  max-height: calc(1.4em * 10);
  font-family: inherit;
}

.send {
  flex-shrink: 0;
  border: none;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 14px;
  background: #fff;
  color: #111;
  cursor: pointer;
}

.send:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
