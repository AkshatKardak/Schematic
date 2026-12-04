import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import Inspector from '../components/studio/Inspector'
import LeftRail from '../components/studio/LeftRail'
import type { StudioStage } from '../components/studio/studioTypes'
import { useUIStore } from '../stores/uiStore'

const noopRegister = ((name: string) => ({
  name,
  onChange: vi.fn(),
  onBlur: vi.fn(),
  ref: vi.fn(),
})) as any

const makeWatch = (stages: StudioStage[]) =>
  ((name?: string) => {
    if (name === 'stages') return stages
    return undefined
  }) as any

describe('Inspector Conduits Node-ID Resolution', () => {
  it('resolves node-keyed inbound and outbound conduits for a selected stage', () => {
    const stages: StudioStage[] = [
      {
        id: 'stage-uuid-1',
        node_id: 'gateway',
        focus_node_ids: ['gateway'],
        title: 'Entry & Access Check',
        description: 'Traffic passes through gateway first.',
        color: '#4CB8C4',
      },
      {
        id: 'stage-uuid-2',
        node_id: 'core',
        focus_node_ids: ['core'],
        title: 'Main Service',
        description: 'Handles requests.',
        color: '#A67C3D',
      },
    ]

    const nodes = [
      { id: 'client', label: 'Browser Client', node_type: 'client' },
      { id: 'gateway', label: 'API Gateway', node_type: 'gateway' },
      { id: 'core', label: 'Order Service', node_type: 'service' },
    ]

    const connections = [
      { from: 'client', to: 'gateway', protocol: 'HTTPS' },
      { from: 'gateway', to: 'core', protocol: 'gRPC' },
    ]

    const onAddConnection = vi.fn()

    render(
      <Inspector
        selectedStageIdx={0}
        stages={stages}
        nodes={nodes}
        onDeselect={vi.fn()}
        onSelectStage={vi.fn()}
        connections={connections}
        onAddConnection={onAddConnection}
        onRemoveConnection={vi.fn()}
        selectedTemplate="linear_pipeline"
        onAutoDescribe={vi.fn()}
        uploadingAudioIdx={null}
        onAudioUpload={vi.fn()}
        register={noopRegister}
        setValue={vi.fn()}
        watch={makeWatch(stages)}
      />
    )

    expect(screen.getByText('Conduits (2)')).toBeTruthy()
    expect(screen.queryByText('No outbound conduits')).toBeNull()
    expect(screen.getByText(/→\s*Order Service/)).toBeTruthy()

    // Connect To Node dropdown uses node labels as option text and node IDs as option values
    const targetSelect = screen.getByLabelText('Connect To Node') as HTMLSelectElement
    expect(targetSelect.getAttribute('title')).toBeTruthy()
    const coreOption = Array.from(targetSelect.options).find((o) => o.value === 'core')
    expect(coreOption).toBeDefined()
    expect(coreOption?.textContent).toBe('Order Service')
    expect(coreOption?.getAttribute('title')).toBe('Order Service')

    fireEvent.change(targetSelect, { target: { value: 'core' } })
    fireEvent.click(screen.getByRole('button', { name: /\+ Add Route/i }))
    expect(onAddConnection).toHaveBeenCalledWith('gateway', 'core', 'HTTPS')
  })

  it('keeps legacy stage-keyed scenes working as fallback', () => {
    const stages: StudioStage[] = [
      {
        title: 'API Gateway Ingress',
        description: 'Ingress',
        color: '#4CB8C4',
      },
      {
        title: 'Kafka Message Broker',
        description: 'Queue',
        color: '#A67C3D',
      },
    ]

    render(
      <Inspector
        selectedStageIdx={0}
        stages={stages}
        onDeselect={vi.fn()}
        onSelectStage={vi.fn()}
        connections={[{ from: 'API Gateway Ingress', to: 'Kafka Message Broker', protocol: 'gRPC' }]}
        onAddConnection={vi.fn()}
        onRemoveConnection={vi.fn()}
        selectedTemplate="linear_pipeline"
        onAutoDescribe={vi.fn()}
        uploadingAudioIdx={null}
        onAudioUpload={vi.fn()}
        register={noopRegister}
        setValue={vi.fn()}
        watch={makeWatch(stages)}
      />
    )

    expect(screen.getByText('Conduits (1)')).toBeTruthy()
    expect(screen.queryByText('No outbound conduits')).toBeNull()
  })

  it('uses plain-language Component Type / Protocol labels and keeps LeftRail free of jargon', () => {
    const stages: StudioStage[] = [
      {
        id: 'stg-1',
        title: '1. Entry & Check',
        description: 'Requests from public customers enter through Web Entry Gate first.',
        color: '#4CB8C4',
      },
      {
        id: 'stg-2',
        title: '2. Main Features',
        description: 'Main App Server handles sign-in & accounts.',
        color: '#A67C3D',
      },
    ]

    render(
      <Inspector
        selectedStageIdx={0}
        stages={stages}
        onDeselect={vi.fn()}
        onSelectStage={vi.fn()}
        connections={[]}
        onAddConnection={vi.fn()}
        onRemoveConnection={vi.fn()}
        selectedTemplate="linear_pipeline"
        onAutoDescribe={vi.fn()}
        uploadingAudioIdx={null}
        onAudioUpload={vi.fn()}
        register={noopRegister}
        setValue={vi.fn()}
        watch={makeWatch(stages)}
      />
    )

    expect(screen.getByText('Highlight Color')).toBeTruthy()
    expect(screen.queryByText('Component Type')).toBeNull()
    expect(screen.queryByText('Architectural Archetype')).toBeNull()
    expect(screen.queryByText('Protocol / Status Tone')).toBeNull()

    // Toggle Expert view ON -> Component Type and Protocol controls become available
    act(() => {
      useUIStore.setState({ expertView: true })
    })
    expect(screen.getByText('Component Type')).toBeTruthy()
    expect(screen.getByText('Protocol')).toBeTruthy()
    act(() => {
      useUIStore.setState({ expertView: false })
    })

    const { container } = render(
      <LeftRail
        fields={stages.map((s, i) => ({ id: s.id || `f-${i}` }))}
        stages={stages}
        activeIdx={0}
        onSelectStage={vi.fn()}
        onAddStage={vi.fn()}
        onDuplicateStage={vi.fn()}
        onDeleteStage={vi.fn()}
        onAutoDescribe={vi.fn()}
        oneBoxPrompt=""
        setOneBoxPrompt={vi.fn()}
        oneBoxMode="prompt"
        setOneBoxMode={vi.fn()}
        isOneBoxGenerating={false}
        onOneBoxGenerate={vi.fn()}
        register={noopRegister}
        watch={makeWatch(stages)}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
      />
    )

    const bannedJargon = /\b(CORS|gRPC|AST|p99|DLQ|CQRS|TLS|betweenness|GBDT)\b/i
    const visibleText = container.textContent || ''
    const inputValues = Array.from(container.querySelectorAll('input, textarea'))
      .map((el) => (el as HTMLInputElement | HTMLTextAreaElement).value || el.getAttribute('placeholder') || '')
      .join(' ')
    expect(bannedJargon.test(`${visibleText} ${inputValues}`)).toBe(false)
  })
})
