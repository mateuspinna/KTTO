import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    useNodesState,
    useEdgesState
} from 'reactflow'
import 'reactflow/dist/style.css'


const API_BASE = 'https://localhost:7076/api'

function KnowledgePage() {
    const { goalId } = useParams()
    const navigate = useNavigate()
    const [goal, setGoal] = useState(null)
    const [knowledges, setKnowledges] = useState([])
    const [loading, setLoading] = useState(true)
    const [expanded, setExpanded] = useState({})
    const [formData, setFormData] = useState({ title: '', description: '' })
    const [activeTab, setActiveTab] = useState('tree')
    const [addingToParent, setAddingToParent] = useState(null)

    const [nodes, setNodes, onNodesChange] = useNodesState([])
    const [edges, setEdges, onEdgesChange] = useEdgesState([])

    useEffect(() => {
        fetchData()
    }, [goalId])

    useEffect(() => {
        if (knowledges.length > 0 && activeTab === 'graph') {
            buildGraph(knowledges)
        }
    }, [knowledges, activeTab])

    const fetchData = async () => {
        try {
            const [goalRes, knowledgeRes] = await Promise.all([
                axios.get(`${API_BASE}/goals/${goalId}`),
                axios.get(`${API_BASE}/goals/${goalId}/knowledges`)
            ])
            setGoal(goalRes.data)
            setKnowledges(knowledgeRes.data)
        } catch (error) {
            console.error('Erro ao carregar dados:', error)
        } finally {
            setLoading(false)
        }
    }

    const buildGraph = (treeData) => {
        const newNodes = []
        const newEdges = []

        const processNode = (node, parentNodeId = null, depth = 0) => {
            const nodeId = node.id
            const isRoot = parentNodeId === null
            const isCompleted = node.isCompleted
            const hasChildren = node.children && node.children.length > 0

            newNodes.push({
                id: nodeId,
                data: {
                    label: (
                        <div style={{
                            padding: '6px 14px',
                            border: `1px solid ${isCompleted ? '#2ecc71' : isRoot ? 'rgba(255,255,255,0.5)' : 'rgba(100,180,246,0.3)'}`,
                            borderRadius: 0,
                            background: isCompleted
                                ? 'rgba(46,204,113,0.1)'
                                : isRoot
                                    ? 'rgba(255,255,255,0.05)'
                                    : 'transparent',
                            fontSize: isRoot ? '13px' : '11px',
                            color: isCompleted ? '#2ecc71' : isRoot ? '#fff' : '#90caf9',
                            fontWeight: isRoot ? 600 : 400,
                            maxWidth: '140px',
                            textAlign: 'center',
                            fontFamily: "'Courier New', monospace",
                            letterSpacing: '0.5px',
                            transition: 'all 0.3s',
                            cursor: 'default'
                        }}>
                            {node.title}
                        </div>
                    )
                },
                position: { x: 0, y: 0 },
                type: 'default',
                style: {
                    background: 'transparent',
                    border: 'none',
                    width: 'auto',
                    padding: 0
                }
            })

            if (parentNodeId) {
                newEdges.push({
                    id: `e-${parentNodeId}-${nodeId}`,
                    source: parentNodeId,
                    target: nodeId,
                    type: 'smoothstep',
                    style: {
                        stroke: node.isCompleted ? '#2ecc71' : 'rgba(100,180,246,0.3)',
                        strokeWidth: node.isCompleted ? 1.5 : 1,
                    },
                    animated: false,
                    pathOptions: { borderRadius: 0 }
                })
            }

            if (node.children) {
                node.children.forEach(child => processNode(child, nodeId, depth + 1))
            }
        }

        treeData.forEach(root => processNode(root))
        layoutTree(newNodes, newEdges)
        setNodes(newNodes)
        setEdges(newEdges)
    }

    const layoutTree = (nodes, edges) => {
        const nodeMap = {}
        nodes.forEach(n => { nodeMap[n.id] = n })

        const childrenMap = {}
        edges.forEach(e => {
            if (!childrenMap[e.source]) childrenMap[e.source] = []
            childrenMap[e.source].push(e.target)
        })

        const rootNodes = nodes.filter(n => !edges.some(e => e.target === n.id))

        const calculatePositions = (nodeId, depth, xOffset) => {
            const node = nodeMap[nodeId]
            if (!node) return { width: 0 }

            const children = childrenMap[nodeId] || []

            if (children.length === 0) {
                node.position = { x: xOffset, y: depth * 100 }
                return { width: 200 }
            }

            let totalWidth = 0
            children.forEach(childId => {
                const result = calculatePositions(childId, depth + 1, xOffset + totalWidth)
                totalWidth += result.width
            })

            const firstChild = nodeMap[children[0]]
            const lastChild = nodeMap[children[children.length - 1]]

            if (firstChild && lastChild) {
                node.position = {
                    x: (firstChild.position.x + lastChild.position.x) / 2,
                    y: depth * 100
                }
            }

            return { width: Math.max(totalWidth, 200) }
        }

        let xOffset = 0
        rootNodes.forEach(root => {
            const result = calculatePositions(root.id, 0, xOffset)
            xOffset += result.width + 50
        })
    }

    const toggleExpand = (id) => {
        setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
    }

    const toggleCompleted = async (knowledgeId) => {
        try {
            await axios.put(`${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/toggle`)
            const knowledgeRes = await axios.get(`${API_BASE}/goals/${goalId}/knowledges`)
            setKnowledges(knowledgeRes.data)
        } catch (error) {
            console.error('Erro ao alternar estado:', error)
        }
    }

    const handleAddChild = (knowledgeId = null) => {
        setAddingToParent(knowledgeId)
        setFormData({ title: '', description: '' })
    }

    const handleSubmitInline = async (parentId) => {
        if (!formData.title.trim()) return
        try {
            await axios.post(`${API_BASE}/goals/${goalId}/knowledges`, {
                title: formData.title,
                description: '',
                parentId: parentId
            })
            setAddingToParent(null)
            setFormData({ title: '', description: '' })
            if (parentId) {
                setExpanded(prev => ({ ...prev, [parentId]: true }))
            }
            fetchData()
        } catch (error) {
            console.error('Erro ao criar conhecimento:', error)
            alert(error.response?.data || 'Erro ao criar conhecimento')
        }
    }

    const handleDelete = async (knowledgeId) => {
        if (!confirm('Excluir este conhecimento? Filhos serão movidos para o nível superior.')) return
        try {
            await axios.delete(`${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}`)
            fetchData()
        } catch (error) {
            console.error('Erro ao deletar conhecimento:', error)
        }
    }

    const handleDragStart = (e, nodeId) => {
        e.dataTransfer.setData('text/plain', nodeId)
        e.dataTransfer.effectAllowed = 'move'
    }

    const handleDragOver = (e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
    }

    const handleDrop = async (e, targetNodeId) => {
        e.preventDefault()
        const draggedId = e.dataTransfer.getData('text/plain')

        if (draggedId === targetNodeId) return

        try {
            await axios.put(
                `${API_BASE}/goals/${goalId}/knowledges/${draggedId}/move`,
                { newParentId: targetNodeId }
            )
            fetchData()
            setExpanded(prev => ({ ...prev, [targetNodeId]: true }))
        } catch (error) {
            alert(error.response?.data || 'Erro ao mover conhecimento')
        }
    }

    const handleDropToRoot = async (e) => {
        e.preventDefault()
        const draggedId = e.dataTransfer.getData('text/plain')

        try {
            await axios.put(
                `${API_BASE}/goals/${goalId}/knowledges/${draggedId}/move`,
                { newParentId: null }
            )
            fetchData()
        } catch (error) {
            alert(error.response?.data || 'Erro ao mover conhecimento')
        }
    }

    const renderNode = (node, level = 0) => {
        const hasChildren = node.children && node.children.length > 0
        const isExpanded = expanded[node.id] !== false
        const isLeaf = !hasChildren
        const isAdding = addingToParent === node.id

        return (
            <div key={node.id} className="knowledge-node">
                <div
                    className="knowledge-row"
                    style={{ paddingLeft: level * 24 }}
                    draggable
                    onDragStart={(e) => handleDragStart(e, node.id)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, node.id)}
                >
                    {hasChildren ? (
                        <span
                            className="expand-icon"
                            onClick={(e) => { e.stopPropagation(); toggleExpand(node.id) }}
                        >
                            {isExpanded ? '▼' : '▶'}
                        </span>
                    ) : (
                        <span className="expand-icon leaf">•</span>
                    )}

                    {isLeaf ? (
                        <input
                            type="checkbox"
                            checked={node.isCompleted}
                            onChange={() => toggleCompleted(node.id)}
                            className="knowledge-checkbox"
                            onClick={(e) => e.stopPropagation()}
                        />
                    ) : (
                        <input
                            type="checkbox"
                            checked={node.isCompleted}
                            className="knowledge-checkbox parent-checkbox"
                            disabled
                            title="Este grupo é atualizado automaticamente"
                        />
                    )}

                    <span
                        className={`knowledge-title ${node.isCompleted && isLeaf ? 'completed' : ''}`}
                        style={{ cursor: 'pointer' }}
                        onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/goal/${goalId}/knowledge/${node.id}`)
                        }}
                        title="Abrir detalhes"
                    >
                        {node.title}
                    </span>

                    {hasChildren && (
                        <span className="children-count">
                            {countCompleted(node)}/{countTotal(node)}
                        </span>
                    )}

                    <div className="knowledge-actions">
                        <button
                            className="btn-icon"
                            onClick={(e) => { e.stopPropagation(); handleAddChild(node.id) }}
                            title="Adicionar subitem"
                        >
                            +
                        </button>
                        <button
                            className="btn-icon btn-icon-delete"
                            onClick={(e) => { e.stopPropagation(); handleDelete(node.id) }}
                            title="Excluir"
                        >
                            ×
                        </button>
                    </div>
                </div>

                {isAdding && (
                    <div className="form-inline-inline" style={{ paddingLeft: (level + 1) * 24 }}>
                        <form onSubmit={(e) => {
                            e.preventDefault()
                            handleSubmitInline(node.id)
                        }}>
                            <input
                                type="text"
                                value={formData.title}
                                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                placeholder="Novo conhecimento..."
                                required
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                        setAddingToParent(null)
                                        setFormData({ title: '', description: '' })
                                    }
                                }}
                            />
                            <button type="submit" className="btn-primary btn-sm">OK</button>
                            <button
                                type="button"
                                className="btn-secondary btn-sm"
                                onClick={() => {
                                    setAddingToParent(null)
                                    setFormData({ title: '', description: '' })
                                }}
                            >
                                ✕
                            </button>
                        </form>
                    </div>
                )}

                {hasChildren && isExpanded && (
                    <div className="knowledge-children">
                        {node.children.map(child => renderNode(child, level + 1))}
                    </div>
                )}
            </div>
        )
    }

    const countCompleted = (node) => {
        if (!node.children || node.children.length === 0) {
            return node.isCompleted ? 1 : 0
        }
        return node.children.reduce((sum, child) => sum + countCompleted(child), 0)
    }

    const countTotal = (node) => {
        if (!node.children || node.children.length === 0) return 1
        return node.children.reduce((sum, child) => sum + countTotal(child), 0)
    }

    const totalCompleted = knowledges.reduce((sum, k) => sum + countCompleted(k), 0)
    const totalItems = knowledges.reduce((sum, k) => sum + countTotal(k), 0)
    const progressPercent = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0

    if (loading) return (
        <div className="app">
            <div className="loading">Carregando...</div>
        </div>
    )

    return (
        <div className="app">
            <header className="header">
                <div className="header-content">
                    <button className="back-button" onClick={() => navigate('/')}>← Voltar</button>
                    <div>
                        <h1 className="logo">{goal?.name || 'Goal'}</h1>
                        <span className="subtitle">Conhecimentos</span>
                    </div>
                </div>
            </header>

            <div className="knowledge-container">
                <div className="tabs">
                    <button
                        className={`tab ${activeTab === 'tree' ? 'active' : ''}`}
                        onClick={() => setActiveTab('tree')}
                    >
                        📋 Lista
                    </button>
                    <button
                        className={`tab ${activeTab === 'graph' ? 'active' : ''}`}
                        onClick={() => setActiveTab('graph')}
                    >
                        🗺️ KT MAP
                    </button>
                </div>

                {activeTab === 'tree' ? (
                    <>
                        <div className="knowledge-toolbar">
                            <div className="progress-bar-container">
                                <div className="progress-info">
                                    <span>{progressPercent}% concluído</span>
                                    <span>{totalCompleted}/{totalItems} itens</span>
                                </div>
                                <div className="progress-bar">
                                    <div
                                        className="progress-fill"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="knowledge-tree-wrapper"
                            onDragOver={handleDragOver}
                            onDrop={handleDropToRoot}
                        >
                            <div className="form-inline-root">
                                <form onSubmit={(e) => {
                                    e.preventDefault()
                                    handleSubmitInline(null)
                                }}>
                                    <input
                                        type="text"
                                        value={addingToParent === null ? formData.title : ''}
                                        onChange={(e) => {
                                            setAddingToParent(null)
                                            setFormData(prev => ({ ...prev, title: e.target.value }))
                                        }}
                                        placeholder="+ Adicionar novo conhecimento..."
                                        onKeyDown={(e) => {
                                            if (e.key === 'Escape') {
                                                setFormData({ title: '', description: '' })
                                            }
                                        }}
                                    />
                                </form>
                            </div>

                            {knowledges.length === 0 && (
                                <div className="placeholder-content">
                                    <div className="placeholder-icon">📖</div>
                                    <h3>Nenhum conhecimento ainda</h3>
                                    <p>Use o campo acima para adicionar conhecimentos</p>
                                </div>
                            )}

                            {knowledges.map(node => renderNode(node))}
                        </div>
                    </>
                ) : (
                    <div className="graph-container">
                        {knowledges.length === 0 ? (
                            <div className="placeholder-content">
                                <div className="placeholder-icon">🗺️</div>
                                <h3>Nenhum conhecimento para exibir</h3>
                                <p>Adicione conhecimentos na aba "Lista" primeiro</p>
                            </div>
                        ) : (
                                <ReactFlow
                                    nodes={nodes}
                                    edges={edges}
                                    onNodesChange={onNodesChange}
                                    onEdgesChange={onEdgesChange}
                                    fitView
                                    fitViewOptions={{ padding: 0.3 }}
                                    attributionPosition="none"
                                    nodesDraggable={false}
                                    nodesConnectable={false}
                                    elementsSelectable={false}
                                    style={{ background: '#0a0a1a' }}
                                    defaultEdgeOptions={{
                                        type: 'smoothstep',
                                        pathOptions: { borderRadius: 0 }
                                    }}
                                >
                                    <Controls
                                        style={{
                                            background: 'rgba(10,10,26,0.8)',
                                            border: '1px solid rgba(100,180,246,0.15)',
                                            borderRadius: 0,
                                            color: '#90caf9'
                                        }}
                                    />
                                </ReactFlow>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default KnowledgePage