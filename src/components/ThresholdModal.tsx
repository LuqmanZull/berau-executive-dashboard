import { useState } from 'react';
import type { CoverageThreshold } from '../types';
import { Icon } from './Icon';

interface Props { open: boolean; thresholds: CoverageThreshold[]; onClose: () => void; onSave: (thresholds: CoverageThreshold[]) => void; }

export function ThresholdModal({ open, thresholds, onClose, onSave }: Props) {
  const [values, setValues] = useState({ critical: thresholds[0].maxDays ?? 7, warning: thresholds[1].maxDays ?? 30, watch: thresholds[2].maxDays ?? 90 });
  if (!open) return null;
  const save = () => {
    const criticalMax = Math.max(0, values.critical);
    const warningMax = Math.max(criticalMax + 1, values.warning);
    const watchMax = Math.max(warningMax + 1, values.watch);
    onSave([
      { ...thresholds[0], minDays: 0, maxDays: criticalMax },
      { ...thresholds[1], minDays: criticalMax + .001, maxDays: warningMax },
      { ...thresholds[2], minDays: warningMax + .001, maxDays: watchMax },
      { ...thresholds[3], minDays: watchMax + .001, maxDays: null },
    ]);
    onClose();
  };
  return <div className="modal-backdrop"><section className="modal-card"><header><div><span className="panel-eyebrow">Governed configuration</span><h2>Threshold Stock Coverage</h2></div><button className="icon-button" onClick={onClose}><Icon name="close"/></button></header><p>Konfigurasi demo ini disimpan selama halaman aktif. Pada sistem final perubahan memerlukan audit trail dan approval.</p><div className="threshold-form"><label>Critical maksimum (hari)<input type="number" value={values.critical} onChange={(e: { target: { value: string } }) => setValues({...values, critical: Number(e.target.value)})}/></label><label>Warning maksimum (hari)<input type="number" value={values.warning} onChange={(e: { target: { value: string } }) => setValues({...values, warning: Number(e.target.value)})}/></label><label>Watch maksimum (hari)<input type="number" value={values.watch} onChange={(e: { target: { value: string } }) => setValues({...values, watch: Number(e.target.value)})}/></label></div><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Batal</button><button className="primary-button" onClick={save}>Simpan konfigurasi</button></div></section></div>;
}
