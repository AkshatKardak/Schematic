import { api } from './api'

export interface PluginManifest {
  name: string
  plugin_id: string
  version: string
  description: string
  author?: string
  node_types: string[]
  api_endpoints: string[]
  ui_components: string[]
  enabled: boolean
  icon?: string
  accent_color?: string
}

export async function fetchPlugins(): Promise<PluginManifest[]> {
  try {
    const res = await api.get<PluginManifest[]>('/plugins')
    return res.data
  } catch {
    // Fallback default plugins if backend offline
    return [
      {
        name: 'Weather Telemetry Node',
        plugin_id: 'weather-node',
        version: '1.1.0',
        description: 'Stream live environmental atmospheric sensors, temperature, and pressure onto 3D stages.',
        node_types: ['weather_sensor', 'atmospheric_station'],
        api_endpoints: ['/api/v1/plugins/weather/data'],
        ui_components: ['WeatherNodeWidget'],
        enabled: true,
        icon: 'cloud-sun',
        accent_color: '#4CB8C4',
      },
      {
        name: 'GitHub Commit Activity',
        plugin_id: 'github-metrics',
        version: '1.0.4',
        description: 'Visualize real-time pull request velocity and commit pipelines in 3D topography.',
        node_types: ['github_repository', 'ci_cd_runner'],
        api_endpoints: ['/api/v1/plugins/github/events'],
        ui_components: ['GitHubCommitStream'],
        enabled: true,
        icon: 'git-branch',
        accent_color: '#A67C3D',
      },
      {
        name: 'Crypto Price Oracle',
        plugin_id: 'crypto-pricing',
        version: '2.0.0',
        description: 'Connect decentralized oracle feeds for Bitcoin, Ethereum, and Solana tick rates.',
        node_types: ['oracle_feed', 'liquidity_pool'],
        api_endpoints: ['/api/v1/plugins/crypto/ticks'],
        ui_components: ['CryptoTickCard'],
        enabled: false,
        icon: 'coins',
        accent_color: '#C99A52',
      },
    ]
  }
}

export async function togglePluginStatus(pluginId: string, enable: boolean): Promise<PluginManifest> {
  const action = enable ? 'enable' : 'disable'
  const res = await api.post<PluginManifest>(`/plugins/${pluginId}/${action}`)
  return res.data
}
