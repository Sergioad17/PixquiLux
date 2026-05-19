import { AlertOctagon, Lamp, Lightbulb } from 'lucide-react';

const riskMap = {
  alto: { label: 'Alto', tone: 'critical' },
  medio: { label: 'Medio', tone: 'warn' },
  bajo: { label: 'Bajo', tone: 'ok' }
};

const lightingMap = {
  alta: { label: 'Alta', value: 100 },
  media: { label: 'Media', value: 60 },
  baja: { label: 'Baja', value: 30 },
  sin_monitoreo: { label: 'Sin monitoreo', value: 0 }
};

function CriticalZones({ zones }) {
  return (
    <section className="dashboard-card">
      <div className="section-head">
        <h3>Zonas críticas</h3>
        <span className="section-head-meta">{zones.length} con alertas</span>
      </div>
      <div className="critical-zones">
        {zones.map((zone) => {
          const risk = riskMap[zone.risk] || { label: zone.risk, tone: 'warn' };
          const lighting = lightingMap[zone.lighting] || { label: zone.lighting, value: 50 };
          return (
            <article key={zone.id} className="zone-item">
              <div className="zone-item-head">
                <h4>{zone.name}</h4>
                <span className={`badge badge-${risk.tone}`}>Riesgo {risk.label}</span>
              </div>

              <div className="zone-stats">
                <div className="zone-stat">
                  <AlertOctagon size={14} />
                  <span><strong>{zone.alerts}</strong> alertas</span>
                </div>
                <div className="zone-stat">
                  <Lamp size={14} />
                  <span><strong>{zone.failedPoles}</strong> postes con falla</span>
                </div>
                <div className="zone-stat">
                  <Lightbulb size={14} />
                  <span>Iluminación: <strong>{lighting.label}</strong></span>
                </div>
              </div>

              <div className="zone-lighting-bar">
                <div
                  className={`zone-lighting-fill zone-lighting-${zone.lighting}`}
                  style={{ width: `${lighting.value}%` }}
                />
              </div>

              <p className="zone-recommendation">
                <span className="zone-recommendation-label">Recomendación</span>
                {zone.recommendation}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default CriticalZones;
