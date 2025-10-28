/**
 * 主应用模块
 * 协调所有其他模块，管理应用状态
 */

import { 
    loadWorkflows, 
    saveWorkflows, 
    debounceSaveWorkflows,
    exportWorkflows,
    importWorkflows
} from './storage.js';

import { 
    createWorkflow, 
    updateWorkflow,
    nextStep,
    resetWorkflow
} from './workflow.js';

import {
    createWindowElement,
    updateWindowContent,
    attachWindowEvents,
    showEmptyState,
    showToast
} from './window-manager.js';

/**
 * 应用状态
 */
const App = {
    workflows: [],
    windowElements: new Map() // workflowId -> DOM element
};

/**
 * 初始化应用
 */
function init() {
    // 加载已保存的工作流
    App.workflows = loadWorkflows();
    
    // 渲染所有工作流
    renderAllWorkflows();
    
    // 绑定全局事件
    attachGlobalEvents();
    
    // 设置自动保存
    setupAutoSave();
    
    console.log('e 开户助手已启动');
}

/**
 * 渲染所有工作流窗口
 */
function renderAllWorkflows() {
    const workspace = document.getElementById('workspace');
    
    // 清空工作区（保留空状态元素）
    const emptyState = document.getElementById('emptyState');
    workspace.innerHTML = '';
    workspace.appendChild(emptyState);
    
    // 显示/隐藏空状态
    showEmptyState(App.workflows.length === 0);
    
    // 渲染每个工作流
    App.workflows.forEach(workflow => {
        addWorkflowWindow(workflow);
    });
}

/**
 * 添加工作流窗口到页面
 * @param {Object} workflow - 工作流对象
 */
function addWorkflowWindow(workflow) {
    const workspace = document.getElementById('workspace');
    const windowEl = createWindowElement(workflow);
    
    // 绑定事件
    attachWindowEvents(windowEl, {
        onMinimize: handleMinimize,
        onClose: handleClose,
        onUpdateName: handleUpdateName,
        onUpdateNotes: handleUpdateNotes,
        onNext: handleNext,
        onSave: handleSave,
        onReset: handleReset
    });
    
    // 添加到 DOM
    workspace.appendChild(windowEl);
    
    // 保存引用
    App.windowElements.set(workflow.id, windowEl);
}

/**
 * 查找工作流
 * @param {string} workflowId - 工作流 ID
 * @returns {Object|undefined} 工作流对象
 */
function findWorkflow(workflowId) {
    return App.workflows.find(wf => wf.id === workflowId);
}

/**
 * 更新工作流并保存
 * @param {string} workflowId - 工作流 ID
 * @param {Object} updates - 更新内容
 */
function updateAndSave(workflowId, updates) {
    const index = App.workflows.findIndex(wf => wf.id === workflowId);
    if (index === -1) return;
    
    // 更新工作流
    App.workflows[index] = updateWorkflow(App.workflows[index], updates);
    
    // 更新 UI
    const windowEl = App.windowElements.get(workflowId);
    if (windowEl) {
        updateWindowContent(windowEl, App.workflows[index]);
    }
    
    // 防抖保存
    debounceSaveWorkflows(App.workflows);
}

/**
 * 事件处理器：最小化
 */
function handleMinimize(workflowId) {
    const workflow = findWorkflow(workflowId);
    if (!workflow) return;
    
    workflow.position.minimized = !workflow.position.minimized;
    debounceSaveWorkflows(App.workflows);
}

/**
 * 事件处理器：关闭
 */
function handleClose(workflowId) {
    // 从数组中移除
    App.workflows = App.workflows.filter(wf => wf.id !== workflowId);
    
    // 移除 DOM 元素
    const windowEl = App.windowElements.get(workflowId);
    if (windowEl) {
        windowEl.remove();
        App.windowElements.delete(workflowId);
    }
    
    // 保存并更新空状态
    saveWorkflows(App.workflows);
    showEmptyState(App.workflows.length === 0);
}

/**
 * 事件处理器：更新名称
 */
function handleUpdateName(workflowId, newName) {
    updateAndSave(workflowId, { customerName: newName });
}

/**
 * 事件处理器：更新笔记
 */
function handleUpdateNotes(workflowId, notes) {
    updateAndSave(workflowId, { notes });
}

/**
 * 事件处理器：下一步
 */
function handleNext(workflowId) {
    const workflow = findWorkflow(workflowId);
    if (!workflow) return;
    
    const updated = nextStep(workflow);
    const index = App.workflows.findIndex(wf => wf.id === workflowId);
    App.workflows[index] = updated;
    
    // 更新 UI
    const windowEl = App.windowElements.get(workflowId);
    if (windowEl) {
        updateWindowContent(windowEl, updated);
    }
    
    // 保存
    debounceSaveWorkflows(App.workflows);
    
    // 如果完成，显示提示
    if (updated.status === 'completed') {
        showToast('🎉 工作流已完成！', 3000);
    }
}

/**
 * 事件处理器：保存
 */
function handleSave(workflowId) {
    saveWorkflows(App.workflows);
}

/**
 * 事件处理器：重置
 */
function handleReset(workflowId) {
    const workflow = findWorkflow(workflowId);
    if (!workflow) return;
    
    const reset = resetWorkflow(workflow);
    const index = App.workflows.findIndex(wf => wf.id === workflowId);
    App.workflows[index] = reset;
    
    // 更新 UI
    const windowEl = App.windowElements.get(workflowId);
    if (windowEl) {
        updateWindowContent(windowEl, reset);
    }
    
    // 保存
    saveWorkflows(App.workflows);
    showToast('已重置');
}

/**
 * 绑定全局事件
 */
function attachGlobalEvents() {
    // 新建工作流按钮
    const addBtn = document.getElementById('addWorkflowBtn');
    addBtn.addEventListener('click', () => {
        const workflow = createWorkflow();
        App.workflows.push(workflow);
        addWorkflowWindow(workflow);
        saveWorkflows(App.workflows);
        showEmptyState(false);
        showToast('已创建新工作流');
    });
    
    // 导出按钮
    const exportBtn = document.getElementById('exportBtn');
    exportBtn.addEventListener('click', () => {
        if (App.workflows.length === 0) {
            showToast('没有工作流可导出');
            return;
        }
        exportWorkflows(App.workflows);
        showToast('已导出');
    });
    
    // 导入按钮
    const importBtn = document.getElementById('importBtn');
    const fileInput = document.getElementById('importFileInput');
    
    importBtn.addEventListener('click', () => {
        fileInput.click();
    });
    
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const workflows = await importWorkflows(file);
            
            // 合并工作流（避免 ID 冲突）
            const existingIds = new Set(App.workflows.map(wf => wf.id));
            const newWorkflows = workflows.filter(wf => !existingIds.has(wf.id));
            
            App.workflows.push(...newWorkflows);
            saveWorkflows(App.workflows);
            renderAllWorkflows();
            
            showToast(`已导入 ${newWorkflows.length} 个工作流`);
        } catch (error) {
            showToast('导入失败：' + error.message);
        }
        
        // 重置文件输入
        fileInput.value = '';
    });
}

/**
 * 设置自动保存（每 30 秒）
 */
function setupAutoSave() {
    setInterval(() => {
        if (App.workflows.length > 0) {
            saveWorkflows(App.workflows);
            console.log('自动保存完成');
        }
    }, 30000);
}

/**
 * 页面卸载前保存
 */
window.addEventListener('beforeunload', () => {
    saveWorkflows(App.workflows);
});

// 启动应用
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
