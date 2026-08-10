import { create } from 'zustand';
import { mockPrintTasks } from '../mock/data';
import { PrintTask, PrintTaskStatus, PrintMethod, PlatformRole } from '../types';
import { useTraceStore } from './traceStore';

interface PrintState {
  printTasks: PrintTask[];

  createPrintTask: (task: Omit<PrintTask, 'taskId' | 'status' | 'createdAt'>) => void;
  updateTaskStatus: (taskId: string, status: PrintTaskStatus) => void;
  getTasksByOperator: (role: PlatformRole, userId: string) => PrintTask[];
  getTasksByPO: (poNo: string) => PrintTask[];
}

export const usePrintStore = create<PrintState>((set, get) => ({
  printTasks: [...mockPrintTasks],

  createPrintTask: (task) => {
    const newTask: PrintTask = {
      ...task,
      taskId: `PT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(get().printTasks.length + 1).padStart(3, '0')}`,
      status: PrintTaskStatus.CREATED,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({
      printTasks: [newTask, ...state.printTasks],
    }));
    // 联动 traceStore：标记码段为 PRINTED
    useTraceStore.getState().markRangeAsPrinted(task.startCode, task.endCode, task.operator);
  },

  updateTaskStatus: (taskId, status) => {
    set((state) => ({
      printTasks: state.printTasks.map((t) =>
        t.taskId === taskId ? { ...t, status } : t
      ),
    }));
  },

  getTasksByOperator: (role, _userId) => {
    if (role === PlatformRole.ADMIN || role === PlatformRole.INSPECTION) {
      return get().printTasks;
    }
    return get().printTasks.filter((t) => t.operatorRole === role);
  },

  getTasksByPO: (poNo) => {
    return get().printTasks.filter((t) => t.purchaseOrderNo === poNo);
  },
}));
