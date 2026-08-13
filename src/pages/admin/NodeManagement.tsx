import React, { useMemo, useState } from 'react';
import { Card, Table, Tag, Space, Button, Typography, Tabs, Input, Drawer, Descriptions, Select, Modal, message, Popconfirm } from 'antd';
import { SearchOutlined, PhoneOutlined, SettingOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useAdminStore } from '../../store/adminStore';
import { Node, NodeType, NodeMaterialPermission, PermissionStatus } from '../../types';
import { NODE_TYPE_LABELS, PERMISSION_STATUS_LABELS } from '../../types';
import { mockMaterials } from '../../mock/data';

const { Title, Text } = Typography;

export default function NodeManagement() {
  const { nodes, nodePermissions, addNodePermission, removeNodePermission } = useAdminStore();
  const [tab, setTab] = useState<NodeType>(NodeType.SUPPLIER);
  const [searchText, setSearchText] = useState('');
  const [permNode, setPermNode] = useState<Node | null>(null);
  const [addPermModal, setAddPermModal] = useState(false);
  const [addMaterialCode, setAddMaterialCode] = useState<string | null>(null);

  const isSupplier = tab === NodeType.SUPPLIER;
  const codeLabel = isSupplier ? '供应商编号' : '基地编号';
  const nameLabel = isSupplier ? '供应商名称' : '基地名称';

  const filteredNodes = useMemo(() => {
    let list = nodes.filter(n => n.nodeType === tab);
    if (searchText) {
      const q = searchText.toLowerCase();
      list = list.filter(n =>
        n.name.toLowerCase().includes(q) ||
        n.nodeCode.toLowerCase().includes(q) ||
        n.contactPerson.toLowerCase().includes(q)
      );
    }
    return list;
  }, [nodes, tab, searchText]);

  const getAuthorizedCount = (nodeCode: string) =>
    nodePermissions.filter(p => p.nodeCode === nodeCode && p.permissionStatus === PermissionStatus.AUTHORIZED).length;

  const nodeColumns: ColumnsType<Node> = [
    { title: codeLabel, dataIndex: 'nodeCode', width: 110, render: (v: string) => <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>{v}</span> },
    { title: nameLabel, dataIndex: 'name', width: 180, render: (v: string) => <Text strong style={{ fontSize: 14 }}>{v}</Text> },
    { title: '联系人', dataIndex: 'contactPerson', width: 100 },
    {
      title: '联系电话', dataIndex: 'contactPhone', width: 120,
      render: (v: string) => <Space size={4}><PhoneOutlined style={{ fontSize: 11, color: '#8C8C8C' }} /><span className="mono" style={{ fontSize: 12 }}>{v}</span></Space>,
    },
    {
      title: '授权物料', key: 'perm', width: 120,
      render: (_: any, r: Node) => <Tag color="blue" style={{ fontSize: 12 }}>已授权 {getAuthorizedCount(r.nodeCode)} 种</Tag>,
    },
    {
      title: '最后更新', dataIndex: 'lastPermissionUpdatedAt', width: 100,
      render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t.slice(0, 10)}</Text>,
    },
    {
      title: '操作', key: 'action', width: 100, fixed: 'right' as const,
      render: (_: any, r: Node) => (
        <Button size="small" type="link" icon={<SettingOutlined />} onClick={() => setPermNode(r)}>权限管理</Button>
      ),
    },
  ];

  const permMgmtList = useMemo(() => {
    if (!permNode) return [];
    return nodePermissions.filter(p => p.nodeCode === permNode.nodeCode);
  }, [permNode, nodePermissions]);

  const addOptions = useMemo(() => {
    const existing = new Set(permMgmtList.map(p => p.materialCode));
    return mockMaterials
      .filter(m => !existing.has(m.materialCode))
      .map(m => ({ value: m.materialCode, label: `${m.materialName}（${m.materialCode}）` }));
  }, [permMgmtList]);

  const handleConfirmAddPerm = () => {
    if (!permNode || !addMaterialCode) return;
    addNodePermission(permNode.nodeCode, addMaterialCode);
    const mat = mockMaterials.find(m => m.materialCode === addMaterialCode);
    message.success(`已新增「${mat?.materialName || addMaterialCode}」打印权限`);
    setAddMaterialCode(null);
    setAddPermModal(false);
  };

  const handleRemovePerm = (p: NodeMaterialPermission) => {
    if (!permNode) return;
    removeNodePermission(permNode.nodeCode, p.materialCode);
    message.success(`已移除「${p.materialName}」打印权限`);
  };

  const permMgmtColumns: ColumnsType<NodeMaterialPermission> = [
    { title: '物料编码', dataIndex: 'materialCode', width: 150, render: (v: string) => <span className="mono" style={{ fontSize: 12 }}>{v}</span> },
    { title: '物料名称', dataIndex: 'materialName', width: 220, ellipsis: true, render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text> },
    {
      title: '授权状态', dataIndex: 'permissionStatus', width: 100, align: 'center' as const,
      render: (s: PermissionStatus) => {
        const m: Record<string, string> = { AUTHORIZED: 'success', UNAUTHORIZED: 'error' };
        return <Tag color={m[s]}>{PERMISSION_STATUS_LABELS[s]}</Tag>;
      },
    },
    { title: '授权时间', dataIndex: 'grantedAt', width: 110, render: (t: string) => <Text style={{ fontSize: 12, color: '#8C8C8C' }}>{t?.slice(0, 10) || '—'}</Text> },
    { title: '操作人', dataIndex: 'operatorName', width: 90, render: (v: string) => <Text>{v || '—'}</Text> },
    {
      title: '操作', key: 'action', width: 70, align: 'center' as const,
      render: (_: any, r: NodeMaterialPermission) => (
        <Popconfirm
          title="确认删除该物料打印权限？"
          description="删除后该节点将不再拥有此物料的打印权限"
          onConfirm={() => handleRemovePerm(r)}
          okText="删除"
          cancelText="取消"
        >
          <Button size="small" type="link" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  const tabItems = [
    { key: NodeType.SUPPLIER, label: `供应商 (${nodes.filter(n => n.nodeType === NodeType.SUPPLIER).length})` },
    { key: NodeType.BASE, label: `基地 (${nodes.filter(n => n.nodeType === NodeType.BASE).length})` },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>节点管理</Title>
        <Text type="secondary" style={{ fontSize: 13 }}>管理供应链上下游节点及其物料打印权限</Text>
      </div>

      <Card style={{ borderRadius: 10 }} bodyStyle={{ paddingTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Tabs activeKey={tab} onChange={(k) => setTab(k as NodeType)} items={tabItems} style={{ marginBottom: -16 }} />
          <Input size="small" prefix={<SearchOutlined />} placeholder={`搜索${isSupplier ? '供应商' : '基地'}...`} style={{ width: 200 }} allowClear value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        </div>
        <Table columns={nodeColumns} dataSource={filteredNodes} rowKey="nodeCode" size="small" scroll={{ x: 880 }} pagination={false} />
      </Card>

      {/* 权限管理 Drawer */}
      <Drawer
        title={permNode ? `${permNode.name} · 打印权限管理` : '打印权限管理'}
        open={!!permNode}
        onClose={() => setPermNode(null)}
        width={680}
      >
        {permNode && (
          <>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label={codeLabel}><span className="mono" style={{ fontSize: 12 }}>{permNode.nodeCode}</span></Descriptions.Item>
              <Descriptions.Item label={nameLabel}><Text strong>{permNode.name}</Text></Descriptions.Item>
              <Descriptions.Item label="类型"><Tag color="blue">{NODE_TYPE_LABELS[permNode.nodeType]}</Tag></Descriptions.Item>
              <Descriptions.Item label="联系人">{permNode.contactPerson}</Descriptions.Item>
            </Descriptions>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Space>
                <Text strong style={{ fontSize: 15 }}>物料打印权限</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  已授权 {permMgmtList.filter(p => p.permissionStatus === PermissionStatus.AUTHORIZED).length} / {permMgmtList.length} 种
                </Text>
              </Space>
              <Button type="primary" size="small" icon={<PlusOutlined />}
                onClick={() => { setAddMaterialCode(null); setAddPermModal(true); }}>
                新增权限
              </Button>
            </div>

            {permMgmtList.length === 0 ? (
              <Text type="secondary">该节点暂无物料打印权限，点击「新增权限」添加</Text>
            ) : (
              <Table columns={permMgmtColumns} dataSource={permMgmtList} rowKey="materialCode" size="small" pagination={false} />
            )}
          </>
        )}
      </Drawer>

      {/* 新增权限 Modal */}
      <Modal
        title={permNode ? `为「${permNode.name}」新增打印权限` : '新增打印权限'}
        open={addPermModal}
        onCancel={() => setAddPermModal(false)}
        onOk={handleConfirmAddPerm}
        okText="确认新增"
        cancelText="取消"
        okButtonProps={{ disabled: !addMaterialCode }}
        width={480}
      >
        <Text type="secondary" style={{ fontSize: 12 }}>搜索并选择要授权的物料</Text>
        <Select
          showSearch
          style={{ width: '100%', marginTop: 8 }}
          placeholder="输入物料名称或编码搜索"
          value={addMaterialCode || undefined}
          onChange={(v) => setAddMaterialCode(v)}
          options={addOptions}
          filterOption={(input, option) => {
            const label = String(option?.label ?? '');
            const value = String(option?.value ?? '');
            const q = input.toLowerCase();
            return label.toLowerCase().includes(q) || value.toLowerCase().includes(q);
          }}
        />
      </Modal>
    </div>
  );
}
