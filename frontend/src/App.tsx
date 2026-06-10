/**
 * Agent Playground — Main Application
 *
 * Interactive visualization platform for AI Agent behavior.
 * Features: Chat panel, agent thought process visualization,
 * memory viewer, tool monitor, and multi-agent coordination view.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';

// ── Types ──────────────────────────────────────────────────────

interface AgentStep {
  step_index: number;
  thought?: string;
  action?: string;
  observation?: string;
  tool_name?: string;
  tool_input?: Record<string, any>;
  tool_output?: string;
  error?: string;
  timestamp: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'agent' | 'system' | 'tool';
  content: string;
  steps?: AgentStep[];
  timestamp: string;
}

interface AgentStats {
  stepsTaken: number;
  tokensUsed: number;
  toolsCalled: number;
  status: string;
}

interface MemoryStats {
  workingMessages: number;
  workingTokens: number;
  episodicCount: number;
  semanticCount: number;
}

// ── Main App Component ─────────────────────────────────────────

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'memory' | 'tools' | 'multi'>('chat');
  const [agentStats, setAgentStats] = useState<AgentStats>({
    stepsTaken: 0, tokensUsed: 0, toolsCalled: 0, status: 'idle',
  });
  const [memoryStats, setMemoryStats] = useState<MemoryStats>({
    workingMessages: 0, workingTokens: 0, episodicCount: 0, semanticCount: 0,
  });
  const [wsConnected, setWsConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ── WebSocket connection ─────────────────────────────────

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8000/ws');
    wsRef.current = ws;

    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'agent_step') {
        // Update agent stats when a step comes in
        setAgentStats(prev => ({
          ...prev,
          stepsTaken: prev.stepsTaken + 1,
          status: 'running',
        }));
      }
    };

    return () => ws.close();
  }, []);

  // ── Auto-scroll ──────────────────────────────────────────

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Handlers ─────────────────────────────────────────────

  const handleSend = useCallback(async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');

    // Simulate agent response with steps
    setTimeout(() => {
      const steps: AgentStep[] = [
        {
          step_index: 1,
          thought: 'I need to understand what the user is asking...',
          action: 'Analyzing intent',
          timestamp: new Date().toISOString(),
        },
        {
          step_index: 2,
          thought: 'Let me search for relevant information',
          action: 'Calling web_search',
          tool_name: 'web_search',
          tool_input: { query: input.slice(0, 40) },
          tool_output: '[Search results...]',
          timestamp: new Date().toISOString(),
        },
        {
          step_index: 3,
          thought: 'I have enough information to answer',
          action: 'Providing final response',
          observation: 'Task completed successfully',
          timestamp: new Date().toISOString(),
        },
      ];

      const agentMsg: ChatMessage = {
        id: `msg_${Date.now() + 1}`,
        role: 'agent',
        content: `Here is my analysis of: "${input.slice(0, 60)}..."\n\nBased on my research and reasoning, I can provide a comprehensive response. This demonstrates the agent's ability to perceive the request, search memory, make decisions, and execute tools.`,
        steps,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, agentMsg]);
      setAgentStats(prev => ({
        ...prev,
        stepsTaken: prev.stepsTaken + 3,
        tokensUsed: prev.tokensUsed + 450,
        toolsCalled: prev.toolsCalled + 1,
        status: 'idle',
      }));
    }, 1500);
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Render ───────────────────────────────────────────────

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem' }}>
            🤖 Agent Playground
          </h1>
          <span style={{ fontSize: '0.85rem', color: '#888' }}>
            Perception → Memory → Decision → Action → Environment
          </span>
        </div>
        <div style={styles.headerRight}>
          <StatusDot connected={wsConnected} label="WS" />
          <StatusDot connected={agentStats.status === 'running'} label={agentStats.status} />
          <span style={styles.statBadge}>Steps: {agentStats.stepsTaken}</span>
          <span style={styles.statBadge}>Tokens: {agentStats.tokensUsed}</span>
          <span style={styles.statBadge}>Tools: {agentStats.toolsCalled}</span>
        </div>
      </header>

      {/* Tabs */}
      <nav style={styles.tabs}>
        {(['chat', 'memory', 'tools', 'multi'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              ...styles.tab,
              ...(activeTab === tab ? styles.tabActive : {}),
            }}
          >
            {tab === 'chat' && '💬 Chat'}
            {tab === 'memory' && '🧠 Memory'}
            {tab === 'tools' && '🔧 Tools'}
            {tab === 'multi' && '🔗 Multi-Agent'}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main style={styles.main}>
        {activeTab === 'chat' && (
          <ChatPanel
            messages={messages}
            input={input}
            onInputChange={setInput}
            onSend={handleSend}
            onKeyDown={handleKeyDown}
            messagesEndRef={messagesEndRef}
          />
        )}
        {activeTab === 'memory' && <MemoryViewer stats={memoryStats} />}
        {activeTab === 'tools' && <ToolMonitor />}
        {activeTab === 'multi' && <MultiAgentView />}
      </main>
    </div>
  );
};

// ── Sub-components ────────────────────────────────────────────

const StatusDot: React.FC<{ connected: boolean; label: string }> = ({ connected, label }) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}>
    <span style={{
      width: 8, height: 8, borderRadius: '50%',
      backgroundColor: connected ? '#4caf50' : '#f44336',
      display: 'inline-block',
    }} />
    {label}
  </span>
);

// ── Chat Panel ─────────────────────────────────────────────────

const ChatPanel: React.FC<{
  messages: ChatMessage[];
  input: string;
  onInputChange: (v: string) => void;
  onSend: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}> = ({ messages, input, onInputChange, onSend, onKeyDown, messagesEndRef }) => (
  <div style={styles.chatContainer}>
    <div style={styles.messageList}>
      {messages.length === 0 && (
        <div style={styles.emptyState}>
          <h2>🚀 Welcome to Agent Playground</h2>
          <p>Send a message to see the agent's thought process in real-time.</p>
          <p style={{ color: '#888', fontSize: '0.9rem' }}>
            Try: "Analyze the performance of my application" or "Help me refactor this code"
          </p>
        </div>
      )}
      {messages.map(msg => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      <div ref={messagesEndRef} />
    </div>
    <div style={styles.inputArea}>
      <textarea
        value={input}
        onChange={e => onInputChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Type your message... (Shift+Enter for new line)"
        style={styles.textarea}
        rows={2}
      />
      <button onClick={onSend} style={styles.sendButton} disabled={!input.trim()}>
        Send
      </button>
    </div>
  </div>
);

// ── Message Bubble ─────────────────────────────────────────────

const MessageBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div style={{
      ...styles.bubble,
      alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
      backgroundColor: message.role === 'user' ? '#2563eb' : '#1e293b',
      borderColor: message.role === 'agent' ? '#334155' : 'transparent',
    }}>
      <div style={styles.bubbleRole}>
        {message.role === 'user' ? '👤 You' : '🤖 Agent'}
      </div>
      <div style={styles.bubbleContent}>{message.content}</div>

      {message.steps && message.steps.length > 0 && (
        <div>
          <button
            onClick={() => setShowSteps(!showSteps)}
            style={styles.toggleStepsBtn}
          >
            {showSteps ? '▼' : '▶'} Agent Thought Process ({message.steps.length} steps)
          </button>
          {showSteps && (
            <div style={styles.stepsContainer}>
              {message.steps.map((step, i) => (
                <div key={i} style={styles.stepCard}>
                  <div style={styles.stepHeader}>Step {step.step_index}</div>
                  {step.thought && (
                    <div style={styles.thoughtBubble}>💭 {step.thought}</div>
                  )}
                  {step.tool_name && (
                    <div style={styles.toolCall}>
                      🔧 <strong>{step.tool_name}</strong>
                      <pre style={styles.toolParams}>
                        {JSON.stringify(step.tool_input, null, 2)}
                      </pre>
                    </div>
                  )}
                  {step.tool_output && (
                    <div style={styles.observation}>
                      👁️ {step.tool_output.slice(0, 200)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div style={styles.timestamp}>
        {new Date(message.timestamp).toLocaleTimeString()}
      </div>
    </div>
  );
};

// ── Memory Viewer ──────────────────────────────────────────────

const MemoryViewer: React.FC<{ stats: MemoryStats }> = ({ stats }) => (
  <div style={styles.panelContainer}>
    <h2>🧠 Memory System</h2>
    <div style={styles.memoryGrid}>
      <MemoryCard
        title="Working Memory"
        icon="💾"
        color="#3b82f6"
        stats={[
          { label: 'Messages', value: stats.workingMessages },
          { label: 'Tokens', value: stats.workingTokens },
        ]}
        description="Active conversation context. Like RAM — fast, limited capacity."
      />
      <MemoryCard
        title="Episodic Memory"
        icon="📖"
        color="#8b5cf6"
        stats={[
          { label: 'Episodes', value: stats.episodicCount },
          { label: 'Retention', value: '7 days' },
        ]}
        description="Past conversation summaries. Like a diary — temporal, searchable."
      />
      <MemoryCard
        title="Semantic Memory"
        icon="🧬"
        color="#10b981"
        stats={[
          { label: 'Entries', value: stats.semanticCount },
          { label: 'Backend', value: 'ChromaDB' },
        ]}
        description="Vector knowledge store. Like a library — infinite, semantic search."
      />
    </div>
    <div style={styles.memoryChart}>
      <h3>Forgetting Curve (Ebbinghaus Model)</h3>
      <div style={styles.chartPlaceholder}>
        <svg width="100%" height="200" viewBox="0 0 400 200">
          {/* Axes */}
          <line x1="40" y1="160" x2="380" y2="160" stroke="#475569" strokeWidth="1" />
          <line x1="40" y1="10" x2="40" y2="160" stroke="#475569" strokeWidth="1" />
          {/* Forgetting curve */}
          <path
            d="M40,20 Q120,25 180,60 Q240,100 320,140 Q360,155 380,158"
            stroke="#3b82f6"
            strokeWidth="2"
            fill="none"
          />
          {/* Labels */}
          <text x="380" y="175" fill="#94a3b8" fontSize="10" textAnchor="end">Time →</text>
          <text x="30" y="15" fill="#94a3b8" fontSize="10" textAnchor="end">100%</text>
          <text x="30" y="160" fill="#94a3b8" fontSize="10" textAnchor="end">0%</text>
        </svg>
      </div>
    </div>
  </div>
);

const MemoryCard: React.FC<{
  title: string;
  icon: string;
  color: string;
  stats: { label: string; value: string | number }[];
  description: string;
}> = ({ title, icon, color, stats, description }) => (
  <div style={{ ...styles.memoryCard, borderColor: color }}>
    <h3 style={{ color }}>{icon} {title}</h3>
    {stats.map((s, i) => (
      <div key={i} style={styles.memoryStat}>
        <span>{s.label}</span>
        <strong>{s.value}</strong>
      </div>
    ))}
    <p style={styles.memoryDesc}>{description}</p>
  </div>
);

// ── Tool Monitor ───────────────────────────────────────────────

const ToolMonitor: React.FC = () => {
  const tools = [
    { name: 'read_file', icon: '📄', calls: 45, success: 96, avgMs: 12 },
    { name: 'write_file', icon: '✍️', calls: 12, success: 100, avgMs: 8 },
    { name: 'shell', icon: '💻', calls: 30, success: 87, avgMs: 250 },
    { name: 'web_search', icon: '🔍', calls: 8, success: 100, avgMs: 1200 },
    { name: 'execute_code', icon: '⚡', calls: 15, success: 93, avgMs: 180 },
    { name: 'web_fetch', icon: '🌐', calls: 5, success: 80, avgMs: 800 },
    { name: 'edit_file', icon: '✏️', calls: 3, success: 100, avgMs: 15 },
    { name: 'delete_file', icon: '🗑️', calls: 1, success: 100, avgMs: 5 },
  ];

  return (
    <div style={styles.panelContainer}>
      <h2>🔧 Tool Execution Monitor</h2>
      <table style={styles.toolTable}>
        <thead>
          <tr>
            <th>Tool</th><th>Calls</th><th>Success Rate</th><th>Avg Latency</th>
          </tr>
        </thead>
        <tbody>
          {tools.map(tool => (
            <tr key={tool.name}>
              <td>{tool.icon} {tool.name}</td>
              <td>{tool.calls}</td>
              <td>
                <div style={styles.progressBar}>
                  <div style={{
                    ...styles.progressFill,
                    width: `${tool.success}%`,
                    backgroundColor: tool.success >= 95 ? '#4caf50' : tool.success >= 80 ? '#ff9800' : '#f44336',
                  }} />
                  <span>{tool.success}%</span>
                </div>
              </td>
              <td>{tool.avgMs}ms</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ── Multi-Agent View ───────────────────────────────────────────

const MultiAgentView: React.FC = () => (
  <div style={styles.panelContainer}>
    <h2>🔗 Multi-Agent Orchestration</h2>
    <div style={styles.agentGrid}>
      <AgentNode name="Leader" role="Orchestrator" status="running" color="#3b82f6" />
      <div style={{ display: 'flex', gap: 20, justifyContent: 'center' }}>
        <AgentNode name="Worker-1" role="Researcher" status="running" color="#8b5cf6" />
        <AgentNode name="Worker-2" role="Coder" status="idle" color="#10b981" />
        <AgentNode name="Worker-3" role="Reviewer" status="waiting" color="#f59e0b" />
      </div>
    </div>
    <div style={styles.orchestrationInfo}>
      <h3>Supported Patterns</h3>
      <div style={styles.patternGrid}>
        <PatternCard name="Sequential" icon="→" desc="A → B → C → Result" />
        <PatternCard name="Parallel" icon="⇉" desc="A,B,C concurrent → Merge" />
        <PatternCard name="Debate" icon="⚔️" desc="A vs B → Judge → Verdict" />
        <PatternCard name="Hierarchical" icon="🏛️" desc="Leader → Workers → Synthesize" />
      </div>
    </div>
  </div>
);

const AgentNode: React.FC<{
  name: string; role: string; status: string; color: string;
}> = ({ name, role, status, color }) => (
  <div style={{ ...styles.agentNode, borderColor: color }}>
    <div style={{ ...styles.agentDot, backgroundColor: status === 'running' ? '#4caf50' : status === 'idle' ? '#94a3b8' : '#f59e0b' }} />
    <strong>{name}</strong>
    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{role}</span>
    <span style={{ fontSize: '0.75rem', color }}>{status}</span>
  </div>
);

const PatternCard: React.FC<{ name: string; icon: string; desc: string }> = ({ name, icon, desc }) => (
  <div style={styles.patternCard}>
    <span style={{ fontSize: '1.5rem' }}>{icon}</span>
    <strong>{name}</strong>
    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{desc}</span>
  </div>
);

// ── Styles ─────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: {
    fontFamily: 'system-ui, -apple-system, sans-serif',
    backgroundColor: '#0f172a',
    color: '#e2e8f0',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 24px',
    backgroundColor: '#1e293b',
    borderBottom: '1px solid #334155',
  },
  headerRight: {
    display: 'flex',
    gap: 16,
    alignItems: 'center',
  },
  statBadge: {
    padding: '4px 10px',
    backgroundColor: '#334155',
    borderRadius: 12,
    fontSize: '0.8rem',
    fontFamily: 'monospace',
  },
  tabs: {
    display: 'flex',
    gap: 4,
    padding: '8px 24px',
    backgroundColor: '#1a2332',
    borderBottom: '1px solid #334155',
  },
  tab: {
    padding: '8px 20px',
    backgroundColor: 'transparent',
    color: '#94a3b8',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: '0.9rem',
  },
  tabActive: {
    backgroundColor: '#2563eb',
    color: '#fff',
  },
  main: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
  },
  chatContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  messageList: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#94a3b8',
  },
  bubble: {
    maxWidth: '70%',
    padding: '16px',
    borderRadius: 12,
    border: '1px solid',
  },
  bubbleRole: {
    fontSize: '0.8rem',
    color: '#94a3b8',
    marginBottom: 8,
  },
  bubbleContent: {
    lineHeight: 1.6,
    whiteSpace: 'pre-wrap',
  },
  inputArea: {
    display: 'flex',
    gap: 12,
    padding: '16px 24px',
    backgroundColor: '#1e293b',
    borderTop: '1px solid #334155',
  },
  textarea: {
    flex: 1,
    padding: '10px 14px',
    backgroundColor: '#0f172a',
    color: '#e2e8f0',
    border: '1px solid #334155',
    borderRadius: 8,
    resize: 'none',
    fontFamily: 'inherit',
    fontSize: '0.95rem',
  },
  sendButton: {
    padding: '10px 24px',
    backgroundColor: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    fontWeight: 600,
  },
  toggleStepsBtn: {
    marginTop: 8,
    padding: '4px 12px',
    backgroundColor: '#334155',
    color: '#94a3b8',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: '0.8rem',
  },
  stepsContainer: {
    marginTop: 8,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  stepCard: {
    padding: '10px 14px',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    border: '1px solid #1e40af',
  },
  stepHeader: {
    fontWeight: 600,
    color: '#60a5fa',
    marginBottom: 6,
  },
  thoughtBubble: {
    padding: '6px 10px',
    backgroundColor: '#1e293b',
    borderRadius: 6,
    fontSize: '0.9rem',
    marginBottom: 6,
  },
  toolCall: {
    padding: '6px 10px',
    backgroundColor: '#1a1a2e',
    borderRadius: 6,
    fontSize: '0.85rem',
    marginBottom: 6,
  },
  toolParams: {
    margin: '4px 0 0 0',
    padding: '4px 8px',
    backgroundColor: '#0f172a',
    borderRadius: 4,
    fontSize: '0.75rem',
    overflow: 'auto',
  },
  observation: {
    padding: '6px 10px',
    backgroundColor: '#0d3320',
    borderRadius: 6,
    fontSize: '0.85rem',
  },
  timestamp: {
    fontSize: '0.7rem',
    color: '#64748b',
    marginTop: 8,
  },
  panelContainer: {
    flex: 1,
    padding: '24px',
    overflowY: 'auto',
  },
  memoryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: 16,
    marginTop: 16,
  },
  memoryCard: {
    padding: 20,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    border: '2px solid',
  },
  memoryStat: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '4px 0',
    fontSize: '0.9rem',
  },
  memoryDesc: {
    fontSize: '0.8rem',
    color: '#94a3b8',
    marginTop: 12,
    lineHeight: 1.4,
  },
  memoryChart: {
    marginTop: 24,
    padding: 20,
    backgroundColor: '#1e293b',
    borderRadius: 12,
  },
  chartPlaceholder: {
    marginTop: 12,
  },
  toolTable: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: 16,
  },
  progressBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    minWidth: 2,
  },
  agentGrid: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 20,
    marginTop: 16,
    padding: 24,
    backgroundColor: '#1e293b',
    borderRadius: 12,
  },
  agentNode: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    padding: '16px 24px',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    border: '2px solid',
    minWidth: 120,
  },
  agentDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
  },
  orchestrationInfo: {
    marginTop: 24,
  },
  patternGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: 12,
    marginTop: 12,
  },
  patternCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    padding: 16,
    backgroundColor: '#1e293b',
    borderRadius: 12,
  },
};

export default App;
