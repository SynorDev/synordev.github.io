export const toolsCatalog = [
  {
    id: 'intake-validator',
    category: 'broadcast',
    status: 'active',
    es: {
      badge: 'BROADCAST & TV',
      name: 'Validador Automático de Ingesta',
      desc: 'Verifica códec, resolución, duración y niveles de audio LUFS antes de mover archivos a tus islas de edición.',
      tags: ['InTake Suite', 'FFmpeg', 'Watchfolder'],
    },
    en: {
      badge: 'BROADCAST & TV',
      name: 'Automated Ingest Validator',
      desc: 'Checks codec, resolution, duration, and LUFS audio levels before routing assets to your editing suites.',
      tags: ['InTake Suite', 'FFmpeg', 'Watchfolder'],
    },
  },
  {
    id: 'correspondent-portal',
    category: 'broadcast',
    status: 'active',
    es: {
      badge: 'BROADCAST & TV',
      name: 'Portal de Envío para Corresponsales',
      desc: 'Recepción web con metadatos obligatorios, compresión inteligente y trazabilidad en tiempo real sin usar WhatsApp ni correos pesados.',
      tags: ['InTake Suite', 'Ingesta Externa', 'Trazabilidad'],
    },
    en: {
      badge: 'BROADCAST & TV',
      name: 'Correspondent Upload Portal',
      desc: 'Web intake with required metadata, smart transfer, and real-time tracking without relying on WhatsApp or oversized emails.',
      tags: ['InTake Suite', 'External Ingest', 'Traceability'],
    },
  },
  {
    id: 'multitenant-sync',
    category: 'enterprise',
    status: 'active',
    es: {
      badge: 'GESTIÓN MULTITENANT',
      name: 'Consolidador Multisede MediaHub',
      desc: 'Unifica indicadores operativos y financieros de múltiples sucursales o empresas manteniendo el aislamiento de datos por unidad.',
      tags: ['MediaHub', 'Multitenant', 'KPIs'],
    },
    en: {
      badge: 'MULTITENANT OPS',
      name: 'MediaHub Branch Consolidator',
      desc: 'Unifies operational and financial metrics across multiple branches or companies while keeping each unit’s data isolated.',
      tags: ['MediaHub', 'Multitenant', 'KPIs'],
    },
  },
  {
    id: 'nexus-mcp-bridge',
    category: 'ai',
    status: 'beta',
    es: {
      badge: 'IA & MCP · COLOMBIA',
      name: 'Conector MCP para Agentes Propios',
      desc: 'Expone herramientas seguras (listado, creación y actualización) para que tus propios agentes de IA operen sobre tus datos y noticias.',
      tags: ['NEXUS SYNOR', 'MCP Protocol', 'Agentes IA'],
    },
    en: {
      badge: 'AI & MCP · COLOMBIA',
      name: 'MCP Connector for Custom Agents',
      desc: 'Exposes structured, authenticated tools so your own AI agents can read and publish operational data or news.',
      tags: ['NEXUS SYNOR', 'MCP Protocol', 'AI Agents'],
    },
  },
  {
    id: 'virtual-office-agents',
    category: 'ai',
    status: 'beta',
    es: {
      badge: 'IA EMPRESARIAL',
      name: 'Orquestador de Oficinas Virtuales',
      desc: 'Coordina agentes especializados en operación, administración y finanzas bajo supervisión humana y reglas de negocio.',
      tags: ['NEXUS SYNOR', 'Operación', 'Finanzas'],
    },
    en: {
      badge: 'ENTERPRISE AI',
      name: 'Virtual Office Orchestrator',
      desc: 'Coordinates specialized agents across operations, administration, and finance under human oversight and business rules.',
      tags: ['NEXUS SYNOR', 'Operations', 'Finance'],
    },
  },
  {
    id: 'webhook-bridge',
    category: 'integration',
    status: 'active',
    es: {
      badge: 'INTEGRACIÓN API',
      name: 'Puente REST & Webhooks a Medida',
      desc: 'Conecta ERPs, CRMs o servidores locales detrás de túneles seguros sin reemplazar el software que tu equipo ya domina.',
      tags: ['REST API', 'Webhooks', 'Zero Downtime'],
    },
    en: {
      badge: 'API INTEGRATION',
      name: 'Custom REST & Webhook Bridge',
      desc: 'Connects ERPs, CRMs, or on-premise servers behind secure tunnels without replacing the software your team already masters.',
      tags: ['REST API', 'Webhooks', 'Zero Downtime'],
    },
  },
];
