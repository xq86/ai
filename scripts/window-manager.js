/**
 * 窗口管理模块
 * 负责工作流窗口的 UI 创建和交互
 */

import { 
    STATUS_TEXT, 
    WORKFLOW_STEPS,
    formatTimestamp, 
    calculateProgress,
    getMermaidDiagram
} from './workflow.js';

/**
 * 创建工作流窗口 DOM 元素
 * @param {Object} workflow - 工作流对象
 * @returns {HTMLElement} 窗口元素
 */
export function createWindowElement(workflow) {
    const template = document.getElementById('workflowWindowTemplate');
    const clone = template.content.cloneNode(true);
    const article = clone.querySelector('.workflow-window');
    
    // 设置工作流 ID
    article.dataset.workflowId = workflow.id;
    
    // 更新窗口内容
    updateWindowContent(article, workflow);
    
    return article;
}

/**
 * 更新窗口内容
 * @param {HTMLElement} windowEl - 窗口元素
 * @param {Object} workflow - 工作流对象
 */
export function updateWindowContent(windowEl, workflow) {
    // 更新标题
    const titleEl = windowEl.querySelector('.workflow-window__title');
    titleEl.textContent = workflow.customerName;
    
    // 更新状态
    const statusEl = windowEl.querySelector('.workflow-window__status');
    statusEl.textContent = STATUS_TEXT[workflow.status];
    statusEl.dataset.status = workflow.status;
    
    // 更新时间
    const timeEl = windowEl.querySelector('.workflow-window__time');
    timeEl.textContent = formatTimestamp(workflow.timestamps.updated);
    timeEl.dateTime = workflow.timestamps.updated;
    
    // 更新步骤
    const stepEl = windowEl.querySelector('.workflow-window__step');
    stepEl.textContent = `步骤 ${workflow.currentStep}/${WORKFLOW_STEPS.length}`;
    
    // 更新笔记
    const notesEl = windowEl.querySelector('.notes__textarea');
    notesEl.value = workflow.notes || '';
    
    // 更新进度条
    const progress = calculateProgress(workflow);
    const progressFill = windowEl.querySelector('.progress-bar__fill');
    progressFill.style.width = `${progress}%`;
    
    // 更新 Mermaid 图表
    updateMermaidDiagram(windowEl, workflow.currentStep);
    
    // 更新最小化状态
    if (workflow.position.minimized) {
        windowEl.classList.add('workflow-window--minimized');
    } else {
        windowEl.classList.remove('workflow-window--minimized');
    }
}

/**
 * 渲染 Mermaid 流程图
 * @param {HTMLElement} windowEl - 窗口元素
 * @param {number} currentStep - 当前步骤
 */
export async function updateMermaidDiagram(windowEl, currentStep) {
    const container = windowEl.querySelector('.mermaid-container');
    const diagramCode = getMermaidDiagram(currentStep);
    
    // 清空容器
    container.innerHTML = '';
    
    try {
        // 使用 Mermaid 渲染
        const { svg } = await window.mermaid.render(
            `mermaid-${windowEl.dataset.workflowId}`,
            diagramCode
        );
        container.innerHTML = svg;
    } catch (error) {
        console.error('Mermaid 渲染失败:', error);
        container.innerHTML = '<p style="color: #d93025; text-align: center;">流程图加载失败</p>';
    }
}

/**
 * 设置窗口事件监听器
 * @param {HTMLElement} windowEl - 窗口元素
 * @param {Object} callbacks - 回调函数集合
 */
export function attachWindowEvents(windowEl, callbacks) {
    const workflowId = windowEl.dataset.workflowId;
    
    // 最小化按钮
    const minimizeBtn = windowEl.querySelector('.control-btn--minimize');
    minimizeBtn.addEventListener('click', () => {
        windowEl.classList.toggle('workflow-window--minimized');
        callbacks.onMinimize?.(workflowId);
    });
    
    // 关闭按钮
    const closeBtn = windowEl.querySelector('.control-btn--close');
    closeBtn.addEventListener('click', () => {
        if (confirm('确定要关闭这个工作流吗？')) {
            callbacks.onClose?.(workflowId);
        }
    });
    
    // 标题编辑
    const titleEl = windowEl.querySelector('.workflow-window__title');
    titleEl.addEventListener('blur', (e) => {
        const newName = e.target.textContent.trim();
        if (newName) {
            callbacks.onUpdateName?.(workflowId, newName);
        }
    });
    
    titleEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.target.blur();
        }
    });
    
    // 笔记编辑
    const notesEl = windowEl.querySelector('.notes__textarea');
    notesEl.addEventListener('input', (e) => {
        callbacks.onUpdateNotes?.(workflowId, e.target.value);
    });
    
    // 下一步按钮
    const nextBtn = windowEl.querySelector('[data-action="next"]');
    nextBtn.addEventListener('click', () => {
        callbacks.onNext?.(workflowId);
    });
    
    // 保存按钮
    const saveBtn = windowEl.querySelector('[data-action="save"]');
    saveBtn.addEventListener('click', () => {
        callbacks.onSave?.(workflowId);
        showToast('已保存');
    });
    
    // 重置按钮
    const resetBtn = windowEl.querySelector('[data-action="reset"]');
    resetBtn.addEventListener('click', () => {
        if (confirm('确定要重置这个工作流吗？')) {
            callbacks.onReset?.(workflowId);
        }
    });
}

/**
 * 显示临时提示消息
 * @param {string} message - 提示消息
 * @param {number} duration - 显示时长 (ms)
 */
export function showToast(message, duration = 2000) {
    // 创建 toast 元素
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background-color: #202124;
        color: white;
        padding: 8px 16px;
        border-radius: 6px;
        font-size: 13px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        animation: fadeIn 0.2s ease;
    `;
    toast.textContent = message;
    
    // 添加到页面
    document.body.appendChild(toast);
    
    // 自动移除
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.2s ease';
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 200);
    }, duration);
}

/**
 * 显示空状态
 * @param {boolean} show - 是否显示
 */
export function showEmptyState(show) {
    const emptyState = document.getElementById('emptyState');
    if (show) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }
}

/**
 * 添加 CSS 动画
 */
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from { opacity: 0; transform: translateX(-50%) translateY(-10px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
    }
    @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
    }
`;
document.head.appendChild(style);
