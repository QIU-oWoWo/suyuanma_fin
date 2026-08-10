# 雅迪配件 OMS 前端设计语言规范

> 版本：v1.0 | 更新日期：2026-07-31  
> 适用范围：雅迪配件订单管理系统（OMS）所有前端平台

---

## 目录

1. [技术栈](#1-技术栈)
2. [品牌配色体系](#2-品牌配色体系)
3. [语义色值系统](#3-语义色值系统)
4. [排版系统](#4-排版系统)
5. [布局架构](#5-布局架构)
6. [组件设计规范](#6-组件设计规范)
7. [页面设计模式](#7-页面设计模式)
8. [表格设计模式](#8-表格设计模式)
9. [表单设计模式](#9-表单设计模式)
10. [交互与动效](#10-交互与动效)
11. [图标系统](#11-图标系统)
12. [数据可视化](#12-数据可视化)
13. [路由与导航](#13-路由与导航)
14. [类型定义规范](#14-类型定义规范)
15. [代码组织规范](#15-代码组织规范)

---

## 1. 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| 构建工具 | Vite | ^8.1.1 |
| 前端框架 | React | ^19.2.7 |
| 类型系统 | TypeScript | ~6.0.2 |
| UI 组件库 | Ant Design (antd) | ^6.5.1 |
| 图标库 | @ant-design/icons | ^6.3.2 |
| 图表库 | @ant-design/charts | ^2.6.7 |
| 路由 | react-router-dom | ^7.18.1 |
| 日期处理 | dayjs | ^1.11.21 |
| 代码检查 | oxlint | ^1.71.0 |

**关键决策：**
- 以 Ant Design 6 作为基础组件库，通过 ConfigProvider 注入全局主题 Token
- 使用 CSS 变量定义业务语义色值（状态颜色体系）
- 全局样式通过 `src/index.css` 统一管理，组件级样式采用内联 `style` 属性

---

## 2. 品牌配色体系

品牌：**雅迪（Yadea）** — 白 + 橙配色方案

### 2.1 主题 Token（Ant Design ConfigProvider）

```typescript
// src/theme.ts
const theme: ThemeConfig = {
  token: {
    colorPrimary:        '#FF6B00',   // 品牌主色（橙色）
    colorInfo:           '#FF6B00',   // 信息色（同主色）
    colorSuccess:        '#16A34A',   // 成功色（绿色）
    colorWarning:        '#F59E0B',   // 警告色（琥珀色）
    colorError:          '#E11D48',   // 错误色（玫瑰红）
    colorTextBase:       '#1A1A1A',   // 文字基础色
    colorBgBase:         '#FFFFFF',   // 背景基础色
    colorBgContainer:    '#FFFFFF',   // 容器背景色
    colorBgLayout:       '#F5F5F5',   // 布局背景色
    borderRadius:        6,           // 默认圆角
    fontSize:            14,           // 默认字号
    controlHeight:       36,           // 控件高度
    lineHeight:          1.5715,       // 行高
  },
};
```

### 2.2 灰度色阶

| Token | 色值 | 用途 |
|-------|------|------|
| `#1A1A1A` | 极深灰 | 主文字色 |
| `#595959` | 深灰 | 次要文字、表头文字 |
| `#8C8C8C` | 中灰 | 辅助文字、占位符 |
| `#BFBFBF` | 浅灰 | 禁用态文字、暗色菜单文字 |
| `#D9D9D9` | 更浅灰 | 滚动条滑块 |
| `#F0F0F0` | 边框灰 | 表格边框、分割线 |
| `#F5F5F5` | 背景灰 | 全局布局背景 |
| `#FAFAFA` | 极浅灰 | 表头背景、配置卡片背景 |
| `#FFFFFF` | 白色 | 容器/卡片背景 |

### 2.3 组件级 Token 覆盖

| 组件 | Token | 值 | 说明 |
|------|-------|-----|------|
| **Layout** | headerBg | `#FFFFFF` | 顶栏背景 |
| | headerHeight | `56` | 顶栏高度 |
| | siderBg | `#1A1A1A` | 侧边栏背景 |
| | triggerBg | `#262626` | 折叠触发器背景 |
| **Menu** | darkItemBg | `#1A1A1A` | 暗色菜单项背景 |
| | darkItemColor | `#BFBFBF` | 暗色菜单项文字 |
| | darkItemHoverBg | `#FF6B00` | 菜单项悬停背景（橙色） |
| | darkItemSelectedBg | `#FF6B00` | 菜单项选中背景（橙色） |
| | darkSubMenuItemBg | `#141414` | 子菜单背景（更深） |
| **Table** | headerBg | `#FAFAFA` | 表头背景 |
| | headerColor | `#595959` | 表头文字色 |
| | rowHoverBg | `#FFF3E8` | 行悬停（浅橙色） |
| | borderColor | `#F0F0F0` | 边框色 |
| | cellPaddingBlock | `10` | 单元格垂直内边距 |
| | cellPaddingInline | `12` | 单元格水平内边距 |
| **Button** | primaryShadow | `0 2px 0 rgba(255,107,0,0.1)` | 主按钮阴影 |
| **Tabs** | inkBarColor | `#FF6B00` | 激活指示条 |
| | itemActiveColor | `#FF6B00` | 激活项文字色 |
| | itemHoverColor | `#FF8533` | 悬停项文字色（浅橙） |
| **Card** | borderRadiusLG | `8` | 大卡片圆角 |
| **Input** | activeBorderColor | `#FF6B00` | 聚焦边框 |
| | hoverBorderColor | `#FF8533` | 悬停边框 |
| **Select** | optionSelectedBg | `#FFF3E8` | 选项选中背景 |
| | optionSelectedColor | `#FF6B00` | 选项选中文字 |
| **Pagination** | itemActiveBg | `#FF6B00` | 当前页按钮背景 |
| **Steps** | dotSize | `8` | 步骤点大小 |
| **Badge** | colorPrimary | `#E11D48` | 徽标颜色 |
| **Tag** | borderRadiusSM | `4` | 小标签圆角 |

---

## 3. 语义色值系统

### 3.1 CSS 变量定义（`src/index.css`）

```css
:root {
  --status-neutral: #6B7280;   /* 中性/默认 */
  --status-normal:  #4F46E5;   /* 正常/进行中（靛蓝） */
  --status-warning: #D97706;   /* 警告/注意（琥珀） */
  --status-error:   #DC2626;   /* 错误/异常（红色） */
  --status-success: #059669;   /* 成功/完成（绿色） */
}
```

### 3.2 状态色值映射规则

| 语义 | CSS 变量 | 色值 | 适用场景 |
|------|----------|------|----------|
| 中性 | `--status-neutral` | `#6B7280` | 待审核、已取消、默认态 |
| 正常 | `--status-normal` | `#4F46E5` | 排单中、拣货中、运输中 |
| 警告 | `--status-warning` | `#D97706` | 部分发货、退货处理中 |
| 错误 | `--status-error` | `#DC2626` | 异常挂起、订单终止、缺件 |
| 成功 | `--status-success` | `#059669` | 已签收、已完成、已确认 |

### 3.3 状态胶囊徽章（Status Badge）

```css
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 9999px;      /* 胶囊形状 */
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
}

.status-badge--lg {
  padding: 4px 16px;
  font-size: 16px;
  line-height: 28px;
}

/* 各状态背景色 */
.status-badge--normal  { background: #EEF2FF; color: var(--status-normal); }
.status-badge--warning { background: #FEF3C7; color: var(--status-warning); }
.status-badge--error   { background: #FEE2E2; color: var(--status-error); }
.status-badge--success { background: #ECFDF5; color: var(--status-success); }
.status-badge--neutral { background: #F3F4F6; color: var(--status-neutral); }
```

### 3.4 Ant Design Tag 颜色映射

所有业务状态通过 Ant Design 的 `<Tag color={...}>` 渲染，颜色值从各 `*_MAP` 常量中取值。详细映射参见 [14.4 节](#144-状态映射常量)。

---

## 4. 排版系统

### 4.1 字体族

```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 
             'Helvetica Neue', Arial, 'PingFang SC', 'Hiragino Sans GB', 
             'Microsoft YaHei', sans-serif;
```

系统原生字体优先，中文字体回退链：苹方 → 冬青黑体 → 微软雅黑。

### 4.2 字号层级

| 层级 | 字号 | 字重 | 用途 |
|------|------|------|------|
| H4 页面标题 | 由 antd Title level=4 决定 | 默认 | 页面主标题 |
| 正文 | 14px | 400 | 默认正文 |
| 次要文字 | 13px | 400 | 卡片描述、辅助信息 |
| 辅助文字 | 12px | 400 | 标签内文字、时间戳 |
| 小号文字 | 11px | 400 | 包裹摘要、物流详情 |
| 代码/编号 | 12-13px | 500 | SKU编码、订单号、运单号，使用 `monospace` |

### 4.3 文字颜色层级

| Token / 色值 | 用途 |
|-------------|------|
| `#1A1A1A` | 主文字 |
| `#595959` | 次要文字、标题 |
| `#8C8C8C` / `type="secondary"` | 辅助说明文字 |
| `#BFBFBF` | 禁用态文字 |
| `#FF6B00` | 链接色、可点击文字、价格高亮 |

### 4.4 文字组件使用

```tsx
// 页面标题
<Title level={4} style={{ margin: 0 }}>页面名称</Title>

// 辅助描述
<Text type="secondary">欢迎回来，张建国。以下是今日运营概览。</Text>

// 强调文字
<Text strong style={{ fontSize: 14 }}>标题文字</Text>

// 删除线文字
<Text delete>已禁用项</Text>

// 斜体备注
<Text type="secondary" italic>备注内容</Text>
```

---

## 5. 布局架构

### 5.1 整体结构

```
┌────────────────────────────────────────────────┐
│  Sider (fixed, dark)    │  Header (sticky, 56px)│
│  width: 220 / 64        │  bg: #FFFFFF          │
│  bg: #1A1A1A            ├───────────────────────┤
│                         │                       │
│  - Logo (56px高)        │  Content              │
│  - 暗色菜单             │  padding: 24px        │
│    - 选中/悬停 = 橙色   │  bg: #F5F5F5          │
│                         │  min-height: calc(    │
│                         │    100vh - 56px)      │
│                         │                       │
└────────────────────────────────────────────────┘
```

### 5.2 关键尺寸

| 元素 | 尺寸 | 说明 |
|------|------|------|
| 侧边栏展开宽度 | 220px | 固定定位 |
| 侧边栏折叠宽度 | 64px | 仅显示图标 |
| 顶栏高度 | 56px | sticky 定位 |
| 内容区内边距 | 24px | 四周统一 |
| 卡片间距 | 16px | Grid gutter |
| 区块间距 | 24px | 页面级区块 |

### 5.3 主布局实现（`src/layouts/MainLayout.tsx`）

```tsx
<Layout style={{ minHeight: '100vh' }}>
  {/* 侧边栏：fixed, 220/64px */}
  <Sider trigger={null} collapsible collapsed={collapsed}
    width={220} collapsedWidth={64}
    style={{ overflow: 'auto', height: '100vh', position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 100 }} />

  {/* 右侧主区域 */}
  <Layout style={{ marginLeft: collapsed ? 64 : 220, transition: 'all 0.2s' }}>
    {/* Sticky 顶栏 */}
    <Header style={{ padding: '0 24px', position: 'sticky', top: 0, zIndex: 99, height: 56 }} />

    {/* 内容区 */}
    <Content style={{ padding: 24, background: '#F5F5F5', minHeight: 'calc(100vh - 56px)' }}>
      <Outlet />
    </Content>
  </Layout>
</Layout>
```

### 5.4 详情页布局

详情页采用**左主（17列）+ 右侧栏（7列）**的布局：

```tsx
<Row gutter={16}>
  <Col span={17}>  {/* 主体内容 */}  </Col>
  <Col span={7}>   {/* 侧边信息栏 */} </Col>
</Row>
```

### 5.5 面包屑

详情页使用 Ant Design Breadcrumb 提供返回导航：

```tsx
<Breadcrumb
  style={{ marginBottom: 16 }}
  items={[
    { title: <a onClick={() => navigate('/orders')}>订单管理</a> },
    { title: `详情 ${order.orderNo}` },
  ]}
/>
```

---

## 6. 组件设计规范

### 6.1 卡片（Card）

```tsx
// 默认卡片
<Card style={{ marginBottom: 16 }}>...</Card>

// 小号卡片（配置面板/筛选区）
<Card size="small" style={{ marginBottom: 16, background: '#FAFAFA' }}
  title={<Space><SettingOutlined /><Text strong>标题</Text></Space>}>
  ...
</Card>

// 可点击统计卡片（带顶部色条）
<Card className="stat-card" hoverable
  style={{ borderTop: '3px solid #FF6B00' }}>
  <Statistic ... />
</Card>
```

**卡片 hover 效果：**
```css
.stat-card { transition: box-shadow 0.3s ease; }
.stat-card:hover { box-shadow: 0 4px 12px rgba(255, 107, 0, 0.15); }
```

### 6.2 配置入口卡片

用于规则/配置类操作入口，统一使用以下卡片样式：

```tsx
<div
  onClick={() => setActiveDrawer(ruleKey)}
  style={{
    cursor: 'pointer', padding: '14px 16px', borderRadius: 8,
    background: '#FFFFFF', border: '1px solid #F0F0F0',
    transition: 'all 0.2s', height: '100%',
  }}
  onMouseEnter={(e) => {
    e.currentTarget.style.borderColor = ruleColor;
    e.currentTarget.style.boxShadow = `0 2px 8px ${ruleColor}20`;
  }}
  onMouseLeave={(e) => {
    e.currentTarget.style.borderColor = '#F0F0F0';
    e.currentTarget.style.boxShadow = 'none';
  }}
>
  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
    <span style={{ fontSize: 20, color: ruleColor }}>{icon}</span>
    <div>
      <Text strong style={{ fontSize: 13 }}>{title}</Text><br />
      <Text type="secondary" style={{ fontSize: 11 }}>{desc}</Text>
    </div>
  </div>
</div>
```

### 6.3 折叠区块（CollapsibleSection）

自定义可折叠区块组件，用于详情页的展开/收起内容：

```tsx
function CollapsibleSection({ title, icon, badge, summary, defaultExpanded = false, children }) {
  return (
    <div style={{ marginBottom: 12, background: '#FFF', borderRadius: 8, border: '1px solid #F0F0F0' }}>
      <div onClick={toggle} style={{
        cursor: 'pointer', padding: '10px 16px', display: 'flex',
        alignItems: 'center', gap: 10, userSelect: 'none'
      }}>
        {icon}
        <Text strong style={{ fontSize: 14 }}>{title}</Text>
        {badge}
        <Text type="secondary" style={{ fontSize: 12, flex: 1 }}>{summary}</Text>
        {expanded ? <UpOutlined /> : <DownOutlined />}
      </div>
      {expanded && <div style={{ padding: '0 16px 12px', borderTop: '1px solid #F0F0F0' }}>{children}</div>}
    </div>
  );
}
```

### 6.4 抽屉（Drawer）

所有配置面板使用右侧 Drawer，统一宽度 480px：

```tsx
<Drawer
  title={<Space>{icon}<span>{title}</span></Space>}
  open={activeDrawer !== null}
  onClose={() => setActiveDrawer(null)}
  width={480}
  extra={<Button type="primary" size="small" onClick={save}>保存配置</Button>}
>
  {renderDrawerContent()}
</Drawer>
```

### 6.5 批量操作栏

选中表格行后出现的操作栏：

```tsx
<Card size="small" style={{
  marginBottom: 16, background: '#FFF3E8',
  border: '1px solid #FFD6A5'
}}>
  <Space wrap>
    <span>已选择 <span style={{ color: '#FF6B00', fontWeight: 500 }}>{n}</span> 条</span>
    <Button size="small" type="primary" icon={...} onClick={...}>批量操作</Button>
    <a onClick={clear} style={{ color: '#8C8C8C' }}>取消选择</a>
  </Space>
</Card>
```

### 6.6 提示卡片

```tsx
// 信息提示（浅橙背景）
<Card size="small" style={{ background: '#FFF3E8', border: '1px solid #FFD6A5' }}>
  <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: '#FF6B00' }}>
    <li>提示内容</li>
  </ul>
</Card>

// 异常高亮行
.exception-row { background: #FFFBEB; }
```

### 6.7 状态流程追踪器（订单详情）

7 节点横向步骤指示器，白橙配色：

```
 ● ─── ● ─── ● ─── ◉ ─── ○ ─── ○ ─── ○
下单  审核中  排单中  拣货中  待发货  运输中  已签收/完成
```

- **已完成节点**：`#FF6B00`（橙色实心 + 白色对勾图标）
- **当前活跃节点**：`#FF6B00`（橙色边框 + 白色内点 + 发光效果）
- **未来节点**：`#BFBFBF`（灰色边框空心）
- **连接线**：已完成 `#FF6B00`，未完成 `#E8E8E8`
- **发光效果**：`box-shadow: 0 0 0 6px rgba(255,107,0,0.10)`

### 6.8 包裹卡片（PkgCard）

订单详情中的包裹信息卡片，可展开查看明细：

```tsx
<div style={{
  marginBottom: 10, border: `1px solid ${statusColor}30`,
  borderRadius: 6, overflow: 'hidden'
}}>
  {/* 头部：包裹编号、状态Tag、预计时间、物流信息 */}
  <div onClick={toggle} style={{
    cursor: 'pointer', padding: '10px 14px',
    background: `${statusColor}08`, display: 'flex', alignItems: 'center', gap: 8
  }}>
    <Tag>包裹{i+1}</Tag>
    <Tag>{statusLabel}</Tag>
    <Text>预计发货/到货时间...</Text>
    <TruckOutlined /> 物流公司 · 运单号
  </div>
  {/* 展开：商品明细表格 + 物流轨迹时间线 */}
</div>
```

---

## 7. 页面设计模式

### 7.1 列表页标准结构

```
┌─────────────────────────────────────────────┐
│  页面标题                  [新建] [重置]     │  ← 标题栏
├─────────────────────────────────────────────┤
│  配置入口卡片（可选）                        │  ← 配置卡片区
├─────────────────────────────────────────────┤
│  [Tab1 (3)] [Tab2 (5)] [Tab3 (1)] ...       │  ← 状态 Tab（Badge 计数）
├─────────────────────────────────────────────┤
│  [筛选输入框] [筛选选择器] ...  [列设置]     │  ← 筛选区
├─────────────────────────────────────────────┤
│  [批量操作栏]（选中行时出现）                │  ← 批量操作
├─────────────────────────────────────────────┤
│  ┌───────────────────────────────────────┐  │
│  │  Data Table                            │  │  ← 数据表格
│  │  (rowSelection, sorter, pagination)    │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

### 7.2 仪表盘页（Dashboard）

- **指标卡片行**：5 列均分（`md={Math.floor(24/5)}`），带顶部 3px 色条和 hover 阴影
- **快捷操作 + 图表行**：左侧 6 列快捷入口（2×2 网格），右侧 18 列趋势图
- **预警列表**：小号表格，无分页，点击行跳转

### 7.3 详情页标准结构

```
┌─────────────────────────────────────────────┐
│  面包屑                                       │
├─────────────────────────────────────────────┤
│  头部状态卡片（状态Tag + 流程条 + 操作按钮）   │
├─────────────────────────────────────────────┤
│  特殊类型专用模块（预约/定制/地址修改等）      │
├──────────────────────┬──────────────────────┤
│  主体（17列）         │  侧边栏（7列）        │
│  - 包裹列表           │  - 订单信息           │
│  - 商品明细表格       │  - 收货信息           │
│  - 供应商协同（折叠）  │  - 关联异常           │
│                      │  - 电子交货单         │
│                      │  - 操作日志           │
└──────────────────────┴──────────────────────┘
```

### 7.4 空状态/占位页面

```tsx
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div style={{ background: '#FFFFFF', borderRadius: 8, padding: '80px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🚧</div>
      <h2 style={{ color: '#595959', marginBottom: 8 }}>{title}</h2>
      <p style={{ color: '#8C8C8C' }}>此模块正在开发中，敬请期待...</p>
    </div>
  );
}
```

---

## 8. 表格设计模式

### 8.1 表格基本配置

```tsx
<Table
  rowKey="唯一标识"            // 必须设置
  columns={columns}            // 列定义
  dataSource={filteredData}    // 数据源
  rowSelection={{ selectedRowKeys, onChange }}  // 多选
  scroll={{ x: 1100 }}         // 横向滚动
  size="middle"                // 中等尺寸
  pagination={{
    defaultPageSize: 20,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (total, range) => `共 ${total} 条，${range[0]}-${range[1]}`,
  }}
  onRow={(record) => ({
    onClick: () => navigate(`/detail/${record.id}`),  // 行点击跳转
  })}
/>
```

### 8.2 列定义规范

```tsx
const columns: ColumnsType<DataType> = [
  {
    title: '列名',
    dataIndex: 'fieldName',
    key: 'fieldName',
    width: 120,                        // 固定宽度
    fixed: 'left' as const,            // 固定列（左右两侧）
    ellipsis: true,                    // 超长省略
    sorter: (a, b) => a.x - b.x,      // 排序
    align: 'right' as const,           // 对齐方式
    render: (value, record) => (       // 自定义渲染
      <Tag color={colorMap[value]}>{labelMap[value]}</Tag>
    ),
  },
];
```

### 8.3 列设置功能

通过 Dropdown + Checkbox 实现列可见性切换：

```tsx
<Dropdown menu={{
  items: ALL_COLUMNS.map(col => ({
    key: col.key,
    label: <Checkbox checked={visibleCols.includes(col.key)}>{col.title}</Checkbox>,
    onClick: () => toggleColumn(col.key),
  }))
}} trigger={['click']}>
  <Button icon={<SettingOutlined />}>列设置</Button>
</Dropdown>
```

### 8.4 表格内链接样式

```tsx
// 可点击的订单号/SKU编码（橙色）
<a onClick={(e) => { e.stopPropagation(); navigate(`/detail/${id}`); }}
   style={{ color: '#FF6B00', fontWeight: 500 }}>
  {id}
</a>

// SKU编码使用等宽字体
<span style={{ fontFamily: 'monospace' }}>{skuCode}</span>
```

### 8.5 金额列

```tsx
render: (amount: number) => (
  <span style={{ fontWeight: 500 }}>¥{amount.toLocaleString()}</span>
)
```

### 8.6 操作列

```tsx
{
  title: '操作', key: 'actions', fixed: 'right' as const, width: 90,
  render: (_, record) => (
    <Space size="small">
      <a onClick={(e) => { e.stopPropagation(); handleAction(record); }}
         style={{ color: '#FF6B00' }}>查看</a>
      <Dropdown menu={{ items: [...] }} trigger={['click']}>
        <a onClick={(e) => e.stopPropagation()}><MoreOutlined /></a>
      </Dropdown>
    </Space>
  ),
}
```

---

## 9. 表单设计模式

### 9.1 表单基本配置

```tsx
<Form
  form={formInstance}
  layout="vertical"           // 垂直布局（标签在上）
  initialValues={{ ... }}
>
  {/* 分区卡片 */}
  <Card title="分区标题" size="small" style={{ marginBottom: 16 }}>
    <Row gutter={16}>
      <Col span={8}>
        <Form.Item name="fieldName" label="字段标签" rules={[{ required: true }]}>
          <Select options={[...]} placeholder="请选择" />
        </Form.Item>
      </Col>
      {/* ... 更多字段 */}
    </Row>
  </Card>
</Form>
```

### 9.2 表单字段布局

- 默认 3 列（`Col span={8}`），间距 `gutter={16}`
- 标签和输入框垂直排列（`layout="vertical"`）

### 9.3 动态表单项（Form.List）

```tsx
<Form.List name="items">
  {(fields, { add, remove }) => (
    <>
      {fields.map(({ key, name }) => (
        <Row key={key} gutter={8} style={{ marginBottom: 8 }} align="middle">
          <Col span={5}>
            <Form.Item name={[name, 'skuCode']} rules={[{ required: true }]} noStyle>
              <Input placeholder="SKU编码" />
            </Form.Item>
          </Col>
          {/* ... 更多字段 */}
          <Col span={3}>
            {fields.length > 1 && <Button danger icon={<DeleteOutlined />} onClick={() => remove(name)} />}
          </Col>
        </Row>
      ))}
      <Button type="dashed" size="small" icon={<PlusOutlined />} block
        onClick={() => add({ quantity: 1, unitPrice: 0 })}>
        添加商品行
      </Button>
    </>
  )}
</Form.List>
```

### 9.4 确认弹窗模式

```tsx
Modal.confirm({
  title: '确认操作',
  icon: <ExclamationCircleOutlined style={{ color: '#FF6B00' }} />,  // 可选图标
  content: `确定要对此订单执行该操作吗？`,
  okText: '确认',
  cancelText: '取消',
  okButtonProps: { danger: true },  // 危险操作用红色
  onOk: () => {
    // 执行操作
    message.success('操作成功');
  },
});
```

### 9.5 消息反馈

```tsx
message.success('操作成功');
message.warning('请先选择订单');
message.error('未找到匹配商品');
```

---

## 10. 交互与动效

### 10.1 过渡动画

| 场景 | 动画 | 时长 |
|------|------|------|
| 侧边栏折叠/展开 | `transition: all 0.2s` | 200ms |
| 配置卡片 hover | `transition: all 0.2s` | 200ms |
| 统计卡片 hover | `transition: box-shadow 0.3s ease` | 300ms |
| 折叠区块展开 | `transition: max-height 200ms ease-out` | 200ms |
| 进度条宽度变化 | `transition: width 300ms ease` | 300ms |
| 流程节点切换 | `transition: all 0.3s ease` | 300ms |

### 10.2 Hover 效果

```css
/* 表格行悬停 */
.ant-table-row:hover { cursor: pointer; }

/* 配置卡片 hover：边框变色 + 阴影 */
borderColor → 主题色
boxShadow → `0 2px 8px ${主题色}20`

/* 快捷操作按钮：背景变浅橙 */
background: '#FAFAFA' → '#FFF3E8'
borderColor: '#F0F0F0' → 主题色
```

### 10.3 滚动条样式

```css
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-thumb { background: #D9D9D9; border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: #BFBFBF; }
::-webkit-scrollbar-track { background: transparent; }
```

### 10.4 加载与反馈

- 表格数据：客户端筛选（`useMemo`），无需加载态
- 操作确认：`Modal.confirm` 二次确认
- 操作结果：`message.success/error/warning`
- 空数据：`<Empty description="暂无数据" />` 或 `<Text type="secondary">暂无数据</Text>`

---

## 11. 图标系统

### 11.1 图标库

统一使用 `@ant-design/icons` v6，按需导入：

```tsx
import {
  ShoppingCartOutlined, ArrowUpOutlined, ArrowDownOutlined,
  SearchOutlined, BellOutlined, UserOutlined, LogoutOutlined,
  PlusOutlined, SettingOutlined, // ... 等
} from '@ant-design/icons';
```

### 11.2 图标使用场景

| 图标 | 使用场景 |
|------|----------|
| `DashboardOutlined` | 工作台 |
| `ShoppingCartOutlined` | 订单管理 |
| `WarningOutlined` | 异常中心 |
| `AppstoreOutlined` | 商品管理 |
| `BarChartOutlined` | 数据分析 |
| `DollarOutlined` | 对账中心 |
| `SettingOutlined` | 系统设置/配置 |
| `PlusOutlined` | 新建/添加 |
| `SearchOutlined` | 搜索 |
| `ReloadOutlined` | 重置筛选 |
| `DownloadOutlined` | 导出 |
| `FilterOutlined` | 筛选展开/收起 |
| `DeleteOutlined` | 删除 |
| `ExclamationCircleOutlined` | 异常/警告标记 |
| `CheckCircleOutlined` | 审核通过 |
| `CloseCircleOutlined` | 审核拒绝 |
| `ThunderboltOutlined` | 加急/快速操作 |

### 11.3 图标样式

- 图标颜色默认跟随文字色
- 功能入口图标大小：`fontSize: 20`（配置卡片）、`fontSize: 24`（快捷操作）
- 菜单图标：默认大小
- 行内图标：`fontSize: 12-16`

---

## 12. 数据可视化

### 12.1 图表库

使用 `@ant-design/charts` v2（基于 G2Plot），通过声明式组件使用：

```tsx
import { Column } from '@ant-design/charts';

<Column
  data={chartData}
  xField="date"
  yField="value"
  seriesField="type"
  isGroup                     // 分组柱状图
  height={260}
  columnStyle={{ radius: [4, 4, 0, 0] }}   // 顶部圆角
  color={['#FF6B00', '#16A34A', '#E11D48']} // 品牌色系
  legend={{ position: 'top' }}
/>
```

### 12.2 图表配色

统一使用品牌色系：
- 第 1 系列：`#FF6B00`（橙色 — 订单/主指标）
- 第 2 系列：`#16A34A`（绿色 — 完成/正向指标）
- 第 3 系列：`#E11D48`（红色 — 异常/负向指标）
- 其他系列：`#0284C7`、`#7C3AED`、`#D97706`

---

## 13. 路由与导航

### 13.1 路由配置

使用 react-router-dom v7，嵌套路由结构：

```tsx
<BrowserRouter>
  <Routes>
    <Route element={<MainLayout />}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/orders" element={<OrderList />} />
      <Route path="/orders/:orderNo" element={<OrderDetail />} />
      {/* ... */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Route>
  </Routes>
</BrowserRouter>
```

### 13.2 菜单结构

6 个一级菜单，其中 5 个有二级子菜单：

```
工作台 (/dashboard)
订单管理
  ├── 订单列表 (/orders)
  ├── 整车发货计划 (/orders/vehicle-shipping)
  └── 开票管理 (/orders/invoices)
异常中心
  ├── 异常列表 (/exceptions)
  ├── 退换货管理 (/exceptions/returns)
  └── 签收管理 (/exceptions/sign-off)
商品管理
  ├── 商品列表 (/products)
  └── 库存共享管理 (/products/inventory-share)
数据分析
  ├── 订单量预测 (/analytics/order-forecast)
  ├── 客户购买行为 (/analytics/customer-behavior)
  ├── 履约效率分析 (/analytics/fulfillment-efficiency)
  └── 三包与经营数据 (/analytics/warranty-business)
对账中心
  ├── 对账单管理 (/reconciliation)
  ├── 差异处理 (/reconciliation/differences)
  ├── 回款核销 (/reconciliation/payments)
  └── 结算报表 (/reconciliation/reports)
系统设置 (/settings)
```

### 13.3 菜单选中逻辑

```tsx
const selectedKey = '/' + location.pathname.split('/').slice(1, 3).join('/');
const openKeys = [location.pathname.split('/')[1]];

<Menu
  theme="dark" mode="inline"
  selectedKeys={[selectedKey]}
  defaultOpenKeys={openKeys}
  items={menuItems}
  onClick={({ key }) => navigate(key)}
/>
```

---

## 14. 类型定义规范

### 14.1 文件组织

所有业务类型定义集中在 `src/types/index.ts`，包括：
- 数据实体类型（DTO）
- 枚举/联合类型
- 状态映射常量（`*_MAP`）
- 颜色映射常量

### 14.2 命名规范

| 类别 | 格式 | 示例 |
|------|------|------|
| 数据实体 | `XxxDTO` | `OrderDTO`, `ProductDTO` |
| 枚举/联合 | PascalCase 字符串 | `OrderStatus`, `BizType` |
| 映射常量 | `*_MAP` | `ORDER_STATUS_MAP`, `BIZ_TYPE_MAP` |
| 颜色映射 | `*_COLOR_MAP` | `ORDER_STATUS_COLOR_MAP` |

### 14.3 类型定义模式

```typescript
// 状态枚举（字符串联合类型）
export type OrderStatus = 'PENDING_REVIEW' | 'SCHEDULING' | 'PICKING' | ...;

// 数据实体
export interface OrderDTO {
  orderNo: string;
  dealerName: string;
  status: OrderStatus;
  items: OrderItem[];
  // ...
}

// 状态 → 中文映射
export const ORDER_STATUS_MAP: Record<OrderStatus, string> = {
  PENDING_REVIEW: '待审核',
  SCHEDULING: '排单中',
  // ...
};

// 状态 → 颜色映射
export const ORDER_STATUS_COLOR_MAP: Record<OrderStatus, string> = {
  PENDING_REVIEW: STATUS_COLORS.neutral,    // #6B7280
  SCHEDULING: STATUS_COLORS.normal,         // #4F46E5
  EXCEPTION_HOLD: STATUS_COLORS.error,      // #DC2626
  DELIVERED: STATUS_COLORS.success,         // #059669
  // ...
};
```

### 14.4 状态映射常量速查

| 业务域 | 映射常量 | 色值来源 |
|--------|----------|----------|
| 订单状态 | `ORDER_STATUS_MAP` / `ORDER_STATUS_COLOR_MAP` | `STATUS_COLORS` |
| 包裹状态 | `PACKAGE_STATUS_MAP` | Ant Design Tag color |
| 库存状态 | `STOCK_STATUS_MAP` | `STATUS_COLORS` |
| 业务类型 | `BIZ_TYPE_MAP` | 各类型独立色值 |
| 订单来源 | `ORDER_SOURCE_MAP` | 各来源独立色值 |
| 时效等级 | `URGENCY_MAP` | `#FF6B00` / `#8C8C8C` |
| 异常类型 | `EXCEPTION_TYPE_MAP` | 各类型独立色值 |
| 优先级 | `PRIORITY_MAP` | P0: `#E11D48`, P1: `#FF6B00`, P2: `#0284C7`, P3: `#8C8C8C` |
| 商品状态 | `PRODUCT_STATUS_MAP` | 上架: `#16A34A`, 下架: `#8C8C8C`, 淘汰: `#E11D48` |
| 商品标签 | `PRODUCT_TAG_MAP` | 新品: `#16A34A`, 热销: `#E11D48`, 促销: `#FF6B00` |
| 定制类型 | `CUSTOM_TYPE_MAP` | 改型: `#7C3AED`, 特殊: `#0284C7`, 定制: `#D97706`, 套件: `#16A34A` |
| 定制审批 | `CUSTOM_APPROVAL_MAP` | 进度色系 |
| 400 相关 | `FREE_TYPE_MAP`, `CALL400_APPROVAL_MAP` | 独立色值 |
| 物流状态 | `TRACK_STATUS_MAP`, `SUPPLIER_STATUS_MAP` | 独立色值 |
| 对账状态 | `RECON_STATUS_MAP` | `STATUS_COLORS` 色系 |
| 库存共享 | `SHARE_STATUS_MAP` | 独立色值 |

---

## 15. 代码组织规范

### 15.1 目录结构

```
src/
├── main.tsx                 # 入口：挂载 App + 全局 CSS
├── App.tsx                  # 路由配置 + ConfigProvider + 国际化
├── theme.ts                 # Ant Design 主题 Token 配置
├── index.css                # 全局样式 + CSS 变量 + 工具类
├── vite-env.d.ts            # Vite 类型声明
├── assets/                  # 静态资源
├── components/              # 共享组件
├── data/
│   └── mockData.ts          # Mock 数据 + 数据生成逻辑
├── layouts/
│   └── MainLayout.tsx       # 主布局（侧边栏 + 顶栏 + 内容区）
├── pages/
│   ├── Dashboard.tsx        # 工作台/仪表盘
│   ├── analytics/           # 数据分析
│   ├── exceptions/          # 异常中心
│   ├── orders/              # 订单管理
│   ├── products/            # 商品管理
│   ├── reconciliation/      # 对账中心
│   └── settings/            # 系统设置
└── types/
    └── index.ts             # 全局类型定义 + 状态映射常量
```

### 15.2 文件命名

| 类型 | 格式 | 示例 |
|------|------|------|
| 页面组件 | PascalCase | `OrderList.tsx`, `ProductDetail.tsx` |
| 布局组件 | PascalCase | `MainLayout.tsx` |
| 类型文件 | camelCase (index) | `types/index.ts` |
| 数据文件 | camelCase | `data/mockData.ts` |
| 样式文件 | 与组件同名 | `index.css` |

### 15.3 导入顺序

```tsx
// 1. React 核心
import { useState, useMemo } from 'react';

// 2. 路由
import { useNavigate, useParams } from 'react-router-dom';

// 3. Ant Design 组件
import { Card, Table, Tag, Space, Button, Typography } from 'antd';

// 4. Ant Design 图标
import { SearchOutlined, PlusOutlined } from '@ant-design/icons';

// 5. Ant Design 类型
import type { ColumnsType } from 'antd/es/table';

// 6. 第三方工具
import dayjs from 'dayjs';

// 7. 本地数据
import { mockOrders } from '../../data/mockData';

// 8. 本地类型
import { ORDER_STATUS_MAP, ORDER_STATUS_COLOR_MAP } from '../../types';
import type { OrderDTO } from '../../types';

// 9. 本地组件/工具
```

### 15.4 组件编写模式

```tsx
export default function PageName() {
  // 1. Hooks（路由、状态）
  const navigate = useNavigate();
  const [state, setState] = useState(...);

  // 2. 派生状态（useMemo）
  const filtered = useMemo(() => { ... }, [deps]);

  // 3. 列定义（useMemo 包裹）
  const columns = useMemo(() => { ... }, [deps]);

  // 4. 事件处理
  const handleAction = () => { ... };

  // 5. 渲染
  return (
    <div>
      {/* 页面内容 */}
    </div>
  );
}
```

### 15.5 内联样式规范

项目统一使用**内联 `style` 属性**（非 CSS Modules 或 styled-components），遵循以下规则：

- 样式对象直接写在 JSX 中
- 复杂组件抽离为独立子组件（如 `PkgCard`, `CollapsibleSection`）
- 工具类样式（`.stat-card`, `.status-badge`, `.exception-row`）通过 `index.css` 全局注入
- 颜色值使用常量或 token 引用，避免硬编码

---

## 附录：常用色值速查卡

| 名称 | 色值 | 预览 |
|------|------|------|
| 品牌橙 (Primary) | `#FF6B00` | 🟠 |
| 浅橙 (Hover/Pale) | `#FF8533` | |
| 浅橙背景 | `#FFF3E8` | |
| 浅橙边框 | `#FFD6A5` | |
| 成功绿 | `#16A34A` | 🟢 |
| 警告琥珀 | `#F59E0B` | 🟡 |
| 错误红 | `#E11D48` | 🔴 |
| 状态中性灰 | `#6B7280` | ⚪ |
| 状态正常靛蓝 | `#4F46E5` | 🔵 |
| 状态警告 | `#D97706` | |
| 状态错误 | `#DC2626` | |
| 状态成功 | `#059669` | |
| 信息蓝 | `#0284C7` | |
| 紫色 | `#7C3AED` | 🟣 |
| 深色侧边栏 | `#1A1A1A` | |
| 布局背景 | `#F5F5F5` | |
| 边框色 | `#F0F0F0` | |

---

> **文档维护说明：**  
> 本规范基于 `/src/theme.ts`（Ant Design Token）、`/src/index.css`（全局样式）、`/src/types/index.ts`（状态映射）以及各页面组件实际代码整理而成。  
> 如需新增状态类型或调整配色，请同步更新本文档及对应的 Token / CSS 变量文件。
