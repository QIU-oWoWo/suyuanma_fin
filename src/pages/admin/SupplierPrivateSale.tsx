import React from 'react';
import AnomalyTable from './AnomalyTable';
import { InspectionType } from '../../types';

export default function SupplierPrivateSale() {
  return <AnomalyTable anomalyType={InspectionType.SUPPLIER_PRIVATE_SALE} />;
}
