/**
 * LocalStorage 工具模块
 * 负责工作流数据的持久化存储
 */

const STORAGE_KEY = 'e-account-workflows';
const AUTO_SAVE_DELAY = 500; // 防抖延迟 (ms)

let saveTimeout = null;

/**
 * 从 LocalStorage 读取所有工作流
 * @returns {Array} 工作流数组
 */
export function loadWorkflows() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('加载工作流失败:', error);
        return [];
    }
}

/**
 * 保存所有工作流到 LocalStorage
 * @param {Array} workflows - 工作流数组
 */
export function saveWorkflows(workflows) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(workflows));
    } catch (error) {
        console.error('保存工作流失败:', error);
    }
}

/**
 * 防抖保存 - 延迟保存以减少写入次数
 * @param {Array} workflows - 工作流数组
 */
export function debounceSaveWorkflows(workflows) {
    if (saveTimeout) {
        clearTimeout(saveTimeout);
    }
    
    saveTimeout = setTimeout(() => {
        saveWorkflows(workflows);
    }, AUTO_SAVE_DELAY);
}

/**
 * 导出工作流为 JSON 文件
 * @param {Array} workflows - 工作流数组
 */
export function exportWorkflows(workflows) {
    const data = JSON.stringify(workflows, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `e-account-workflows-${timestamp}.json`;
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * 从 JSON 文件导入工作流
 * @param {File} file - JSON 文件
 * @returns {Promise<Array>} 工作流数组
 */
export function importWorkflows(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const workflows = JSON.parse(e.target.result);
                if (!Array.isArray(workflows)) {
                    throw new Error('无效的工作流数据格式');
                }
                resolve(workflows);
            } catch (error) {
                reject(error);
            }
        };
        
        reader.onerror = () => reject(new Error('文件读取失败'));
        reader.readAsText(file);
    });
}

/**
 * 清理已完成的旧工作流
 * @param {Array} workflows - 工作流数组
 * @param {number} daysToKeep - 保留天数，默认 7 天
 * @returns {Array} 清理后的工作流数组
 */
export function cleanOldWorkflows(workflows, daysToKeep = 7) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    return workflows.filter(workflow => {
        if (workflow.status !== 'completed') {
            return true; // 保留未完成的工作流
        }
        
        const completedDate = new Date(workflow.timestamps.completed);
        return completedDate > cutoffDate;
    });
}

/**
 * 获取存储使用情况
 * @returns {Object} 存储信息
 */
export function getStorageInfo() {
    const data = localStorage.getItem(STORAGE_KEY) || '';
    const bytes = new Blob([data]).size;
    const kb = (bytes / 1024).toFixed(2);
    
    return {
        bytes,
        kb,
        itemCount: loadWorkflows().length
    };
}
