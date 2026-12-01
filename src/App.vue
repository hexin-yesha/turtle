<template>
  <SoupBank
    v-if="view === 'bank'"
    @select="onBankSelect"
    @back="view = 'home'"
  />

  <Room
    v-else-if="view === 'room'"
    :room-id="roomId"
    :soup-type="soupType"
    :surface="surface"
    :bottom="bottom"
    :is-host="isHost"
    :players="players"
    :initial-messages="roomMessages"
    :initial-status="roomStatus"
    @exit="exitRoom"
  />

  <div v-else class="page" :style="{ backgroundImage: `url(${bg})` }">
    <header v-if="view === 'home'">
      <h1>
        我们来玩海龟汤吧，你们向我提问，我只能回答是，不是，是也不是，这不重要，最终推出整个事件经过。
      </h1>
    </header>

    <main v-if="view === 'home'" class="middle home">
      <OrbitImages
        class="orbit"
        :images="orbitImages"
        :item-size="320"
        :radius-x="420"
        :radius-y="200"
        :duration="28"
        :depth="0.35"
        :item-radius="0"
        :shadow="0"
        :paused="!!selection"
        :selected-index="selectedIndex"
        :on-item-click="onOrbitClick"
      />

      <div class="home-actions">
        <ImgBtn :src="createRoomImg" alt="创建房间" @click="onCreateClick" />
        <ImgBtn :src="joinRoomImg" alt="加入房间" @click="view = 'join'" />
      </div>
    </main>

    <div v-else-if="view === 'join'" class="form">
      <label class="room-id-field">
        <span>昵称：</span>
        <input
          v-model="playerName"
          type="text"
          placeholder="请输入您的昵称"
          maxlength="12"
        />
      </label>
      <label class="room-id-field">
        <span>房间号：</span>
        <input
          type="text"
          v-model="joinRoomId"
          placeholder="输入房间号"
          maxlength="6"
          inputmode="numeric"
        />
      </label>
      <ImgBtn
        :src="joinImg"
        alt="加入"
        width="min(160px, 60vw)"
        @click="onJoin"
      />
      <ImgBtn :src="backImg" alt="返回" @click="view = 'home'" />
      <p v-if="joinError" class="error">{{ joinError }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import bg from "./assets/bg.png";
import qingTang from "./assets/qing-tang.png";
import hongTang from "./assets/hong-tang.png";
import heiTang from "./assets/hei-tang.png";
import wangBaTang from "./assets/wang-ba-tang.png";
import suiJi from "./assets/sui-ji.png";
import tiKu from "./assets/ti-ku.png";
import createRoomImg from "./assets/create-room.png";
import joinRoomImg from "./assets/join-room.png";
import joinImg from "./assets/join.png";
import backImg from "./assets/back.png";
import ImgBtn from "./components/ImgBtn.vue";
import Room from "./components/Room.vue";
import SoupBank from "./components/SoupBank.vue";
import { OrbitImages } from "./components/ui/orbit-images";
import { pickRandomSoup } from "./data/soups.js";
import { emitAck } from "./socket.js";

const view = ref("home");
const homeOptions = [
  { name: "清汤", value: "清汤", img: qingTang },
  { name: "红汤", value: "红汤", img: hongTang },
  { name: "黑汤", value: "黑汤", img: heiTang },
  { name: "王八汤", value: "王八汤", img: wangBaTang },
  { name: "随机", value: "random", img: suiJi },
  { name: "题库", value: "bank", img: tiKu },
];
const soupTypeValues = homeOptions
  .filter((item) => !["random", "bank"].includes(item.value))
  .map((item) => item.value);
const orbitImages = homeOptions.map((item) => ({
  src: item.img,
  alt: item.name,
}));
/** 单选：清汤/红汤/黑汤/王八汤/random */
const selection = ref("");
const selectedIndex = computed(() =>
  homeOptions.findIndex((item) => item.value === selection.value),
);
const soupType = ref("");
const roomId = ref("");
const surface = ref("");
const bottom = ref("");
const isHost = ref(false);
const players = ref([]);
const roomMessages = ref([]);
const roomStatus = ref("playing");
const joinRoomId = ref("");
const joinError = ref("");
const playerName = ref("");

function onOrbitClick(index) {
  const item = homeOptions[index];
  if (!item) return;
  if (item.value === "bank") {
    selection.value = "";
    view.value = "bank";
    return;
  }
  selection.value = item.value;
}

function enterRoom({ id, type, soup, host, roomPlayers, messages, status }) {
  roomId.value = id;
  soupType.value = type;
  surface.value = soup.surface;
  bottom.value = soup.bottom || "";
  isHost.value = host;
  players.value = roomPlayers || [];
  roomMessages.value = messages || [];
  roomStatus.value = status || "playing";
  view.value = "room";
}

async function createRoomWithSoup(type, soup) {
  if (!type || !soup) return;
  const res = await emitAck("room:create", {
    soupType: type,
    surface: soup.surface,
    bottom: soup.bottom,
    name: "主持人",
  });
  if (res.error) {
    alert(res.error);
    return;
  }
  const room = res.room;
  enterRoom({
    id: room.id,
    type: room.soupType,
    soup: { surface: room.surface, bottom: room.bottom },
    host: true,
    roomPlayers: room.players,
    messages: room.messages,
    status: room.status,
  });
}

function onBankSelect(item) {
  createRoomWithSoup(item.type, item);
}

function onCreateClick() {
  if (!selection.value) return;
  if (selection.value === "random") {
    const soup = pickRandomSoup();
    createRoomWithSoup(soup.type, soup);
    return;
  }
  if (soupTypeValues.includes(selection.value)) {
    const soup = pickRandomSoup(selection.value);
    createRoomWithSoup(selection.value, soup);
  }
}

async function onJoin() {
  joinError.value = "";
  const name = playerName.value.trim();
  if (!name) {
    joinError.value = "请输入您的昵称";
    return;
  }
  const id = joinRoomId.value.trim();
  if (!id) {
    joinError.value = "请输入房间号";
    return;
  }
  const res = await emitAck("room:join", {
    roomId: id,
    name,
  });
  if (res.error) {
    joinError.value = res.error;
    return;
  }
  const room = res.room;
  enterRoom({
    id: room.id,
    type: room.soupType,
    soup: { surface: room.surface, bottom: room.bottom },
    host: room.isHost,
    roomPlayers: room.players,
    messages: room.messages,
    status: room.status,
  });
}

function exitRoom() {
  view.value = "home";
  bottom.value = "";
  surface.value = "";
  isHost.value = false;
  players.value = [];
  roomMessages.value = [];
  roomStatus.value = "playing";
}
</script>

<style>
html,
body,
#app {
  margin: 0;
  height: 100%;
  overflow: hidden;
}

.page {
  height: 100%;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding: 270px 8px 24px;
  box-sizing: border-box;
  overflow: auto;
}

h1 {
  margin-left: 20px;
  margin-right: 20px;
  color: rgb(220, 220, 220);
  font-size: 12px;
}

.middle {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.home {
  max-width: 920px;
  margin-left: auto;
  margin-right: auto;
  width: 100%;
}

.orbit {
  width: 100%;
  margin-bottom: 8px;
}

.home-actions {
  position: relative;
  z-index: 30;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.home-actions :deep(.img-btn) {
  z-index: 31;
}

.form {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 320px;
  margin-left: auto;
  margin-right: auto;
  width: 100%;
}

.room-id-field {
  display: inline-flex;
  align-items: center;
  background: #fff;
  color: #222;
  border-radius: 8px;
  font-size: 13px;
  padding: 6px 10px;
  box-sizing: border-box;
  width: 220px;
  max-width: 100%;
}

.room-id-field span {
  flex-shrink: 0;
}

.room-id-field input {
  border: none;
  outline: none;
  background: transparent;
  color: #222;
  font-size: 13px;
  padding: 0;
  margin: 0;
  flex: 1;
  min-width: 0;
  width: 0;
}

.error {
  margin: 0;
  color: #ffffff;
  font-size: 13px;
}
</style>
