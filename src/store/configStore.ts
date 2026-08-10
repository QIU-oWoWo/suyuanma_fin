import { create } from 'zustand';

interface ConfigState {
  /** 贴标物料编码筛选：仅包含这些物料的PO会显示在各列表中。空数组=不筛选（显示全部） */
  filterMaterialCodes: string[];
  setFilterMaterialCodes: (codes: string[]) => void;
  /** 设置弹窗开关 */
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  filterMaterialCodes: [],
  setFilterMaterialCodes: (codes) => set({ filterMaterialCodes: codes }),
  settingsOpen: false,
  setSettingsOpen: (open) => set({ settingsOpen: open }),
}));
