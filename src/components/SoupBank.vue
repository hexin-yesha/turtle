<template>
  <div class="bank-page" :style="{ backgroundImage: `url(${roomBg})` }">
    <!-- 顶部 Tab -->
    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab"
        :class="{ active: activeTab === tab }"
        @click="activeTab = tab"
      >
        {{ tab }}
      </button>
    </div>

    <!-- 列表 -->
    <div class="panel">
      <button
        v-for="item in bankList"
        :key="item.id"
        type="button"
        class="bank-item"
        @click="openEdit(item)"
      >
        <span class="bank-type">{{ item.type }}</span>
        {{ item.name || "未命名" }}
      </button>
    </div>

    <div class="footer">
      <button type="button" class="add-btn" @click="openAdd">新增</button>
      <ImgBtn class="back" :src="backImg" alt="返回" @click="$emit('back')" />
    </div>

    <!-- 新增 / 编辑共用同一套表单 -->
    <div
      v-if="mode"
      class="form-mask"
      :style="{ backgroundImage: `url(${roomBg})` }"
    >
      <div class="detail">
        <div class="detail-type">{{ mode === "add" ? "新增题目" : "编辑题目" }}</div>
        <div class="detail-card form-meta">
          <select
            v-model="draftType"
            :disabled="mode === 'add' && activeTab !== '全部'"
          >
            <option v-if="mode === 'add'" disabled value="">选择类型</option>
            <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
          <input v-model="draftName" class="form-name" type="text" placeholder="汤名" />
        </div>
        <div class="detail-card">
          <div class="detail-label">汤面</div>
          <textarea v-model="draftSurface" class="form-area" placeholder="输入汤面" />
        </div>
        <div class="detail-card detail-card-grow">
          <div class="detail-label">汤底</div>
          <textarea
            v-model="draftBottom"
            class="form-area form-area-grow"
            placeholder="输入汤底"
          />
        </div>
        <div class="form-actions">
          <template v-if="mode === 'edit'">
            <button type="button" class="btn-cancel" @click="showDeleteConfirm = true">
              删除
            </button>
            <button type="button" class="btn-save" @click="showSaveConfirm = true">
              保存
            </button>
            <button type="button" class="btn-save" @click="onCreate">创建房间</button>
          </template>
          <template v-else>
            <button type="button" class="btn-cancel" @click="closeEditor">取消</button>
            <button type="button" class="btn-save" @click="submitAdd">保存</button>
          </template>
        </div>
        <ImgBtn class="back" :src="backImg" alt="返回" @click="closeEditor" />
      </div>
    </div>

    <div v-if="showDeleteConfirm" class="confirm-mask" @click.self="showDeleteConfirm = false">
      <div class="confirm-box">
        <div class="confirm-text">确认删除吗？</div>
        <div class="form-actions">
          <button type="button" class="btn-cancel" @click="showDeleteConfirm = false">取消</button>
          <button type="button" class="btn-save" @click="onDelete">确定</button>
        </div>
      </div>
    </div>

    <div v-if="showSaveConfirm" class="confirm-mask" @click.self="showSaveConfirm = false">
      <div class="confirm-box">
        <div class="confirm-text">确定修改吗？</div>
        <div class="form-actions">
          <button type="button" class="btn-cancel" @click="showSaveConfirm = false">取消</button>
          <button type="button" class="btn-save" @click="onSave">确定</button>
        </div>
      </div>
    </div>

    <div v-if="noticeText" class="confirm-mask" @click.self="noticeText = ''">
      <div class="confirm-box">
        <div class="confirm-text">{{ noticeText }}</div>
        <div class="form-actions">
          <button type="button" class="btn-save" @click="noticeText = ''">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import roomBg from "../assets/room-bg.png";
import backImg from "../assets/back.png";
import ImgBtn from "./ImgBtn.vue";
import { ref, watch, onMounted } from "vue";
import { emitAck } from "../socket.js";

const emit = defineEmits(["select", "back"]);

const TYPES = ["清汤", "红汤", "黑汤", "王八汤"];
const tabs = ["全部", ...TYPES];
const activeTab = ref("全部");
const mode = ref(""); // "" | "add" | "edit"
const editingId = ref("");
const showDeleteConfirm = ref(false);
const showSaveConfirm = ref(false);
const noticeText = ref("");
const bankList = ref([]);

const draftType = ref("");
const draftName = ref("");
const draftSurface = ref("");
const draftBottom = ref("");

async function loadList() {
  const res = await emitAck("soups:list", { type: activeTab.value });
  bankList.value = Array.isArray(res.list) ? res.list : [];
}

watch(activeTab, () => {
  closeEditor();
  loadList();
});

onMounted(loadList);

function fillDraft(item = {}) {
  draftType.value = item.type || "";
  draftName.value = item.name || "";
  draftSurface.value = item.surface || "";
  draftBottom.value = item.bottom || "";
}

function openAdd() {
  mode.value = "add";
  editingId.value = "";
  fillDraft({ type: activeTab.value === "全部" ? "" : activeTab.value });
  showSaveConfirm.value = false;
  showDeleteConfirm.value = false;
  noticeText.value = "";
}

function openEdit(item) {
  mode.value = "edit";
  editingId.value = item.id;
  fillDraft(item);
  showSaveConfirm.value = false;
  showDeleteConfirm.value = false;
  noticeText.value = "";
}

function closeEditor() {
  mode.value = "";
  editingId.value = "";
  showSaveConfirm.value = false;
  showDeleteConfirm.value = false;
  noticeText.value = "";
}

function draftReady() {
  return (
    !!draftType.value &&
    !!draftName.value.trim() &&
    !!draftSurface.value.trim() &&
    !!draftBottom.value.trim()
  );
}

async function submitAdd() {
  if (!draftType.value) {
    noticeText.value = "请先选择类型";
    return;
  }
  if (!draftReady()) {
    noticeText.value = "请把汤名、汤面、汤底都填完";
    return;
  }
  const res = await emitAck("soups:add", {
    type: draftType.value,
    name: draftName.value,
    surface: draftSurface.value,
    bottom: draftBottom.value,
  });
  if (res.error) {
    noticeText.value = res.error;
    return;
  }
  closeEditor();
  await loadList();
}

async function onSave() {
  if (!editingId.value || !draftReady()) return;
  const res = await emitAck("soups:update", {
    id: editingId.value,
    type: draftType.value,
    name: draftName.value,
    surface: draftSurface.value,
    bottom: draftBottom.value,
  });
  if (res.error) {
    noticeText.value = res.error;
    return;
  }
  showSaveConfirm.value = false;
  await loadList();
}

async function onDelete() {
  if (!editingId.value) return;
  const res = await emitAck("soups:remove", { id: editingId.value });
  if (res.error) {
    noticeText.value = res.error;
    return;
  }
  showDeleteConfirm.value = false;
  closeEditor();
  await loadList();
}

function onCreate() {
  if (!editingId.value) return;
  emit("select", {
    id: editingId.value,
    type: draftType.value,
    name: draftName.value,
    surface: draftSurface.value,
    bottom: draftBottom.value,
  });
}
</script>

<style scoped>
.bank-page {
  height: 100%;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  padding: 24px 24px 0;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tabs {
  position: sticky;
  top: 0;
  z-index: 2;
  max-width: 320px;
  width: 100%;
  margin: 0 auto 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tabs button {
  border: none;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 13px;
  background: rgba(255, 255, 255, 0.72);
  color: #444;
  cursor: pointer;
}

.tabs button.active {
  background: #222;
  color: #fff;
}

.panel {
  max-width: 320px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding-bottom: 12px;
}

.bank-item {
  text-align: left;
  padding: 10px 12px;
  border: none;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.92);
  color: #222;
  font-size: 13px;
  line-height: 1.4;
  cursor: pointer;
}

.bank-type {
  display: inline-block;
  margin-right: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.08);
  color: #555;
  font-size: 12px;
}

.footer {
  max-width: 320px;
  width: 100%;
  margin: 0 auto;
  padding: 12px 0 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.add-btn {
  width: 100%;
  border: none;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.4;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.92);
  color: #222;
  cursor: pointer;
  text-align: center;
}

.back {
  align-self: center;
}

.form-mask {
  position: fixed;
  inset: 0;
  z-index: 20;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  box-sizing: border-box;
}

.detail {
  height: 100%;
  width: 100%;
  padding: 10px 10px calc(10px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
}

.detail-type {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  flex-shrink: 0;
  padding: 2px 4px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
}

.detail-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.detail-card-grow {
  flex: 1;
  overflow: hidden;
}

.detail-label {
  font-size: 12px;
  color: #888;
  margin-bottom: 6px;
  flex-shrink: 0;
}

.form-meta {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.form-meta select,
.form-name {
  box-sizing: border-box;
  border: 1px solid #ddd;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 14px;
  color: #222;
  background: #fff;
  font-family: inherit;
}

.form-meta select {
  flex: 0 0 auto;
  width: auto;
  max-width: 42%;
  appearance: none;
  -webkit-appearance: none;
  padding-right: 28px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpolygon fill='%23222' points='0,0 10,0 5,6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  background-size: 10px 6px;
}

.form-name {
  flex: 1;
  min-width: 0;
}

.form-meta select:disabled {
  background-color: #eee;
  color: #666;
}

.form-area {
  display: block;
  width: 100%;
  min-height: 140px;
  box-sizing: border-box;
  border: none;
  padding: 0;
  font-size: 15px;
  color: #222;
  background: transparent;
  font-family: inherit;
  resize: none;
  line-height: 1.55;
  outline: none;
  appearance: none;
}

.form-area-grow {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.form-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.btn-cancel,
.btn-save {
  flex: 1;
  border: none;
  border-radius: 8px;
  padding: 10px;
  font-size: 14px;
  cursor: pointer;
}

.btn-cancel {
  background: #eee;
  color: #444;
}

.btn-save {
  background: #222;
  color: #fff;
}

.btn-save:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.confirm-mask {
  position: fixed;
  inset: 0;
  z-index: 30;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
}

.confirm-box {
  width: min(280px, 100%);
  background: #fff;
  border-radius: 12px;
  padding: 20px 16px 16px;
  box-sizing: border-box;
}

.confirm-text {
  text-align: center;
  font-size: 15px;
  color: #222;
  margin-bottom: 16px;
}
</style>
