import { create } from 'zustand';
import { SystemConfig, ConfigChangeLog, DEFAULT_SYSTEM_CONFIG } from '../types';
import { mockMaterials } from '../mock/data';

interface SettingsState {
  config: SystemConfig;
  changeLogs: ConfigChangeLog[];
  updateConfig: (changes: Partial<SystemConfig>, operator: string) => void;
}

function loadConfig(): SystemConfig {
  try {
    const raw = localStorage.getItem('yd_system_config');
    if (raw) return { ...DEFAULT_SYSTEM_CONFIG, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { ...DEFAULT_SYSTEM_CONFIG };
}

function loadChangeLogs(): ConfigChangeLog[] {
  try {
    const raw = localStorage.getItem('yd_config_change_logs');
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [];
}

const CONFIG_KEY_LABELS: Record<string, string> = {
  maxPrintPerTask: '单个打印任务上限',
  dataRetentionPeriod: '数据保留周期',
  archiveSchedule: '归档触发时间',
  printableMaterials: '需要打印的物料清单',
};

/** 生成一句话变更描述，如「添加物料「xx」」「修改「单个打印任务上限」」 */
function describeChange(key: string, oldValue: unknown, newValue: unknown): string {
  if (key === 'printableMaterials') {
    const oldList: string[] = Array.isArray(oldValue) ? oldValue : [];
    const newList: string[] = Array.isArray(newValue) ? newValue : [];
    const added = newList.filter(c => !oldList.includes(c));
    const removed = oldList.filter(c => !newList.includes(c));
    const parts: string[] = [];
    for (const c of added) {
      const m = mockMaterials.find(x => x.materialCode === c);
      parts.push(`添加物料「${m?.materialName || c}」`);
    }
    for (const c of removed) {
      const m = mockMaterials.find(x => x.materialCode === c);
      parts.push(`移除物料「${m?.materialName || c}」`);
    }
    if (parts.length) return parts.join('；');
  }
  const label = CONFIG_KEY_LABELS[key] || key;
  return `修改「${label}」`;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  config: loadConfig(),
  changeLogs: loadChangeLogs(),

  updateConfig: (changes, operator) => {
    const { config, changeLogs } = get();
    const now = new Date().toISOString();

    const newLogs: ConfigChangeLog[] = Object.entries(changes).map(([key, newValue]) => ({
      operator,
      operatedAt: now,
      description: describeChange(key, (config as any)[key], newValue),
    }));

    const newConfig = { ...config, ...changes };
    const mergedLogs = [...newLogs, ...changeLogs].slice(0, 50);

    localStorage.setItem('yd_system_config', JSON.stringify(newConfig));
    localStorage.setItem('yd_config_change_logs', JSON.stringify(mergedLogs));

    set({ config: newConfig, changeLogs: mergedLogs });
  },
}));
