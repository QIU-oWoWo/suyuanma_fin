import React, { useMemo } from 'react';
import {
  Descriptions, Tag, Typography, Breadcrumb, Timeline,
  Empty, Button, Space,
} from 'antd';
import {
  SafetyCertificateOutlined, WarningOutlined, CheckCircleOutlined,
  EnvironmentOutlined, TruckOutlined,
  AuditOutlined, PrinterOutlined, ArrowLeftOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useTraceStore } from '../../store/traceStore';
import { usePrintStore } from '../../store/printStore';
import { mockSuppliers } from '../../mock/data';
import { TraceCodeStatus, TRACE_CODE_STATUS_LABELS, VerifyResult } from '../../types';

const { Title, Text } = Typography;

const STATUS_COLORS: Record<string, string> = {
  GENERATED: '#4F46E5', PRINTED: '#D97706', ACTIVATED: '#16A34A', VERIFIED: '#6B7280',
};
const DOT_SIZE = { width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center' as const, justifyContent: 'center' as const, color: '#fff', fontSize: 14, flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.12)' };

export default function TraceDetail() {
  const navigate = useNavigate();
  const { code } = useParams<{ code: string }>();
  const decoded = decodeURIComponent(code || '');
  const { queryCode } = useTraceStore();
  const printTasks = usePrintStore((s) => s.printTasks);

  const result = decoded ? queryCode(decoded) : null;
  const tc = result?.traceCode;

  // 从 printStore 实时查找打印任务（不在 traceStore 内查，避免循环依赖）
  const printTask = useMemo(() => {
    if (!tc) return null;
    const code = tc.traceCode;
    return printTasks.find((t) => code >= t.startCode && code <= t.endCode) || null;
  }, [tc, printTasks]);

  const timeFmt = (t: string) => t.replace('T', ' ').slice(0, 16);
  const dot = (color: string, icon: React.ReactNode) => (
    <div style={{ ...DOT_SIZE, background: color }}>{icon}</div>
  );

  /* ===== 排版辅助 ===== */
  const sep = <Text type="secondary" style={{ margin: '0 8px', fontSize: 12 }}>·</Text>;
  const kv = (label: string, value: string) => (
    <span style={{ fontSize: 12, color: '#595959', whiteSpace: 'nowrap' }}>
      <Text type="secondary" style={{ fontSize: 12 }}>{label}：</Text>{value}
    </span>
  );

  /* ===== 时间轴 ===== */
  const timelineItems = useMemo(() => {
    if (!tc || !result) return [];
    const items: Array<{ dot: React.ReactNode; color: string; children: React.ReactNode }> = [];

    const NodeWrap = ({ title, time, children }: { title: string; time: string; children: React.ReactNode }) => (
      <div>
        <div style={{ marginBottom: 4 }}>
          <Text strong style={{ fontSize: 14 }}>{title}</Text>
          <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>{time}</Text>
        </div>
        <div style={{ lineHeight: '22px' }}>{children}</div>
      </div>
    );

    const genRoles = ['标签管理员', '仓库管理员', '发货员'];
    const genRole = genRoles[parseInt(tc.traceCode.replace(/\D/g, '').slice(-1)) % genRoles.length];
    const actEvt = result.activationEvents?.[0];
    const supplierName = mockSuppliers.find(s => s.supplierCode === tc.supplierCode)?.supplierName || tc.supplierCode;

    // 1. 码生成
    items.push({
      color: '#4F46E5', dot: dot('#4F46E5', <SafetyCertificateOutlined />),
      children: <NodeWrap title="码生成" time={timeFmt(tc.generatedAt)}>{kv('生成方', genRole)}</NodeWrap>,
    });

    // 2. 标签打印 — 打印方使用供应商/基地/仓库名称
    if (tc.printedAt) {
      const printParty = ['标签管理员', '仓库管理员', '发货员'];
      const party = printTask?.operator || printParty[parseInt(tc.traceCode.replace(/\D/g, '').slice(-2)) % printParty.length];
      const printSource = party === '标签管理员' ? supplierName : party === '仓库管理员' ? '杭州物流仓库' : '杭州基地';
      items.push({
        color: '#3B82F6', dot: dot('#3B82F6', <PrinterOutlined />),
        children: <NodeWrap title="标签打印" time={timeFmt(tc.printedAt)}>{kv('打印方', printSource)}</NodeWrap>,
      });
    }

    // 3. 出库激活
    if (actEvt) {
      items.push({
        color: '#16A34A', dot: dot('#16A34A', <TruckOutlined />),
        children: (
          <NodeWrap title="出库激活" time={timeFmt(actEvt.activatedAt)}>
            {kv('出库基地', actEvt.baseName || '杭州基地')}{sep}
            {kv('经销商编码', actEvt.dealerCode || '—')}{sep}
            {kv('经销商名称', actEvt.dealerName || '—')}{sep}
            {kv('经销商区域', actEvt.city || '—')}
          </NodeWrap>
        ),
      });
    }

    // 4. 物流中转
    if ([TraceCodeStatus.ACTIVATED, TraceCodeStatus.VERIFIED].includes(tc.status as TraceCodeStatus)) {
      items.push({
        color: '#06B6D4', dot: dot('#06B6D4', <EnvironmentOutlined />),
        children: (
          <NodeWrap title="物流中转" time={timeFmt(tc.activatedAt || tc.printedAt || tc.generatedAt)}>
            {kv('中转站点', '杭州中转站')}{sep}{kv('物流单号', 'SF1234567890')}{sep}{kv('承运方', '顺丰速运')}
          </NodeWrap>
        ),
      });
    }

    // 5. 经销商签收
    if (actEvt) {
      items.push({
        color: '#0891B2', dot: dot('#0891B2', <CheckCircleOutlined />),
        children: (
          <NodeWrap title="经销商签收" time={timeFmt(actEvt.activatedAt)}>
            {kv('经销商编码', actEvt.dealerCode || '—')}{sep}
            {kv('经销商名称', actEvt.dealerName || '—')}{sep}
            {kv('签收区域', actEvt.city || '—')}
          </NodeWrap>
        ),
      });
    }

    // 跳步检测：已打印→直接查验，缺少激活环节才报异常
    const hasVerification = (result.verificationEvents || []).length > 0;
    if (hasVerification && !actEvt && tc.printedAt) {
      items.push({
        color: '#E11D48', dot: dot('#E11D48', <WarningOutlined />),
        children: (
          <div style={{ border: '1px solid #FECACA', borderRadius: 6, padding: '12px 16px', background: '#FFF5F5' }}>
            <NodeWrap title="出库激活 — 缺失" time="—">
              <Text style={{ fontSize: 12, color: '#E11D48' }}>标签已打印但无出库记录，却存在查验事件（疑似供应商私售）</Text>
            </NodeWrap>
          </div>
        ),
      });
    }

    // 6. 溯源码查验
    (result.verificationEvents || []).forEach((evt, idx) => {
      const isAnomaly = evt.result !== VerifyResult.NORMAL;
      const color = isAnomaly ? '#E11D48' : '#D97706';
      const icon = isAnomaly ? <WarningOutlined /> : <AuditOutlined />;
      const roleMap: Record<string, string> = { CONSUMER: '消费者', DEALER: '经销商', SERVICE_MANAGER: '服务经理' };
      const roleLabel = roleMap[evt.roleType] || evt.roleType;
      const total = result.verificationEvents?.length ?? 1;
      const title = total > 1 ? `${roleLabel}查验 #${idx + 1}` : `${roleLabel}查验`;

      items.push({
        color, dot: dot(color, icon),
        children: (
          <NodeWrap title={title} time={timeFmt(evt.scannedAt)}>
            {kv('账号', evt.scanAccount)}{sep}
            {kv('省份', evt.scanProvince)}{sep}
            {kv('城市', evt.scanCity)}
          </NodeWrap>
        ),
      });
    });

    return items;
  }, [tc, result, printTask]);

  /* ===== 页面渲染 ===== */

  if (decoded && !tc) {
    return (
      <div>
        <Breadcrumb style={{ marginBottom: 12 }} items={[{ title: <a onClick={() => navigate('/trace-query')}>溯源码查询</a> }, { title: '详情' }]} />
        <div style={{ textAlign: 'center', padding: 80, background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0' }}>
          <Empty description={<div><Title level={5} style={{ color: '#E11D48' }}>未找到该溯源码</Title><Text type="secondary">{decoded}</Text></div>} />
          <Button style={{ marginTop: 12 }} onClick={() => navigate('/trace-query')}>返回列表</Button>
        </div>
      </div>
    );
  }

  if (!decoded) {
    return (
      <div>
        <Breadcrumb style={{ marginBottom: 12 }} items={[{ title: '溯源码查询' }]} />
        <div style={{ textAlign: 'center', padding: 80, background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0' }}>
          <Empty description={<Text type="secondary">未指定溯源码</Text>} />
          <Button type="primary" style={{ marginTop: 12 }} onClick={() => navigate('/trace-query')}>前往查询列表</Button>
        </div>
      </div>
    );
  }

  if (!tc || !result) return null;

  const supplierName = mockSuppliers.find(s => s.supplierCode === tc.supplierCode)?.supplierName || tc.supplierCode;

  return (
    <div>
      <Breadcrumb style={{ marginBottom: 16 }} items={[
        { title: <a onClick={() => navigate('/trace-query')}>溯源码查询</a> },
        { title: '详情' },
      ]} />

      {/* ===== 板块一：溯源码编码（橙色顶部强调条） ===== */}
      <div style={{ background: '#FFFFFF', borderTop: '3px solid #ED6A0C', borderBottom: '1px solid #F0F0F0', borderLeft: '1px solid #F0F0F0', borderRight: '1px solid #F0F0F0', borderRadius: '0 0 10px 10px', padding: '20px 28px', marginBottom: 16 }}>
        {/* Row 1: 返回按钮 + 标签 + 状态Tag */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 10 }}>
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/trace-query')}
              style={{ color: '#ED6A0C', borderColor: '#ED6A0C', fontWeight: 500 }}>
              返回
            </Button>
            <Text type="secondary" style={{ fontSize: 12 }}>溯源码编码</Text>
          </Space>
          <Tag color={STATUS_COLORS[tc.status]} style={{ fontSize: 14, padding: '3px 16px', borderRadius: 4, margin: 0, fontWeight: 600 }}>
            {TRACE_CODE_STATUS_LABELS[tc.status as TraceCodeStatus]}
          </Tag>
        </div>
        {/* Row 2: 编码字符串 */}
        <span className="mono" style={{ fontSize: 22, fontWeight: 700, color: '#1A1A1A', letterSpacing: '0.3px', wordBreak: 'break-all', lineHeight: 1.3 }}>
          {tc.traceCode}
        </span>
      </div>

      {/* ===== 板块二：关联物料信息 ===== */}
      <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', padding: '20px 24px', marginBottom: 16 }}>
        <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 12 }}>关联物料信息</Text>
        <Descriptions column={{ xs: 1, sm: 3 }} size="small" colon={false}>
          <Descriptions.Item label={<Text type="secondary" style={{ fontSize: 12 }}>物料编码</Text>}>
            <span className="mono" style={{ fontSize: 13 }}>{tc.materialCode}</span>
          </Descriptions.Item>
          <Descriptions.Item label={<Text type="secondary" style={{ fontSize: 12 }}>物料名称</Text>}>
            <Text strong>{result.materialName}</Text>
          </Descriptions.Item>
          <Descriptions.Item label={<Text type="secondary" style={{ fontSize: 12 }}>供应商名称</Text>}>
            <Text strong>{supplierName}</Text>
          </Descriptions.Item>
        </Descriptions>
      </div>

      {/* ===== 板块三：关键节点 ===== */}
      <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #F0F0F0', padding: '20px 24px', marginBottom: 16 }}>
        <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 16 }}>关键节点</Text>
        <Timeline items={timelineItems} />
      </div>
    </div>
  );
}
