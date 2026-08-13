import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/LoginPage';

// Admin pages
const SegmentAudit = React.lazy(() => import('./pages/admin/SegmentAudit'));
const AdminSegmentList = React.lazy(() => import('./pages/admin/SegmentList'));
const AdminPrint = React.lazy(() => import('./pages/admin/Print'));
const VerificationLog = React.lazy(() => import('./pages/admin/VerificationLog'));
const TraceQuery = React.lazy(() => import('./pages/admin/TraceQuery'));
const SupplierPrivateSale = React.lazy(() => import('./pages/admin/SupplierPrivateSale'));
const ChannelDiversion = React.lazy(() => import('./pages/admin/ChannelDiversion'));
const POManagement = React.lazy(() => import('./pages/admin/POManagement'));
const AdminSettings = React.lazy(() => import('./pages/admin/Settings'));
const ResourceManagement = React.lazy(() => import('./pages/admin/ResourceManagement'));
const SpecialCaseAudit = React.lazy(() => import('./pages/admin/SpecialCaseAudit'));

// Supplier pages
const SegmentApply = React.lazy(() => import('./pages/supplier/SegmentApply'));
const SupplierSegmentList = React.lazy(() => import('./pages/supplier/SegmentList'));
const SupplierPrint = React.lazy(() => import('./pages/supplier/Print'));

const Loading = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#F5F5F5' }}>
    <span style={{ color: '#8C8C8C', fontSize: 14 }}>加载中...</span>
  </div>
);

const NotFound = () => (
  <div style={{ background: '#FFF', borderRadius: 8, padding: 80, textAlign: 'center' }}>
    <div style={{ fontSize: 48, marginBottom: 16 }}>🚧</div>
    <h2 style={{ color: '#595959', marginBottom: 8 }}>404</h2>
    <p style={{ color: '#8C8C8C' }}>页面不存在</p>
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <React.Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Admin routes */}
            <Route path="/admin/segment-audit" element={<SegmentAudit />} />
            <Route path="/admin/segment-list" element={<AdminSegmentList />} />
            <Route path="/admin/print" element={<AdminPrint />} />
            <Route path="/admin/verification-log" element={<VerificationLog />} />
            <Route path="/admin/trace" element={<TraceQuery />} />
            <Route path="/admin/trace/:code" element={<TraceQuery />} />
            <Route path="/admin/supplier-private-sale" element={<SupplierPrivateSale />} />
            <Route path="/admin/channel-diversion" element={<ChannelDiversion />} />
            <Route path="/admin/po-management" element={<POManagement />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            <Route path="/admin/resources" element={<ResourceManagement />} />
            <Route path="/admin/special-case-audit" element={<SpecialCaseAudit />} />

            {/* Supplier routes */}
            <Route path="/supplier/segment-apply" element={<SegmentApply />} />
            <Route path="/supplier/segment-list" element={<SupplierSegmentList />} />
            <Route path="/supplier/print" element={<SupplierPrint />} />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  );
}
