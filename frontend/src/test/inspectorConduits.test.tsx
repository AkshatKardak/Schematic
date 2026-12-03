import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Inspector from '../components/studio/Inspector'
import type { StudioStage } from '../components/studio/studioTypes'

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
    const coreOption = Array.from(targetSelect.options).find((o) => o.value === 'core')
    expect(coreOption).toBeDefined()
    expect(coreOption?.textContent).toBe('Order Service')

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
})
