import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/LoginPage';

const AdminWorkspace = React.lazy(() => import('./pages/admin/Workspace'));
const PODetail = React.lazy(() => import('./pages/admin/PODetail'));
const SupplierPendingList = React.lazy(() => import('./pages/supplier/PendingList'));
const SupplierPrintCenter = React.lazy(() => import('./pages/supplier/PrintCenter'));
const SupplierMaterialPending = React.lazy(() => import('./pages/supplier/MaterialPendingList'));
const WarehouseWorkspace = React.lazy(() => import('./pages/warehouse/Workspace'));
const ShippingWorkspace = React.lazy(() => import('./pages/shipping/Workspace'));
const ScanOperation = React.lazy(() => import('./pages/shipping/ScanOperation'));
const InspectionLedger = React.lazy(() => import('./pages/inspection/Ledger'));
const SpecialCaseAudit = React.lazy(() => import('./pages/inspection/SpecialCaseAudit'));
const PendingList = React.lazy(() => import('./pages/print/PendingList'));
const PrintFlow = React.lazy(() => import('./pages/print/PrintFlow'));
const TraceList = React.lazy(() => import('./pages/trace/List'));
const TraceDetail = React.lazy(() => import('./pages/trace/Detail'));
const SettingsConfig = React.lazy(() => import('./pages/settings/Config'));
const VerifyPage = React.lazy(() => import('./pages/verify/VerifyPage'));

export default function App() {
  return (
    <BrowserRouter>
      <React.Suspense fallback={
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#F5F5F5' }}>
          <span style={{ color: '#8C8C8C', fontSize: 14 }}>加载中...</span>
        </div>
      }>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/verify/:code" element={<VerifyPage />} />

          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Admin */}
            <Route path="/admin/workspace" element={<AdminWorkspace />} />
            <Route path="/admin/po/:poNo" element={<PODetail />} />

            {/* Supplier */}
            <Route path="/supplier/pending-list" element={<SupplierPendingList />} />
            <Route path="/supplier/print-center" element={<SupplierPrintCenter />} />
            <Route path="/supplier/material-pending" element={<SupplierMaterialPending />} />

            {/* Warehouse — 统一使用打印中心 */}
            <Route path="/warehouse/workspace" element={<Navigate to="/print-center" replace />} />

            {/* Shipping — 统一使用打印中心 */}
            <Route path="/shipping/workspace" element={<Navigate to="/print-center" replace />} />
            <Route path="/shipping/scan/:dnNo" element={<Navigate to="/print-center" replace />} />

            {/* Inspection */}
            <Route path="/inspection/ledger" element={<InspectionLedger />} />
            <Route path="/inspection/special-case" element={<SpecialCaseAudit />} />

            {/* Print */}
            <Route path="/print-center" element={<PrintFlow />} />
            <Route path="/pending-list" element={<PendingList />} />

            {/* Shared */}
            <Route path="/trace-query" element={<TraceList />} />
            <Route path="/trace-query/:code" element={<TraceDetail />} />
            <Route path="/settings" element={<SettingsConfig />} />

            <Route path="*" element={
              <div style={{ background: '#FFF', borderRadius: 8, padding: 80, textAlign: 'center' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🚧</div>
                <h2 style={{ color: '#595959', marginBottom: 8 }}>404</h2>
                <p style={{ color: '#8C8C8C' }}>页面不存在</p>
              </div>
            } />
          </Route>
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  );
}
