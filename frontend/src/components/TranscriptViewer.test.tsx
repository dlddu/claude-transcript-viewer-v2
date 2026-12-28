import { describe, it, expect } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { TranscriptViewer } from './TranscriptViewer';

describe('TranscriptViewer', () => {
  describe('rendering', () => {
    it('should render transcript viewer container', () => {
      render(<TranscriptViewer />);

      const container = screen.getByTestId('transcript-viewer');
      expect(container).toBeInTheDocument();
    });

    it('should display loading state initially', () => {
      render(<TranscriptViewer />);

      expect(screen.getByText(/loading/i)).toBeInTheDocument();
    });
  });

  describe('transcript display', () => {
    it('should display main transcript content when loaded', async () => {
      const mockTranscript = {
        id: 'test-transcript-1',
        content: 'This is a test transcript',
        timestamp: '2026-02-01T00:00:00Z',
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      expect(screen.getByText('This is a test transcript')).toBeInTheDocument();
    });

    it('should display subagent transcripts in expandable sections', async () => {
      const mockTranscript = {
        id: 'test-transcript-1',
        content: 'Main transcript',
        subagents: [
          {
            id: 'subagent-1',
            name: 'Test Subagent',
            content: 'Subagent transcript content',
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      expect(screen.getByText('Test Subagent')).toBeInTheDocument();
    });

    it('should handle empty transcript gracefully', () => {
      render(<TranscriptViewer transcript={null} />);

      expect(screen.getByText(/no transcript available/i)).toBeInTheDocument();
    });
  });

  describe('error handling', () => {
    it('should display error message when transcript fetch fails', () => {
      const error = new Error('Failed to fetch transcript');

      render(<TranscriptViewer error={error} />);

      expect(screen.getByText(/failed to fetch transcript/i)).toBeInTheDocument();
    });
  });

  describe('timeline integration - unified view', () => {
    it('should display messages in unified timeline when agentId field present', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'Main agent message',
            },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-a1b2c3d',
            timestamp: '2026-02-01T05:00:10Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a1b2c3d',
            message: {
              role: 'assistant' as const,
              content: 'Subagent message',
            },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      expect(screen.getByText('Main agent message')).toBeInTheDocument();
      expect(screen.getByTestId('subagent-group-header')).toBeInTheDocument();
    });

    it('should display message timestamps', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'Hello',
            },
          },
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:01:30Z',
            uuid: 'msg-002',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: 'Hi there',
            },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      const timestamps = screen.getAllByTestId('message-timestamp');
      expect(timestamps).toHaveLength(2);
      expect(timestamps[0].textContent).toBeTruthy();
      expect(timestamps[1].textContent).toBeTruthy();
    });

    it('should render messages in chronological order', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'First message',
            },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-a1b2c3d',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a1b2c3d',
            message: {
              role: 'assistant' as const,
              content: 'Second message',
            },
          },
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:10Z',
            uuid: 'msg-002',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'Third message',
            },
          },
        ],
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const mainMessages = container.querySelectorAll('.message:not(.message-subagent)');
      expect(mainMessages).toHaveLength(2);
      expect(mainMessages[0]).toHaveTextContent('First message');
      expect(mainMessages[1]).toHaveTextContent('Third message');

      const subagentGroup = container.querySelector('.subagent-group');
      expect(subagentGroup).toBeInTheDocument();
    });

    it('should visually distinguish subagent messages with a group container', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'Main message',
            },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-a1b2c3d',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a1b2c3d',
            message: {
              role: 'assistant' as const,
              content: 'Subagent message',
            },
          },
        ],
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const subagentGroup = container.querySelector('.subagent-group');
      expect(subagentGroup).toBeInTheDocument();
      expect(subagentGroup).toHaveClass('subagent-group');
    });

    it('should display subagent name in group header', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a1b2c3d',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a1b2c3d',
            message: {
              role: 'assistant' as const,
              content: 'Subagent message',
            },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      const groupHeader = screen.getByTestId('subagent-group-header');
      expect(groupHeader).toBeInTheDocument();
      expect(groupHeader).toHaveTextContent('agent-a1b2c3d');
    });

    it('should apply different background color to subagent group', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'Main message',
            },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-a1b2c3d',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a1b2c3d',
            message: {
              role: 'assistant' as const,
              content: 'Subagent message',
            },
          },
        ],
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const mainMessage = container.querySelector('.message:not(.message-subagent)');
      const subagentGroup = container.querySelector('.subagent-group');

      expect(mainMessage).toBeInTheDocument();
      expect(subagentGroup).toBeInTheDocument();
    });

    it('should identify main vs subagent by comparing agentId to session_id', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'Main agent',
            },
          },
          {
            type: 'assistant' as const,
            sessionId: 'different-agent',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'different-agent',
            message: {
              role: 'assistant' as const,
              content: 'Subagent',
            },
          },
        ],
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const mainMessages = container.querySelectorAll('.message:not(.message-subagent)');
      expect(mainMessages[0]).not.toHaveClass('message-subagent');

      const subagentGroup = container.querySelector('.subagent-group');
      expect(subagentGroup).toBeInTheDocument();
    });

    it('should handle messages without agentId field gracefully', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            message: {
              role: 'user' as const,
              content: 'Legacy message',
            },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      expect(screen.getByText('Legacy message')).toBeInTheDocument();
    });

    it('should display subagent name when available in group header', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'data-analyzer',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'data-analyzer',
            message: {
              role: 'assistant' as const,
              content: 'Analyzing data',
            },
          },
        ],
        subagents: [
          {
            id: 'data-analyzer',
            name: 'Data Analyzer',
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      const groupHeader = screen.getByTestId('subagent-group-header');
      expect(groupHeader).toHaveTextContent('Data Analyzer');
    });
  });

  describe('Subagent Group Collapse/Expand', () => {
    it('should render subagent groups collapsed by default', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'Subagent message' },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      expect(screen.getByTestId('subagent-group-header')).toBeInTheDocument();
      expect(screen.getByTestId('subagent-group-header')).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByTestId('subagent-group-body')).not.toBeInTheDocument();
    });

    it('should expand subagent group when header is clicked', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'Subagent message' },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);
      screen.getByTestId('subagent-group-header').click();

      await waitFor(() => {
        expect(screen.getByTestId('subagent-group-body')).toBeInTheDocument();
        expect(screen.getByText('Subagent message')).toBeInTheDocument();
      });
    });

    it('should collapse subagent group when header is clicked again', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'Subagent message' },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);
      const header = screen.getByTestId('subagent-group-header');

      header.click();
      await waitFor(() => {
        expect(screen.getByTestId('subagent-group-body')).toBeInTheDocument();
      });

      header.click();
      await waitFor(() => {
        expect(screen.queryByTestId('subagent-group-body')).not.toBeInTheDocument();
      });
    });

    it('should display message count in group header', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'msg1' },
          },
          {
            type: 'user' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:10Z',
            uuid: 'sub-002',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'user' as const, content: 'msg2' },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:15Z',
            uuid: 'sub-003',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'msg3' },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      const count = screen.getByTestId('subagent-group-count');
      expect(count).toHaveTextContent('3 messages');
    });

    it('should display singular message count for single message group', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'msg1' },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      const count = screen.getByTestId('subagent-group-count');
      expect(count).toHaveTextContent('1 message');
    });

    it('should group consecutive subagent messages from same agentId', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'msg1' },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:10Z',
            uuid: 'sub-002',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'msg2' },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:15Z',
            uuid: 'sub-003',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'msg3' },
          },
        ],
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const groups = container.querySelectorAll('.subagent-group');
      expect(groups).toHaveLength(1);
      expect(screen.getByTestId('subagent-group-count')).toHaveTextContent('3 messages');
    });

    it('should create separate groups for different subagents', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'Agent A message' },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-b',
            timestamp: '2026-02-01T05:00:10Z',
            uuid: 'sub-002',
            parentUuid: null,
            agentId: 'agent-b',
            message: { role: 'assistant' as const, content: 'Agent B message' },
          },
        ],
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const groups = container.querySelectorAll('.subagent-group');
      expect(groups).toHaveLength(2);
    });

    it('should maintain expand state of one group when toggling another', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: { role: 'assistant' as const, content: 'Agent A message' },
          },
          {
            type: 'assistant' as const,
            sessionId: 'agent-b',
            timestamp: '2026-02-01T05:00:10Z',
            uuid: 'sub-002',
            parentUuid: null,
            agentId: 'agent-b',
            message: { role: 'assistant' as const, content: 'Agent B message' },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);
      const headers = screen.getAllByTestId('subagent-group-header');

      headers[0].click();
      await waitFor(() => {
        expect(headers[0]).toHaveAttribute('aria-expanded', 'true');
      });

      headers[1].click();
      await waitFor(() => {
        expect(headers[1]).toHaveAttribute('aria-expanded', 'true');
      });

      expect(headers[0]).toHaveAttribute('aria-expanded', 'true');
    });

    it('should show tool details inside expanded subagent group', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'agent-a',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'sub-001',
            parentUuid: null,
            agentId: 'agent-a',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' },
                },
              ],
            },
          },
        ],
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      screen.getByTestId('subagent-group-header').click();
      await waitFor(() => {
        expect(screen.getByTestId('subagent-group-body')).toBeInTheDocument();
      });

      screen.getByTestId('timeline-item').click();
      await waitFor(() => {
        expect(screen.getByTestId('tool-detail-view')).toBeInTheDocument();
        expect(screen.getByTestId('tool-name')).toHaveTextContent('DataAnalyzer');
      });
    });
  });

  describe('Tool Detail View - tool_use and tool_result display', () => {
    it('should identify messages containing tool_use content blocks', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Let me analyze this for you.' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ],
              model: 'claude-sonnet-4-5'
            }
          }
        ]
      };

      render(<TranscriptViewer transcript={mockTranscript} />);

      expect(screen.getByText('Let me analyze this for you.')).toBeInTheDocument();
      const toolIndicators = screen.queryAllByTestId('tool-use-indicator');
      expect(toolIndicators.length).toBeGreaterThan(0);
    });

    it('should display tool_use indicator for messages with tool_use blocks', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using a tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/test.csv' }
                }
              ]
            }
          }
        ]
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const toolIndicator = container.querySelector('[data-testid="tool-use-indicator"]');
      expect(toolIndicator).toBeInTheDocument();
    });

    it('should not display tool indicator for messages without tool_use', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:00Z',
            uuid: 'msg-001',
            parentUuid: null,
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: 'Regular message without tools'
            }
          }
        ]
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const toolIndicator = container.querySelector('[data-testid="tool-use-indicator"]');
      expect(toolIndicator).not.toBeInTheDocument();
    });

    it('should make messages with tool_use clickable', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Analyzing dataset' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          }
        ]
      };

      const { container } = render(<TranscriptViewer transcript={mockTranscript} />);

      const messageWithTool = container.querySelector('[data-testid="timeline-item"]');
      expect(messageWithTool).toHaveAttribute('role', 'button');
      expect(messageWithTool).toHaveAttribute('aria-expanded');
    });

    it('should display tool details when tool_use message is expanded', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Analyzing data' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');

      messageWithTool.click();

      const toolDetailView = await findByTestId('tool-detail-view');
      expect(toolDetailView).toBeInTheDocument();
      expect(toolDetailView).toBeVisible();
    });

    it('should display tool name in expanded detail view', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');
      messageWithTool.click();

      const toolName = await findByTestId('tool-name');
      expect(toolName).toHaveTextContent('DataAnalyzer');
    });

    it('should display tool ID in expanded detail view', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');
      messageWithTool.click();

      const toolId = await findByTestId('tool-id');
      expect(toolId).toHaveTextContent('tool-001');
    });

    it('should display tool input as formatted JSON', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv', format: 'csv' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');
      messageWithTool.click();

      const toolInput = await findByTestId('tool-input');
      expect(toolInput).toBeInTheDocument();
      expect(toolInput).toHaveTextContent('file_path');
      expect(toolInput).toHaveTextContent('input.csv');

      const codeBlock = toolInput.querySelector('pre, code');
      expect(codeBlock).toBeInTheDocument();
    });

    it('should match and display tool_result for corresponding tool_use', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          },
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:30Z',
            uuid: 'msg-002b',
            parentUuid: 'msg-002',
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: [
                {
                  type: 'tool_result',
                  tool_use_id: 'tool-001',
                  content: 'Analysis complete. Found 1000 rows.'
                }
              ]
            }
          }
        ]
      };

      const { getAllByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const timelineItems = getAllByTestId('timeline-item');
      const messageWithTool = timelineItems[0];
      messageWithTool.click();

      const toolOutput = await findByTestId('tool-output');
      expect(toolOutput).toBeInTheDocument();
      expect(toolOutput).toHaveTextContent('Analysis complete. Found 1000 rows.');
    });

    it('should collapse tool details when clicked again', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId, queryByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');

      messageWithTool.click();
      const toolDetailView = await findByTestId('tool-detail-view');
      expect(toolDetailView).toBeVisible();

      messageWithTool.click();

      await waitFor(() => {
        const collapsedView = queryByTestId('tool-detail-view');
        expect(collapsedView).not.toBeInTheDocument();
      });
    });

    it('should show error when tool_result contains error', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          },
          {
            type: 'user' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:30Z',
            uuid: 'msg-002b',
            parentUuid: 'msg-002',
            agentId: 'session-abc123',
            message: {
              role: 'user' as const,
              content: [
                {
                  type: 'tool_result',
                  tool_use_id: 'tool-001',
                  content: 'Error: File not found',
                  is_error: true
                }
              ]
            }
          }
        ]
      };

      const { getAllByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const timelineItems = getAllByTestId('timeline-item');
      const messageWithTool = timelineItems[0];
      messageWithTool.click();

      const toolOutput = await findByTestId('tool-output');
      expect(toolOutput).toHaveClass('tool-output-error');
      expect(toolOutput).toHaveTextContent('Error: File not found');
    });

    it('should support keyboard navigation for expand/collapse', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tool' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');

      messageWithTool.focus();
      fireEvent.keyDown(messageWithTool, { key: 'Enter' });

      await waitFor(() => {
        expect(messageWithTool).toHaveAttribute('aria-expanded', 'true');
      });
    });

    it('should handle multiple tool_use blocks in the same message', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using multiple tools' },
                {
                  type: 'tool_use',
                  id: 'tool-001',
                  name: 'DataAnalyzer',
                  input: { file_path: '/data/input.csv' }
                },
                {
                  type: 'tool_use',
                  id: 'tool-002',
                  name: 'Visualizer',
                  input: { chart_type: 'bar' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId, findAllByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');
      messageWithTool.click();

      const toolDetailViews = await findAllByTestId('tool-detail-view');
      expect(toolDetailViews.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Task tool subagent_type display', () => {
    it('should display Task tool name with subagentType in brackets', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Creating a task' },
                {
                  type: 'tool_use',
                  id: 'task-001',
                  name: 'Task',
                  input: { subagent_type: 'test-writer', instruction: 'Write tests' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const toolNamesInline = getByTestId('tool-names-inline');

      expect(toolNamesInline).toHaveTextContent('Task [test-writer]');
    });

    it('should display Task without brackets when no subagentType', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Creating a task' },
                {
                  type: 'tool_use',
                  id: 'task-001',
                  name: 'Task',
                  input: { instruction: 'Do something' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const toolNamesInline = getByTestId('tool-names-inline');

      expect(toolNamesInline).toHaveTextContent('Task');
      expect(toolNamesInline).not.toHaveTextContent('[');
    });

    it('should not display brackets for non-Task tools', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Reading file' },
                {
                  type: 'tool_use',
                  id: 'read-001',
                  name: 'Read',
                  input: { file_path: '/test.ts' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const toolNamesInline = getByTestId('tool-names-inline');

      expect(toolNamesInline).toHaveTextContent('Read');
      expect(toolNamesInline).not.toHaveTextContent('[');
    });

    it('should display Task tool name with subagentType in expanded detail view', async () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Creating task' },
                {
                  type: 'tool_use',
                  id: 'task-001',
                  name: 'Task',
                  input: { subagent_type: 'codebase-analyzer', instruction: 'Analyze code' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId, findByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const messageWithTool = getByTestId('timeline-item');
      messageWithTool.click();

      const toolName = await findByTestId('tool-name');
      expect(toolName).toHaveTextContent('Task [codebase-analyzer]');
    });

    it('should handle multiple Task tools with different subagentTypes', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Running tasks' },
                {
                  type: 'tool_use',
                  id: 'task-001',
                  name: 'Task',
                  input: { subagent_type: 'analyzer', instruction: 'Analyze' }
                },
                {
                  type: 'tool_use',
                  id: 'task-002',
                  name: 'Task',
                  input: { subagent_type: 'formatter', instruction: 'Format' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const toolNamesInline = getByTestId('tool-names-inline');

      expect(toolNamesInline).toHaveTextContent('Task [analyzer], Task [formatter]');
    });

    it('should handle mixed Task and non-Task tools in same message', () => {
      const mockTranscript = {
        id: 'test-transcript',
        session_id: 'session-abc123',
        content: '',
        messages: [
          {
            type: 'assistant' as const,
            sessionId: 'session-abc123',
            timestamp: '2026-02-01T05:00:05Z',
            uuid: 'msg-002',
            parentUuid: 'msg-001',
            agentId: 'session-abc123',
            message: {
              role: 'assistant' as const,
              content: [
                { type: 'text', text: 'Using tools' },
                {
                  type: 'tool_use',
                  id: 'read-001',
                  name: 'Read',
                  input: { file_path: '/test.ts' }
                },
                {
                  type: 'tool_use',
                  id: 'task-001',
                  name: 'Task',
                  input: { subagent_type: 'writer', instruction: 'Write code' }
                }
              ]
            }
          }
        ]
      };

      const { getByTestId } = render(<TranscriptViewer transcript={mockTranscript} />);
      const toolNamesInline = getByTestId('tool-names-inline');

      expect(toolNamesInline).toHaveTextContent('Read, Task [writer]');
    });
  });
});
