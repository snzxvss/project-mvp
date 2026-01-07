// Exportar sistema base de tools

export {
  BaseTool,
  ToolExecution,
  z,
  type ITool,
  type ToolMetadata,
  type ToolContext,
  type ToolResult,
  type ToolCategory,
  type ToolAvailability,
  type ToolPlanRequirement,
} from './tool.interface.js';

export {
  toolRegistry,
  registrarTools,
  ejecutarTool,
  obtenerDefinicionesTools,
} from './tool.registry.js';
