import React from 'react';
import AnomalyTable from './AnomalyTable';
import { InspectionType } from '../../types';

export default function ChannelDiversion() {
  return <AnomalyTable anomalyType={InspectionType.CHANNEL_DIVERSION} />;
}
