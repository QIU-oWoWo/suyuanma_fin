import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Button, Input, Typography, Tag, Space, Descriptions, Select } from 'antd';
import { ScanOutlined, SafetyCertificateOutlined, CheckCircleFilled, CloseCircleFilled, WarningFilled } from '@ant-design/icons';
import { useTraceStore } from '../../store/traceStore';
import { ScanRole } from '../../types';

const { Title, Text } = Typography;

export default function VerifyPage() {
  const { code: urlCode } = useParams<{ code: string }>();
  const { queryCode } = useTraceStore();
  const [inputCode, setInputCode] = useState(urlCode || '');
  const [role, setRole] = useState<ScanRole>(ScanRole.CONSUMER);
  const [result, setResult] = useState<any>(null);

  useEffect(() => { if (urlCode) handleVerify(urlCode); }, [urlCode]);

  const handleVerify = (code: string) => {
    const data = queryCode(code);
    if (!data.traceCode) {
      setResult({ status: 'fake', title: '非正品', color: '#E11D48', icon: <CloseCircleFilled style={{ fontSize: 64, color: '#E11D48' }} />, detail: {} });
      return;
    }
    const tc = data.traceCode;
    if (tc.status === 'GENERATED' || tc.status === 'PRINTED') {
      const isMgr = role === ScanRole.SERVICE_MANAGER;
      setResult({ status: 'suspicious', title: isMgr ? '疑似供应商私售' : '来源存疑', color: '#D97706', icon: <WarningFilled style={{ fontSize: 64, color: '#D97706' }} />, detail: { materialName: data.materialName, category: data.category, status: '未激活', supplierName: isMgr ? tc.supplierCode : undefined } });
    } else if (tc.status === 'ACTIVATED') {
      const isDiversion = tc.currentCity && tc.currentCity !== '杭州市';
      if (isDiversion && role === ScanRole.SERVICE_MANAGER) {
        setResult({ status: 'diversion', title: '疑似窜货', color: '#E11D48', icon: <WarningFilled style={{ fontSize: 64, color: '#E11D48' }} />, detail: { materialName: data.materialName, category: data.category, status: '已激活', city: tc.currentCity, dealer: tc.currentDealerCode, deliveryNote: tc.currentDeliveryNote } });
      } else if (isDiversion) {
        setResult({ status: 'suspicious', title: '异常', color: '#D97706', icon: <WarningFilled style={{ fontSize: 64, color: '#D97706' }} />, detail: { materialName: data.materialName, category: data.category, status: '已激活' } });
      } else {
        setResult({ status: 'normal', title: '正品', color: '#16A34A', icon: <CheckCircleFilled style={{ fontSize: 64, color: '#16A34A' }} />, detail: { materialName: data.materialName, category: data.category, status: '已激活', city: tc.currentCity } });
      }
    } else {
      setResult({ status: 'normal', title: '正品', color: '#16A34A', icon: <CheckCircleFilled style={{ fontSize: 64, color: '#16A34A' }} />, detail: { materialName: data.materialName, category: data.category, status: '已查验' } });
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #F5F5F5 0%, #FFF 100%)', padding: 16 }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', padding: '32px 0 24px' }}>
          <Title level={3} style={{ margin: 0, color: '#ED6A0C' }}><SafetyCertificateOutlined /> 雅迪正品验证</Title>
        </div>

        <Card size="small" style={{ marginBottom: 16, textAlign: 'center' }}>
          <Space><Text type="secondary">模拟角色：</Text><Select size="small" value={role} onChange={(v) => setRole(v)} style={{ width: 120 }} options={[{ value: ScanRole.CONSUMER, label: '消费者' }, { value: ScanRole.DEALER, label: '经销商' }, { value: ScanRole.SERVICE_MANAGER, label: '服务经理' }]} /></Space>
        </Card>

        <Card style={{ marginBottom: 16 }}>
          <Input.Search size="large" placeholder="输入溯源码或点击扫描" value={inputCode} onChange={(e) => setInputCode(e.target.value)} onSearch={handleVerify} enterButton={<><ScanOutlined /> 查验</>} />
        </Card>

        {result && (
          <Card style={{ textAlign: 'center', borderTop: `4px solid ${result.color}`, borderRadius: 12 }}>
            <div style={{ marginBottom: 16 }}>{result.icon}</div>
            <Title level={2} style={{ color: result.color, marginBottom: 8 }}>{result.title}</Title>
            <Tag color={result.status === 'normal' ? 'success' : result.status === 'suspicious' ? 'warning' : 'error'} style={{ fontSize: 16, padding: '4px 16px', marginBottom: 16 }}>
              {result.status === 'normal' ? '✅ 正常' : result.status === 'suspicious' ? '⚠️ 异常' : result.status === 'diversion' ? '🔴 疑似窜货' : '❌ 非正品'}
            </Tag>
            {Object.keys(result.detail).length > 0 && (
              <Descriptions column={1} size="small" style={{ textAlign: 'left', marginTop: 16 }}>
                {result.detail.materialName && <Descriptions.Item label="配件">{result.detail.materialName}</Descriptions.Item>}
                {result.detail.category && <Descriptions.Item label="品类">{result.detail.category}</Descriptions.Item>}
                {result.detail.status && <Descriptions.Item label="码状态">{result.detail.status}</Descriptions.Item>}
                {result.detail.city && <Descriptions.Item label="发货城市">{result.detail.city}</Descriptions.Item>}
                {result.detail.dealer && <Descriptions.Item label="经销商">{result.detail.dealer}</Descriptions.Item>}
                {result.detail.deliveryNote && <Descriptions.Item label="交货单">{result.detail.deliveryNote}</Descriptions.Item>}
              </Descriptions>
            )}
            {role === ScanRole.SERVICE_MANAGER && result.status !== 'normal' && <Space style={{ marginTop: 16 }}><Button danger>上报异常</Button><Button>特殊情况修正</Button></Space>}
          </Card>
        )}

        {!result && (
          <Card title="快速测试码" size="small" style={{ marginTop: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {[
                { code: '32110-G005-0100.000001.000000001', label: '已生成(未激活)', status: 'warning' },
                { code: '32110-G006-0101.000002.000000001', label: '已打印(未激活)', status: 'warning' },
                { code: '32110-G005-0102.000002.000000001', label: '已激活(上海)', status: 'success' },
                { code: '32110-G009-0100.000004.000000131', label: '已激活(北京→窜货)', status: 'error' },
                { code: 'INVALID-CODE-12345', label: '不存在', status: 'error' },
              ].map((item) => (
                <Button key={item.code} type="text" size="small" block onClick={() => { setInputCode(item.code); handleVerify(item.code); }} style={{ textAlign: 'left' }}>
                  <Tag color={item.status}>{item.status === 'success' ? '正常' : item.status === 'warning' ? '存疑' : '异常'}</Tag>
                  <Text code style={{ fontSize: 10, marginLeft: 8 }}>{item.code}</Text>
                  <Text type="secondary" style={{ marginLeft: 8, fontSize: 11 }}>{item.label}</Text>
                </Button>
              ))}
            </Space>
          </Card>
        )}

        <div style={{ textAlign: 'center', marginTop: 32, paddingBottom: 32 }}>
          <Text type="secondary" style={{ fontSize: 11 }}>雅迪溯源码平台 · 正品验证<br />本页面仅供演示，查验结果以官方渠道为准</Text>
        </div>
      </div>
    </div>
  );
}
