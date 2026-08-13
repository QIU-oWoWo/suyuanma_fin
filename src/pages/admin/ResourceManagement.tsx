import React, { useState, useMemo } from 'react';
import {
  Card, Button, Typography, Tabs, Tag, Space, Popconfirm,
  Table, Modal, Input, message, Empty, AutoComplete,
} from 'antd';
import {
  FilterOutlined, PlusOutlined, DeleteOutlined, SearchOutlined,
  ApartmentOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';
import { Material } from '../../types';
import { mockMaterials } from '../../mock/data';
import NodeManagement from './NodeManagement';

const { Title, Text } = Typography;

export default function ResourceManagement() {
  const { config, updateConfig } = useSettingsStore();
  const { user } = useAuthStore();

  /* ===== 物料打印配置 ===== */
  const [materialSearch, setMaterialSearch] = useState('');
  const [addMaterialModal, setAddMaterialModal] = useState(false);
  const [addMaterialSearch, setAddMaterialSearch] = useState('');

  const printableCodes: string[] = config.printableMaterials || [];

  const listedMaterials = useMemo(() => {
    let list = mockMaterials.filter(m => printableCodes.includes(m.materialCode));
    if (materialSearch) {
      const q = materialSearch.toLowerCase();
      list = list.filter(m =>
        m.materialCode.toLowerCase().includes(q) ||
        m.materialName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [printableCodes, materialSearch]);

  const availableMaterials = useMemo(() => {
    let list = mockMaterials.filter(m => !printableCodes.includes(m.materialCode));
    if (addMaterialSearch) {
      const q = addMaterialSearch.toLowerCase();
      list = list.filter(m =>
        m.materialCode.toLowerCase().includes(q) ||
        m.materialName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    }
    return list;
  }, [printableCodes, addMaterialSearch]);

  const availableOptions = useMemo(() =>
    availableMaterials.map(m => ({
      value: m.materialCode,
      label: `${m.materialName}（${m.materialCode}）`,
    })),
  [availableMaterials]);

  // 从输入文本精确匹配物料：支持按完整编码 / 完整名称 / 选中后的「名称（编码）」格式
  const selectedMaterial = useMemo(() => {
    const q = addMaterialSearch.trim();
    if (!q) return null;
    const mat = mockMaterials.find(m =>
      m.materialCode === q ||
      m.materialName === q ||
      `${m.materialName}（${m.materialCode}）` === q
    );
    // 已存在于打印清单中的物料不可重复添加
    if (!mat || printableCodes.includes(mat.materialCode)) return null;
    return mat;
  }, [addMaterialSearch, printableCodes]);

  const handleAddMaterial = (materialCode: string) => {
    const mat = mockMaterials.find(m => m.materialCode === materialCode);
    const newList = [...printableCodes, materialCode];
    updateConfig({ printableMaterials: newList }, user?.userName || '管理员');
    message.success(`已添加「${mat?.materialName || materialCode}」`);
  };

  const handleRemoveMaterial = (materialCode: string) => {
    const mat = mockMaterials.find(m => m.materialCode === materialCode);
    const newList = printableCodes.filter(c => c !== materialCode);
    updateConfig({ printableMaterials: newList }, user?.userName || '管理员');
    message.success(`已移除「${mat?.materialName || materialCode}」`);
  };

  const handleConfirmAdd = () => {
    if (!selectedMaterial) return;
    handleAddMaterial(selectedMaterial.materialCode);
    setAddMaterialModal(false);
    setAddMaterialSearch('');
  };

  const materialColumns: ColumnsType<Material> = [
    { title: '物料编码', dataIndex: 'materialCode', width: 190,
      render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '物料名称', dataIndex: 'materialName', width: 240, ellipsis: true },
    { title: '品类', dataIndex: 'category', width: 80,
      render: (v: string) => <Tag>{v}</Tag> },
    {
      title: '操作', key: 'action', width: 70, align: 'center' as const,
      render: (_: any, r: Material) => (
        <Popconfirm
          title="确认移除此物料？"
          description="移除后采购单中该物料将不再生成溯源码"
          onConfirm={() => handleRemoveMaterial(r.materialCode)}
          okText="确认移除"
          cancelText="取消"
        >
          <Button size="small" type="link" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>📦 资源管理</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>
          物料打印清单配置与供应商/基地节点权限管理
        </Text>
      </div>

      <Tabs
        defaultActiveKey="material"
        items={[
          {
            key: 'material',
            label: <span><FilterOutlined />物料打印配置</span>,
            children: (
              <Card style={{ borderRadius: 10, marginBottom: 24 }}>
                <div style={{ marginBottom: 16 }}>
                  <Text strong style={{ fontSize: 14 }}>采购单物料过滤规则</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    系统仅处理包含清单内物料的采购单——没有匹配物料的采购单不会出现在系统中。
                    采购单到达后，先按此清单过滤出需要打印的物料，再进入后续的号段分配和打印流程。
                  </Text>
                </div>

                <Space style={{ marginBottom: 12, width: '100%', justifyContent: 'space-between' }}>
                  <Input
                    size="small"
                    prefix={<SearchOutlined />}
                    placeholder="搜索已配置物料..."
                    value={materialSearch}
                    onChange={(e) => setMaterialSearch(e.target.value)}
                    allowClear
                    style={{ width: 280 }}
                  />
                  <Button type="primary" size="small" icon={<PlusOutlined />}
                    onClick={() => { setAddMaterialSearch(''); setAddMaterialModal(true); }}>
                    添加物料
                  </Button>
                </Space>

                <Table
                  columns={materialColumns}
                  dataSource={listedMaterials}
                  rowKey="materialCode"
                  size="small"
                  pagination={false}
                  locale={{ emptyText: <Empty description="暂无物料，点击「添加物料」配置" /> }}
                  summary={() => (
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={4}>
                        <Text strong>共 {listedMaterials.length} 种物料需要溯源码</Text>
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  )}
                />
              </Card>
            ),
          },
          {
            key: 'node',
            label: <span><ApartmentOutlined />节点管理</span>,
            children: <NodeManagement />,
          },
        ]}
      />

      {/* Add material modal */}
      <Modal
        title="添加物料到打印清单"
        open={addMaterialModal}
        onCancel={() => { setAddMaterialModal(false); setAddMaterialSearch(''); }}
        footer={null}
        width={480}
      >
        <Text type="secondary" style={{ fontSize: 12 }}>
          输入物料名称或编码搜索，选中后可带出对应信息
        </Text>
        <AutoComplete
          style={{ width: '100%', marginTop: 8, marginBottom: 12 }}
          options={availableOptions}
          value={addMaterialSearch}
          onChange={setAddMaterialSearch}
          onSelect={(code: string) => {
            const mat = mockMaterials.find(m => m.materialCode === code);
            setAddMaterialSearch(mat ? `${mat.materialName}（${mat.materialCode}）` : code);
          }}
          placeholder="输入物料名称或编码..."
        />
        {selectedMaterial ? (
          <div style={{ padding: 12, marginBottom: 12, background: '#F5F7FA', borderRadius: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{selectedMaterial.materialName}</div>
            <Space size={16}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                编码：<span className="mono" style={{ fontSize: 12 }}>{selectedMaterial.materialCode}</span>
              </Text>
              <Tag style={{ fontSize: 12 }}>{selectedMaterial.category}</Tag>
            </Space>
          </div>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={availableMaterials.length === 0 ? '没有可添加的物料（所有物料已配置）' : '请从搜索结果中选择物料'}
            style={{ margin: '8px 0 12px' }}
          />
        )}
        <Button type="primary" block disabled={!selectedMaterial} onClick={handleConfirmAdd}>
          确认添加
        </Button>
      </Modal>
    </div>
  );
}
