<template>
  <div class="bank-page" :style="{ backgroundImage: `url(${roomBg})` }">
    <!-- 顶部 Tab -->
    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab"
        :class="{ active: activeTab == tab }"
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
        @click="selected = item"
      >
        <span class="bank-type">{{ item.type }}</span>
        {{ item.name || "未命名" }}
      </button>
    </div>

    <div class="footer">
      <button type="button" class="add-btn" @click="openAdd">新增</button>
      <ImgBtn class="back" :src="backImg" alt="返回" @click="$emit('back')" />
    </div>

    <!-- 详情：汤面 + 汤底 -->
    <div
      v-if="selected"
      class="form-mask"
      :style="{ backgroundImage: `url(${roomBg})` }"
    >
      <div class="detail">
        <div class="detail-type">{{ selected.type }} · {{ selected.name }}</div>
        <div class="detail-card">
          <div class="detail-label">汤面</div>
          <div class="detail-text">{{ selected.surface }}</div>
        </div>
        <div class="detail-card detail-card-grow">
          <div class="detail-label">汤底</div>
          <div class="detail-text">{{ selected.bottom }}</div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-cancel" @click="showDeleteConfirm = true">删除</button>
          <button type="button" class="btn-save" @click="onCreate">创建房间</button>
        </div>
        <ImgBtn class="back" :src="backImg" alt="返回" @click="selected = null" />
      </div>
    </div>

    <!-- 删除确认 -->
    <div v-if="showDeleteConfirm" class="confirm-mask" @click.self="showDeleteConfirm = false">
      <div class="confirm-box">
        <div class="confirm-text">确认删除吗？</div>
        <div class="form-actions">
          <button type="button" class="btn-cancel" @click="showDeleteConfirm = false">取消</button>
          <button type="button" class="btn-save" @click="onDelete">确定</button>
        </div>
      </div>
    </div>

    <!-- 表单弹层：全屏 -->
    <div
      v-if="showForm"
      class="form-mask"
      :style="{ backgroundImage: `url(${roomBg})` }"
    >
      <div class="form">
        <div class="form-title">新增题目</div>
        <select v-model="formType" :disabled="activeTab !== '全部'">
          <option disabled value="">选择类型</option>
          <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
        </select>

        <input v-model="formName" class="form-name" type="text" placeholder="汤名" />
        <textarea v-model="formSurface" class="form-surface" placeholder="汤面" />
        <textarea v-model="formBottom" class="form-bottom" placeholder="汤底" />

        <div class="form-actions">
          <button type="button" class="btn-cancel" @click="showForm = false">取消</button>
          <button type="button" class="btn-save" @click="submitAdd">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import roomBg from "../assets/room-bg.png";
import backImg from "../assets/back.png";
import ImgBtn from "./ImgBtn.vue";
import { ref, computed } from "vue";
import { getBankList, addSoup, removeSoup, TYPES } from "../data/soups.js";

const emit = defineEmits(["select", "back"]);

const tabs = ["全部", ...TYPES];
const activeTab = ref("全部");
const showForm = ref(false);
const showDeleteConfirm = ref(false);
const selected = ref(null);

const formType = ref("");
const formName = ref("");
const formSurface = ref("");
const formBottom = ref("");

const version = ref(0);

const bankList = computed(() => {
  version.value;
  return getBankList(activeTab.value);
});

function openAdd() {
  formType.value = activeTab.value === "全部" ? "" : activeTab.value;
  formName.value = "";
  formSurface.value = "";
  formBottom.value = "";
  showForm.value = true;
}

function submitAdd() {
  if (
    !formType.value ||
    !formName.value.trim() ||
    !formSurface.value.trim() ||
    !formBottom.value.trim()
  ) {
    return;
  }
  addSoup({
    type: formType.value,
    name: formName.value,
    surface: formSurface.value,
    bottom: formBottom.value,
  });
  version.value++;
  showForm.value = false;
}

function onDelete() {
  if (!selected.value) return;
  removeSoup(selected.value.id);
  version.value++;
  showDeleteConfirm.value = false;
  selected.value = null;
}

function onCreate() {
  if (!selected.value) return;
  emit("select", selected.value);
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

.form,
.detail {
  height: 100%;
  width: 100%;
  padding: 10px 10px calc(10px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
}

.form-title,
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
}

.detail-card-grow {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.detail-label {
  font-size: 12px;
  color: #888;
  margin-bottom: 6px;
}

.detail-text {
  font-size: 15px;
  color: #222;
  line-height: 1.55;
  white-space: pre-wrap;
}

.form select,
.form-name {
  width: 100%;
  flex-shrink: 0;
  box-sizing: border-box;
  border: 1px solid #ddd;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 14px;
  color: #222;
  background: #fff;
  font-family: inherit;
}

/* 原生箭头贴边，改成同款小黑箭头并留右边距 */
.form select {
  appearance: none;
  -webkit-appearance: none;
  padding-right: 28px;
  background-color: #fff;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpolygon fill='%23222' points='0,0 10,0 5,6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  background-size: 10px 6px;
}

.form textarea {
  width: 100%;
  flex: 1;
  min-height: 120px;
  box-sizing: border-box;
  border: 1px solid #ddd;
  border-radius: 12px;
  padding: 14px;
  font-size: 16px;
  color: #222;
  background: #fff;
  font-family: inherit;
  resize: none;
  line-height: 1.55;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.form-bottom {
  flex: 1.4;
}

.form select:disabled {
  background-color: #eee;
  color: #666;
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
