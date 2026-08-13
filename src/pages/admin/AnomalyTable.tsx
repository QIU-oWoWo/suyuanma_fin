import React, { useState, useMemo, useCallback } from 'react';
import { Card, Table, Tag, Space, Button, Typography, message, DatePicker, Select, Row, Col } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ExportOutlined, EyeOutlined } from '@ant-design/icons';
import { useAdminStore, FilterOptions } from '../../store/adminStore';
import { InspectionType, INSPECTION_TYPE_LABELS, AnomalyRecord } from '../../types';
import type { ColumnsType } from 'antd/es/table';

const { Text } = Typography;
const { RangePicker } = DatePicker;

interface Props {
  anomalyType: InspectionType;
}

export default function AnomalyTable({ anomalyType }: Props) {
  const navigate = useNavigate();
  const { anomalyRecords, getFilterOptions } = useAdminStore();

  const [dateRange, setDateRange] = useState<[string, string] | null>(null);
  const [supplierFilter, setSupplierFilter] = useState<string | undefined>(undefined);
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>(undefined);
  const [scanProvinceFilter, setScanProvinceFilter] = useState<string | undefined>(undefined);
  const [scanCityFilter, setScanCityFilter] = useState<string | undefined>(undefined);
  const [receiveProvinceFilter, setReceiveProvinceFilter] = useState<string | undefined>(undefined);
  const [receiveCityFilter, setReceiveCityFilter] = useState<string | undefined>(undefined);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const count = useMemo(() =>
    anomalyRecords.filter(r => r.anomalyType === anomalyType).length,
  [anomalyRecords, anomalyType]);

  const filterOptions = useMemo(() => getFilterOptions(anomalyType), [anomalyType, anomalyRecords, getFilterOptions]);

  const filteredRecords = useMemo(() => {
    let result = anomalyRecords.filter(r => r.anomalyType === anomalyType);
    if (dateRange?.[0] && dateRange?.[1]) {
      const [start, end] = dateRange;
      result = result.filter(r => r.checkTime.slice(0, 10) >= start && r.checkTime.slice(0, 10) <= end);
    }
    if (supplierFilter) result = result.filter(r => r.supplierName === supplierFilter);
    if (categoryFilter) result = result.filter(r => r.category === categoryFilter);
    if (scanProvinceFilter) result = result.filter(r => r.scanProvince === scanProvinceFilter);
    if (scanCityFilter) result = result.filter(r => r.scanCity === scanCityFilter);
    if (receiveProvinceFilter) result = result.filter(r => r.receiveProvince === receiveProvinceFilter);
    if (receiveCityFilter) result = result.filter(r => r.receiveCity === receiveCityFilter);
    return [...result].sort((a, b) => b.checkTime.localeCompare(a.checkTime));
  }, [anomalyRecords, anomalyType, dateRange, supplierFilter, categoryFilter, scanProvinceFilter, scanCityFilter, receiveProvinceFilter, receiveCityFilter]);

  const handleReset = () => {
    setDateRange(null);
    setSupplierFilter(undefined);
    setCategoryFilter(undefined);
    setScanProvinceFilter(undefined);
    setScanCityFilter(undefined);
    setReceiveProvinceFilter(undefined);
    setReceiveCityFilter(undefined);
    setSelectedRowKeys([]);
  };

  const handleExportSelected = () => {
    const data = filteredRecords.filter(r => selectedRowKeys.includes(r.recordId));
    if (data.length === 0) { message.warning('请先选择要导出的记录'); return; }
    if (data.length > 10000) { message.warning('导出数据超过 10,000 条上限，请缩小选择范围'); return; }
    exportCSV(data, anomalyType);
    message.success(`已导出 ${data.length} 条记录`);
    setSelectedRowKeys([]);
  };

  const handleExportAll = () => {
    if (filteredRecords.length === 0) { message.warning('没有可导出的数据'); return; }
    if (filteredRecords.length > 10000) { message.warning('导出数据超过 10,000 条上限，请缩小筛选范围后重试'); return; }
    exportCSV(filteredRecords, anomalyType);
    message.success(`已导出 ${filteredRecords.length} 条记录`);
  };

  const columns: ColumnsType<AnomalyRecord> = useMemo(() => {
    const cols: ColumnsType<AnomalyRecord> = [
      {
        title: '溯源码编码', dataIndex: 'traceCode', width: 260,
        render: (v: string) => <span className="mono" style={{ fontSize: 11 }}>{v}</span>,
      },
      {
        title: '物料编码', dataIndex: 'materialCode', width: 140,
        render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span>,
      },
      {
        title: '物料名称', dataIndex: 'partName', width: 180, ellipsis: true,
        render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text>,
      },
      {
        title: '产品品类', dataIndex: 'category', width: 80,
        render: (v: string) => <Tag style={{ fontSize: 12 }}>{v}</Tag>,
      },
      {
        title: '扫码账号', dataIndex: 'scanAccount', width: 120,
        render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span>,
      },
    ];

    if (anomalyType === InspectionType.CHANNEL_DIVERSION) {
      cols.push({
        title: '发货流向省份/城市', width: 150,
        render: (_: any, r: AnomalyRecord) => (
          <Text style={{ fontSize: 12 }}>{r.receiveProvince || '—'} / {r.receiveCity || '—'}</Text>
        ),
      });
    }

    cols.push({
      title: anomalyType === InspectionType.CHANNEL_DIVERSION ? '实际扫码省份/城市' : '扫码省份/城市',
      width: 140,
      render: (_: any, r: AnomalyRecord) => (
        <Text style={{ fontSize: 12 }}>{r.scanProvince} / {r.scanCity}</Text>
      ),
    });

    cols.push({
      title: '查验时间', dataIndex: 'checkTime', width: 130,
      sorter: (a, b) => a.checkTime.localeCompare(b.checkTime),
      render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 16).replace('T', ' ')}</Text>,
    });

    cols.push({
      title: '操作', key: 'actions', width: 80, fixed: 'right' as const,
      render: (_: any, r: AnomalyRecord) => (
        <Button type="link" size="small" icon={<EyeOutlined />}
          onClick={() => navigate(`/admin/trace/${encodeURIComponent(r.traceCode)}`)}>
          详情
        </Button>
      ),
    });

    return cols;
  }, [anomalyType, navigate]);

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => setSelectedRowKeys(keys),
  };

  const title = INSPECTION_TYPE_LABELS[anomalyType];
  const isDiversion = anomalyType === InspectionType.CHANNEL_DIVERSION;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>📊 {title}</h2>
        <Text type="secondary" style={{ fontSize: 13 }}>
          共 {count} 条异常记录
          {isDiversion
            ? ' — 当标签实际查验地与发货流向地不符（跨省份/城市）时，自动判定为经销商窜货'
            : ' — 标签已打印但无出库记录，且已被消费者查验时，自动判定为供应商私售'}
        </Text>
      </div>

      <Card bodyStyle={{ paddingTop: 8 }} title={<Text strong style={{ fontSize: 16 }}>{title}台账明细</Text>} style={{ borderRadius: 10 }}>

        {/* Filter bar */}
        <div style={{ padding: '12px 0', borderBottom: '1px solid #F0F0F0', marginBottom: 8 }}>
          <Row gutter={[12, 8]} align="middle">
            <Col>
              <Space align="center" size={4}>
                <Text style={{ fontSize: 12, color: '#8C8C8C' }}>查验时间</Text>
                <RangePicker size="small" style={{ width: 220 }}
                  value={dateRange ? dateRange as any : null}
                  onChange={(dates) => setDateRange(dates?.[0] && dates[1] ? [dates[0].format('YYYY-MM-DD'), dates[1].format('YYYY-MM-DD')] : null)} />
              </Space>
            </Col>
            <Col>
              <Space align="center" size={4}>
                <Text style={{ fontSize: 12, color: '#8C8C8C' }}>供应商</Text>
                <Select size="small" style={{ width: 150 }} placeholder="全部" allowClear
                  value={supplierFilter} onChange={setSupplierFilter}
                  options={filterOptions.suppliers.map(s => ({ value: s, label: s }))} />
              </Space>
            </Col>
            <Col>
              <Space align="center" size={4}>
                <Text style={{ fontSize: 12, color: '#8C8C8C' }}>产品品类</Text>
                <Select size="small" style={{ width: 110 }} placeholder="全部" allowClear
                  value={categoryFilter} onChange={setCategoryFilter}
                  options={filterOptions.categories.map(c => ({ value: c, label: c }))} />
              </Space>
            </Col>
            <Col>
              <Space align="center" size={4}>
                <Text style={{ fontSize: 12, color: '#8C8C8C' }}>扫码省份</Text>
                <Select size="small" style={{ width: 100 }} placeholder="全部" allowClear
                  value={scanProvinceFilter} onChange={(v) => { setScanProvinceFilter(v); setScanCityFilter(undefined); }}
                  options={filterOptions.scanProvinces.map(p => ({ value: p, label: p }))} />
              </Space>
            </Col>
            <Col>
              <Space align="center" size={4}>
                <Text style={{ fontSize: 12, color: '#8C8C8C' }}>扫码城市</Text>
                <Select size="small" style={{ width: 100 }} placeholder="全部" allowClear
                  value={scanCityFilter} onChange={setScanCityFilter}
                  options={filterOptions.scanCities.map(c => ({ value: c, label: c }))} />
              </Space>
            </Col>
            {isDiversion && (
              <>
                <Col>
                  <Space align="center" size={4}>
                    <Text style={{ fontSize: 12, color: '#8C8C8C' }}>发货省份</Text>
                    <Select size="small" style={{ width: 100 }} placeholder="全部" allowClear
                      value={receiveProvinceFilter} onChange={(v) => { setReceiveProvinceFilter(v); setReceiveCityFilter(undefined); }}
                      options={filterOptions.shipmentProvinces.map(p => ({ value: p, label: p }))} />
                  </Space>
                </Col>
                <Col>
                  <Space align="center" size={4}>
                    <Text style={{ fontSize: 12, color: '#8C8C8C' }}>发货城市</Text>
                    <Select size="small" style={{ width: 100 }} placeholder="全部" allowClear
                      value={receiveCityFilter} onChange={setReceiveCityFilter}
                      options={filterOptions.shipmentCities.map(c => ({ value: c, label: c }))} />
                  </Space>
                </Col>
              </>
            )}
            <Col>
              <Button size="small" onClick={handleReset}>重置</Button>
            </Col>
          </Row>
        </div>

        {/* Export toolbar */}
        <div style={{ padding: '8px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Space>
            <Button size="small" icon={<ExportOutlined />} disabled={selectedRowKeys.length === 0} onClick={handleExportSelected}>
              导出选中 {selectedRowKeys.length > 0 && `(${selectedRowKeys.length})`}
            </Button>
            <Button size="small" icon={<ExportOutlined />} onClick={handleExportAll}>导出全部</Button>
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {selectedRowKeys.length > 0 ? `已选 ${selectedRowKeys.length} 条，` : ''}共 {filteredRecords.length} 条
          </Text>
        </div>

        <Table
          rowSelection={rowSelection}
          columns={columns}
          dataSource={filteredRecords}
          rowKey="recordId"
          size="small"
          scroll={{ x: isDiversion ? 1300 : 1150 }}
          pagination={{
            defaultPageSize: 10,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total, range) => `${range[0]}-${range[1]} / 共 ${total} 条`,
          }}
          locale={{ emptyText: '暂无异常记录' }}
        />
      </Card>
    </div>
  );
}

function exportCSV(data: AnomalyRecord[], type: InspectionType) {
  const headers = type === InspectionType.CHANNEL_DIVERSION
    ? ['溯源码编码', '物料编码', '物料名称', '产品品类', '扫码账号', '发货流向省份', '发货流向城市', '实际扫码省份', '实际扫码城市', '查验时间']
    : ['溯源码编码', '物料编码', '物料名称', '产品品类', '扫码账号', '扫码省份', '扫码城市', '查验时间'];

  const rows = data.map(r => {
    const time = r.checkTime.slice(0, 16).replace('T', ' ');
    if (type === InspectionType.CHANNEL_DIVERSION) {
      return [r.traceCode, r.materialCode, r.partName, r.category, r.scanAccount, r.receiveProvince || '', r.receiveCity || '', r.scanProvince, r.scanCity, time];
    }
    return [r.traceCode, r.materialCode, r.partName, r.category, r.scanAccount, r.scanProvince, r.scanCity, time];
  });

  const csv = '﻿' + [headers.join(','), ...rows.map(row => row.map(c => `"${c}"`).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `异常台账_${INSPECTION_TYPE_LABELS[type]}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
