export const serverPlans = [
  {
    id: 'transcripciones-pro',
    name: 'Plan Transcripciones Pro (Mensual)',
    category: 'Herramientas IA',
    priceCop: 49900,
    period: 'mes',
    features: [
      'Hasta 30 transcripciones mensuales (video o audio hasta 50 min)',
      'Prioridad en cola de procesamiento GPU',
      'Extracción de audio y corte sin límites',
    ],
  },
  {
    id: 'intake-suite-diagnostico',
    name: 'InTake Suite · Implementación Inicial',
    category: 'Broadcast & TV',
    priceCop: 450000,
    period: 'único',
    features: [
      'Diagnóstico y puente de ingesta sobre islas actuales',
      'Automatización de recepción interna y corresponsales',
      'Acompañamiento técnico de puesta en marcha',
    ],
  },
  {
    id: 'mediahub-starter',
    name: 'MediaHub · Licencia Multisede (Mensual)',
    category: 'Gestión Empresarial',
    priceCop: 290000,
    period: 'mes',
    features: [
      'Hasta 3 sedes o marcas conectadas',
      'Tableros consolidados operativos y financieros',
      'Soporte cercano y capacitación',
    ],
  },
  {
    id: 'nexus-early-pack',
    name: 'NEXUS SYNOR · Acceso Piloto Colombia',
    category: 'Oficina Virtual IA',
    priceCop: 199000,
    period: 'mes',
    features: [
      'Agentes coordinados de operación, admin y finanzas',
      'Configuración guiada para tu empresa digital',
      'Cupo prioritario en el programa piloto',
    ],
  },
];

export function findPlanById(id) {
  return serverPlans.find((p) => p.id === id) || null;
}
