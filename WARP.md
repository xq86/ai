# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This project is a simple static web application for mobile banking "e 开户" (e-account opening) promotion and onboarding. It serves as an AI-assisted semi-automated RPA (Robotic Process Automation) tool.

**Core Purpose**: Help bank staff efficiently manage multiple customer account registration workflows simultaneously with visual workflow tracking, note-taking, and status monitoring.

### Key Features

- **Multi-window workflow system**: Track multiple customer registration processes in parallel
- **Visual workflow**: Mermaid.js flowcharts for each registration step
- **Real-time status**: Color-coded indicators (e.g., pending/in-progress/completed/error)
- **Inline notes**: Textarea per workflow for operator annotations
- **Window controls**: Minimize, resize, drag-and-drop positioning
- **Contenteditable**: Direct inline editing of workflow metadata
- **AI integration (planned)**: Chat assistant for guidance and automation

## Development Commands

This is currently a pure static web project with no build system configured. To develop:

```pwsh
# Serve locally (using Python)
python -m http.server 8000

# Or using Node.js http-server (if installed)
npx http-server -p 8000
```

Open browser to `http://localhost:8000`

## Project Architecture

**Current state**: Planning phase - only documentation exists (README.md, note.txt)

**Target stack**:
- Pure static HTML/CSS/JavaScript (no build tools required)
- Mermaid.js (CDN) for flowchart rendering
- LocalStorage for state persistence
- CSS Grid/Flexbox for responsive layout

**Application structure**:
```
index.html          # Main entry point
├── styles/
│   └── main.css    # Mobile-first responsive styles
├── scripts/
│   ├── app.js      # Main application logic
│   ├── window-manager.js   # Multi-window system
│   ├── workflow.js         # Workflow state management
│   └── storage.js          # LocalStorage utilities
└── workflows/
    └── e-account-opening.md  # Mermaid workflow definitions
```

### Window Management System

Each workflow window is a self-contained component with:
- **Header**: Title, timestamp, status badge, minimize/close buttons
- **Body**: Split view with Mermaid diagram (left) and notes textarea (right)
- **Footer**: Quick actions (save, reset, export)
- **State**: Persisted in LocalStorage with unique workflow ID

### Workflow State Model

```javascript
{
  id: "uuid",
  customerName: "string",
  status: "pending|in-progress|completed|error|paused",
  currentStep: "number",
  notes: "string",
  timestamps: {
    created: "ISO8601",
    updated: "ISO8601",
    completed: "ISO8601|null"
  },
  position: { x, y, width, height, minimized }
}
```

## Implementation Considerations

### Mobile-First Design
- Viewport width breakpoints: 320px (mobile), 768px (tablet), 1024px+ (desktop)
- Touch-friendly UI: minimum 44px tap targets
- Stack windows vertically on mobile, grid layout on desktop
- Swipe gestures for window navigation

### Performance
- Lazy-load Mermaid diagrams (render on window focus)
- Debounce LocalStorage writes (500ms)
- Virtual scrolling for 10+ concurrent workflows
- Use CSS transforms for animations (hardware acceleration)

### Data Persistence
- Auto-save workflow state every 30 seconds
- Export/import workflows as JSON
- Clear completed workflows after 7 days (configurable)
- Backup to file before clearing

### Extensibility
- Plugin system for AI chat integration
- Webhook support for external system notifications
- Custom workflow templates via Mermaid markdown files

## E-Account Opening Workflow Example

Typical "e 开户" registration process:

```mermaid
graph TD
    A[客户扫码] --> B[下载APP]
    B --> C[注册账号]
    C --> D[身份认证]
    D --> E[银行卡绑定]
    E --> F[设置密码]
    F --> G[视频验证]
    G --> H[提交审核]
    H --> I{审核结果}
    I -->|通过| J[开户成功]
    I -->|拒绝| K[失败处理]
```

Operators track progress through these steps, marking current position and adding notes for issues.

## Coding Guidelines

### JavaScript
- Use ES6+ features (const/let, arrow functions, destructuring)
- Prefer functional programming patterns where appropriate
- Use template literals for string interpolation
- Add JSDoc comments for complex functions
- Namespace all global functions under `App` object

### CSS
- Use CSS custom properties for theming (colors, spacing)
- BEM naming convention: `.block__element--modifier`
- Mobile-first media queries
- Avoid `!important` unless absolutely necessary

### HTML
- Semantic HTML5 elements (`<section>`, `<article>`, `<nav>`)
- ARIA attributes for accessibility
- Data attributes for state management (`data-status`, `data-workflow-id`)

### State Management
- Single source of truth in LocalStorage
- Immutable state updates (create new objects, don't mutate)
- Event-driven architecture for window communication

## Language Context

**Primary language**: Chinese (中文) for all UI text, labels, and user-facing content
**Code/comments**: English acceptable for technical implementation
**Workflow terminology**: Use banking industry standard Chinese terms
