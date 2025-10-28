/**
 * 工作流状态管理模块
 */

/**
 * 生成唯一 ID
 * @returns {string} UUID
 */
function generateId() {
    return 'wf-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

/**
 * 工作流步骤定义
 */
export const WORKFLOW_STEPS = [
    { id: 1, name: '客户扫码', key: 'scan' },
    { id: 2, name: '下载APP', key: 'download' },
    { id: 3, name: '注册账号', key: 'register' },
    { id: 4, name: '身份认证', key: 'identity' },
    { id: 5, name: '银行卡绑定', key: 'card' },
    { id: 6, name: '设置密码', key: 'password' },
    { id: 7, name: '视频验证', key: 'video' },
    { id: 8, name: '提交审核', key: 'submit' },
    { id: 9, name: '审核结果', key: 'review' },
    { id: 10, name: '开户成功', key: 'complete' }
];

/**
 * 状态文本映射
 */
export const STATUS_TEXT = {
    'pending': '待处理',
    'in-progress': '进行中',
    'completed': '已完成',
    'error': '出错',
    'paused': '已暂停'
};

/**
 * 创建新工作流
 * @param {string} customerName - 客户名称
 * @returns {Object} 工作流对象
 */
export function createWorkflow(customerName = '新客户') {
    const now = new Date().toISOString();
    
    return {
        id: generateId(),
        customerName,
        status: 'pending',
        currentStep: 0,
        notes: '',
        timestamps: {
            created: now,
            updated: now,
            completed: null
        },
        position: {
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            minimized: false
        }
    };
}

/**
 * 更新工作流
 * @param {Object} workflow - 工作流对象
 * @param {Object} updates - 更新内容
 * @returns {Object} 新的工作流对象
 */
export function updateWorkflow(workflow, updates) {
    return {
        ...workflow,
        ...updates,
        timestamps: {
            ...workflow.timestamps,
            updated: new Date().toISOString(),
            ...(updates.status === 'completed' && {
                completed: new Date().toISOString()
            })
        }
    };
}

/**
 * 进入下一步
 * @param {Object} workflow - 工作流对象
 * @returns {Object} 更新后的工作流
 */
export function nextStep(workflow) {
    const nextStepNum = Math.min(workflow.currentStep + 1, WORKFLOW_STEPS.length);
    const status = nextStepNum === WORKFLOW_STEPS.length ? 'completed' : 'in-progress';
    
    return updateWorkflow(workflow, {
        currentStep: nextStepNum,
        status
    });
}

/**
 * 重置工作流
 * @param {Object} workflow - 工作流对象
 * @returns {Object} 重置后的工作流
 */
export function resetWorkflow(workflow) {
    return updateWorkflow(workflow, {
        status: 'pending',
        currentStep: 0,
        timestamps: {
            ...workflow.timestamps,
            completed: null
        }
    });
}

/**
 * 计算进度百分比
 * @param {Object} workflow - 工作流对象
 * @returns {number} 进度百分比 (0-100)
 */
export function calculateProgress(workflow) {
    return Math.round((workflow.currentStep / WORKFLOW_STEPS.length) * 100);
}

/**
 * 格式化时间戳
 * @param {string} isoString - ISO 时间字符串
 * @returns {string} 格式化的时间
 */
export function formatTimestamp(isoString) {
    if (!isoString) return '-';
    
    const date = new Date(isoString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    
    return date.toLocaleDateString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * 获取 Mermaid 流程图定义
 * @param {number} currentStep - 当前步骤
 * @returns {string} Mermaid 代码
 */
export function getMermaidDiagram(currentStep) {
    const steps = WORKFLOW_STEPS.map((step, index) => {
        const isCurrent = index + 1 === currentStep;
        const isPassed = index + 1 < currentStep;
        const style = isCurrent ? ':::current' : (isPassed ? ':::passed' : '');
        return `    ${step.key}[${step.name}]${style}`;
    });
    
    const connections = WORKFLOW_STEPS.slice(0, -1).map((step, index) => {
        const nextStep = WORKFLOW_STEPS[index + 1];
        return `    ${step.key} --> ${nextStep.key}`;
    });
    
    // 添加审核结果的分支
    connections[connections.length - 1] = `    ${WORKFLOW_STEPS[7].key} --> ${WORKFLOW_STEPS[8].key}`;
    connections.push(`    ${WORKFLOW_STEPS[8].key} -->|通过| ${WORKFLOW_STEPS[9].key}`);
    connections.push(`    ${WORKFLOW_STEPS[8].key} -->|拒绝| error[失败处理]:::error`);
    
    return `graph TD
${steps.join('\n')}
${connections.join('\n')}
    classDef current fill:#1a73e8,stroke:#1557b0,stroke-width:2px,color:#fff
    classDef passed fill:#1e8e3e,stroke:#137333,stroke-width:1px,color:#fff
    classDef error fill:#d93025,stroke:#b31412,stroke-width:1px,color:#fff`;
}
