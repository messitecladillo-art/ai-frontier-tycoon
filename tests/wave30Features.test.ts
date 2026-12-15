import { describe, expect, it } from 'vitest';
import {
  exportWorkflowBlueprintMarkdown,
  simulateAiWorkflow,
  WORKFLOW_NODES,
  WORKFLOW_SCENARIOS,
  type WorkflowNodeId,
} from '@/engine/ai/workflowSim';

describe('Wave 30 (v32.0): No-Code Visual AI Workflow Builder Simulator (Dify/Coze/n8n)', () => {
  it('detects missing safety/accuracy nodes and marks workflow production-ready once all required nodes are wired', () => {
    expect(WORKFLOW_NODES.length).toBe(5);
    expect(WORKFLOW_SCENARIOS.length).toBe(4);

    const incomplete = simulateAiWorkflow('ecommerce_refund', {
      pii_redact: false,
      rag_lookup: false,
      low_temp_llm: true,
      mcp_tool: false,
      human_gate: false,
    });
    expect(incomplete.productionReady).toBe(false);
    expect(incomplete.missingRequired.length).toBe(4);
    expect(incomplete.privacyScore).toBeLessThan(50);
    expect(incomplete.traceSteps.some((s) => s.status === 'warn')).toBe(true);

    const complete = simulateAiWorkflow('ecommerce_refund', {
      pii_redact: true,
      rag_lookup: true,
      low_temp_llm: true,
      mcp_tool: true,
      human_gate: true,
    });
    expect(complete.productionReady).toBe(true);
    expect(complete.missingRequired.length).toBe(0);
    expect(complete.accuracyPct).toBeGreaterThanOrEqual(95);
    expect(complete.privacyScore).toBe(100);
    expect(complete.totalLatencyMs).toBeGreaterThan(500);
    expect(complete.costPer1000RunsRmb).toBeGreaterThan(0);
  });

  it('exports a clean Markdown architecture blueprint for Dify / Coze deployment across all 4 scenarios', () => {
    for (const sc of WORKFLOW_SCENARIOS) {
      const map: Record<WorkflowNodeId, boolean> = {
        pii_redact: false,
        rag_lookup: false,
        low_temp_llm: false,
        mcp_tool: false,
        human_gate: false,
      };
      sc.requiredNodes.forEach((id) => {
        map[id] = true;
      });
      const res = simulateAiWorkflow(sc.id, map);
      expect(res.productionReady).toBe(true);
      const md = exportWorkflowBlueprintMarkdown(res);
      expect(md).toContain(sc.title);
      expect(md).toContain(sc.recommendedPlatform);
    }
  });
});
