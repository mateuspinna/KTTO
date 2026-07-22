import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'

const API_BASE = 'https://localhost:7076/api'

const SECTIONS = [
    { type: 0, title: 'Técnico-Conceitual', subtitle: 'Brain Dumps', icon: '🧠', color: '#3498db' },
    { type: 1, title: 'Procedural-Normativo', subtitle: 'Questões', icon: '❓', color: '#e74c3c' },
    { type: 2, title: 'Materiais', subtitle: 'Referências', icon: '📚', color: '#2ecc71' },
    { type: 3, title: 'Estratégico-Sistêmico', subtitle: 'Em breve', icon: '🔮', color: '#9b59b6' }
]

function ContentPage() {
    const { goalId, knowledgeId } = useParams()
    const navigate = useNavigate()
    const [goal, setGoal] = useState(null)
    const [knowledge, setKnowledge] = useState(null)
    const [contents, setContents] = useState([])
    const [loading, setLoading] = useState(true)
    const [activeSection, setActiveSection] = useState(0)
    const [showForm, setShowForm] = useState(false)
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        category: '',
        link: '',
        materialType: ''
    })
    const [editingId, setEditingId] = useState(null)
    const [selectedDumpId, setSelectedDumpId] = useState(null)
    const [selectedCategory, setSelectedCategory] = useState(null)
    const [questions, setQuestions] = useState([])
    const [questionContentId, setQuestionContentId] = useState(null)
    const [questionForm, setQuestionForm] = useState({
        statement: '',
        explanation: '',
        discipline: '',
        topic: '',
        difficulty: 1,
        alternatives: [
            { label: 'A', text: '', isCorrect: false, explanation: '' },
            { label: 'B', text: '', isCorrect: false, explanation: '' }
        ]
    })

    useEffect(() => {
        fetchData()
    }, [goalId, knowledgeId])

    const fetchData = async () => {
        try {
            const [goalRes, knowledgeRes, contentsRes] = await Promise.all([
                axios.get(`${API_BASE}/goals/${goalId}`),
                axios.get(`${API_BASE}/goals/${goalId}/knowledges`),
                axios.get(`${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents`)
            ])
            setGoal(goalRes.data)
            const findKnowledge = (nodes) => {
                for (const node of nodes) {
                    if (node.id === knowledgeId) return node
                    if (node.children) {
                        const found = findKnowledge(node.children)
                        if (found) return found
                    }
                }
                return null
            }
            setKnowledge(findKnowledge(knowledgeRes.data))
            setContents(contentsRes.data)

            let qContent = contentsRes.data.find(c => c.type === 1)
            if (!qContent) {
                await axios.post(
                    `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents`,
                    { title: 'Questões', type: 1, content: '' }
                )
                const refreshed = await axios.get(`${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents`)
                setContents(refreshed.data)
                qContent = refreshed.data.find(c => c.type === 1)
            }

            if (qContent) {
                setQuestionContentId(qContent.id)
                const questionsRes = await axios.get(
                    `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents/${qContent.id}/questions`
                )
                setQuestions(questionsRes.data)
            }
        } catch (error) {
            console.error('Erro ao carregar dados:', error)
        } finally {
            setLoading(false)
        }
    }

    const getOrCreateQuestionContent = async () => {
        const existing = contents.find(c => c.type === 1)
        if (existing) return existing.id

        await axios.post(
            `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents`,
            { title: 'Questões', type: 1, content: '' }
        )
        const contentsRes = await axios.get(`${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents`)
        setContents(contentsRes.data)
        const created = contentsRes.data.find(c => c.type === 1)
        return created?.id
    }

    const getYouTubeId = (url) => {
        if (!url) return null
        const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s]+)/)
        return match ? match[1] : null
    }

    const brainDumps = contents
        .filter(c => c.type === 0)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    const categories = [...new Set(brainDumps.map(d => d.category).filter(Boolean))]

    const filteredContents = contents.filter(c => c.type === activeSection)

    const filteredBrainDumps = selectedCategory
        ? brainDumps.filter(d => d.category === selectedCategory)
        : brainDumps

    const lastBrainDump = filteredBrainDumps.length > 0
        ? filteredBrainDumps[filteredBrainDumps.length - 1]
        : null

    const displayedDump = selectedDumpId
        ? brainDumps.find(d => d.id === selectedDumpId)
        : lastBrainDump

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const payload = {
                title: formData.title,
                content: formData.content,
                type: activeSection,
                category: formData.category || null,
                link: formData.link || null,
                materialType: formData.materialType ? parseInt(formData.materialType) : null
            }

            if (editingId) {
                await axios.put(
                    `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents/${editingId}`,
                    payload
                )
            } else {
                await axios.post(
                    `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents`,
                    payload
                )
            }
            setShowForm(false)
            setEditingId(null)
            setFormData({ title: '', content: '', category: '', link: '', materialType: '' })
            fetchData()
        } catch (error) {
            console.error('Erro ao salvar:', error)
        }
    }

    const handleEdit = (item) => {
        setFormData({
            title: item.title,
            content: item.content || '',
            category: item.category || '',
            link: item.link || '',
            materialType: item.materialType?.toString() || ''
        })
        setEditingId(item.id)
        setShowForm(true)
    }

    const handleDelete = async (id) => {
        if (!confirm('Excluir este item?')) return
        try {
            await axios.delete(`${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents/${id}`)
            if (selectedDumpId === id) setSelectedDumpId(null)
            fetchData()
        } catch (error) {
            console.error('Erro ao excluir:', error)
        }
    }

    const handleQuestionSubmit = async (e) => {
        e.preventDefault()
        try {
            let contentId = questionContentId
            if (!contentId) {
                contentId = await getOrCreateQuestionContent()
                setQuestionContentId(contentId)
            }

            if (!contentId) {
                alert('Erro ao criar container de questões')
                return
            }

            if (editingId) {
                await axios.put(
                    `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents/${contentId}/questions/${editingId}`,
                    questionForm
                )
            } else {
                await axios.post(
                    `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents/${contentId}/questions`,
                    questionForm
                )
            }
            setShowForm(false)
            setEditingId(null)
            fetchData()
        } catch (error) {
            console.error('Erro ao salvar questão:', error)
            alert(error.response?.data || 'Erro ao salvar questão')
        }
    }

    const handleQuestionDelete = async (id) => {
        if (!questionContentId) {
            alert('Erro: ID do conteúdo não encontrado')
            return
        }
        if (!confirm('Excluir esta questão?')) return
        try {
            await axios.delete(
                `${API_BASE}/goals/${goalId}/knowledges/${knowledgeId}/contents/${questionContentId}/questions/${id}`
            )
            fetchData()
        } catch (error) {
            console.error('Erro ao excluir questão:', error)
            alert(error.response?.data || 'Erro ao excluir')
        }
    }

    if (loading) return (
        <div className="app">
            <div className="loading">Carregando...</div>
        </div>
    )

    return (
        <div className="app">
            <header className="header">
                <div className="header-content">
                    <button className="back-button" onClick={() => navigate(`/goal/${goalId}`)}>← Voltar</button>
                    <div>
                        <h1 className="logo">{knowledge?.title || 'Conhecimento'}</h1>
                        <span className="subtitle">{goal?.name}</span>
                    </div>
                </div>
            </header>

            <div className="content-container">
                <div className="content-sections">
                    {SECTIONS.map(section => (
                        <button
                            key={section.type}
                            className={`section-tab ${activeSection === section.type ? 'active' : ''}`}
                            onClick={() => {
                                setActiveSection(section.type)
                                setShowForm(false)
                                setEditingId(null)
                            }}
                            style={{
                                borderBottomColor: activeSection === section.type ? section.color : 'transparent'
                            }}
                        >
                            <span className="section-icon">{section.icon}</span>
                            <div className="section-info">
                                <span className="section-title">{section.title}</span>
                                <span className="section-subtitle">{section.subtitle}</span>
                            </div>
                        </button>
                    ))}
                </div>

                <div className="content-main">
                    {/* Brain Dumps */}
                    {activeSection === 0 ? (
                        <>
                            <div className="content-header">
                                <h2>Brain Dumps</h2>
                                <button
                                    className="btn-primary"
                                    onClick={() => {
                                        setEditingId(null)
                                        setFormData({ title: '', content: '', category: '', link: '', materialType: '' })
                                        setShowForm(!showForm)
                                    }}
                                >
                                    {showForm ? 'Cancelar' : '+ Novo Brain Dump'}
                                </button>
                            </div>

                            {showForm && (
                                <form className="content-form" onSubmit={handleSubmit}>
                                    <input
                                        type="text"
                                        value={formData.category}
                                        onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                                        placeholder="Categoria (ex: Texto Narrativo) - opcional"
                                    />
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                        placeholder="Título do Brain Dump"
                                        required
                                        autoFocus
                                    />
                                    <textarea
                                        value={formData.content}
                                        onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                                        placeholder="Despeje aqui tudo que você sabe sobre o tema..."
                                        rows={8}
                                    />
                                    <div className="form-buttons">
                                        <button type="submit" className="btn-primary">Salvar Brain Dump</button>
                                        <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancelar</button>
                                    </div>
                                </form>
                            )}

                            {brainDumps.length === 0 ? (
                                <div className="placeholder-content">
                                    <div className="placeholder-icon">🧠</div>
                                    <h3>Nenhum Brain Dump ainda</h3>
                                    <p>Faça seu primeiro Brain Dump para começar a acompanhar sua evolução</p>
                                </div>
                            ) : (
                                <>
                                    {categories.length > 0 && (
                                        <div className="category-filter">
                                            <button
                                                className={`category-chip ${selectedCategory === null ? 'active' : ''}`}
                                                onClick={() => { setSelectedCategory(null); setSelectedDumpId(null) }}
                                            >
                                                Todas
                                            </button>
                                            {categories.map(cat => (
                                                <button
                                                    key={cat}
                                                    className={`category-chip ${selectedCategory === cat ? 'active' : ''}`}
                                                    onClick={() => { setSelectedCategory(cat); setSelectedDumpId(null) }}
                                                >
                                                    {cat}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {displayedDump && (
                                        <div className="brain-dump-featured">
                                            <div className="brain-dump-featured-header">
                                                <div>
                                                    {displayedDump.category && (
                                                        <span className="brain-dump-category">{displayedDump.category}</span>
                                                    )}
                                                    <span className="brain-dump-label">
                                                        {displayedDump === lastBrainDump ? 'Último Brain Dump' : 'Brain Dump'}
                                                    </span>
                                                </div>
                                                <span className="brain-dump-date">
                                                    {new Date(displayedDump.createdAt).toLocaleDateString('pt-BR', {
                                                        day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                                    })}
                                                </span>
                                            </div>
                                            <h3>{displayedDump.title}</h3>
                                            <pre className="brain-dump-body">{displayedDump.content || 'Sem conteúdo'}</pre>
                                            <div className="brain-dump-featured-actions">
                                                <button className="btn-icon btn-icon-delete" onClick={() => handleDelete(displayedDump.id)}>
                                                    ×
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="brain-dump-timeline">
                                        <div className="timeline-label">Histórico de Brain Dumps</div>
                                        <div className="timeline-track">
                                            {filteredBrainDumps.map((dump) => (
                                                <div
                                                    key={dump.id}
                                                    className={`timeline-dot ${displayedDump?.id === dump.id ? 'active' : ''}`}
                                                    onClick={() => setSelectedDumpId(dump.id)}
                                                    title={dump.title}
                                                >
                                                    <div className="timeline-dot-inner" />
                                                    <span className="timeline-dot-date">
                                                        {new Date(dump.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                                                    </span>
                                                </div>
                                            ))}
                                            <div className="timeline-arrow">→</div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </>
                    ) : activeSection === 1 ? (
                        /* Questões */
                        <>
                            <div className="content-header">
                                <h2>Questões</h2>
                                <button
                                    className="btn-primary"
                                    onClick={() => {
                                        setEditingId(null)
                                        setShowForm(!showForm)
                                        setQuestionForm({
                                            statement: '',
                                            explanation: '',
                                            discipline: '',
                                            topic: '',
                                            difficulty: 1,
                                            alternatives: [
                                                { label: 'A', text: '', isCorrect: false, explanation: '' },
                                                { label: 'B', text: '', isCorrect: false, explanation: '' },
                                                { label: 'C', text: '', isCorrect: false, explanation: '' },
                                                { label: 'D', text: '', isCorrect: false, explanation: '' },
                                                { label: 'E', text: '', isCorrect: false, explanation: '' }
                                            ]
                                        })
                                    }}
                                >
                                    {showForm ? 'Cancelar' : '+ Nova Questão'}
                                </button>
                            </div>

                            {showForm && (
                                <QuestionForm
                                    formData={questionForm}
                                    setFormData={setQuestionForm}
                                    onSubmit={handleQuestionSubmit}
                                    onCancel={() => setShowForm(false)}
                                    editingId={editingId}
                                />
                            )}

                            <div className="question-list">
                                {questions.length === 0 ? (
                                    <div className="placeholder-content">
                                        <div className="placeholder-icon">❓</div>
                                        <h3>Nenhuma questão ainda</h3>
                                        <p>Cadastre questões para praticar</p>
                                    </div>
                                ) : (
                                    questions.map((q, index) => (
                                        <QuestionCard
                                            key={q.id}
                                            question={q}
                                            index={index}
                                            onEdit={() => {
                                                setEditingId(q.id)
                                                setQuestionForm({
                                                    statement: q.statement,
                                                    explanation: q.explanation || '',
                                                    discipline: q.discipline || '',
                                                    topic: q.topic || '',
                                                    difficulty: q.difficulty,
                                                    alternatives: q.alternatives.map(a => ({
                                                        label: a.label,
                                                        text: a.text,
                                                        isCorrect: a.isCorrect,
                                                        explanation: a.explanation || ''
                                                    }))
                                                })
                                                setShowForm(true)
                                            }}
                                            onDelete={() => handleQuestionDelete(q.id)}
                                        />
                                    ))
                                )}
                            </div>
                        </>
                    ) : activeSection === 2 ? (
                        /* Materiais */
                        <>
                            <div className="content-header">
                                <h2>Materiais</h2>
                                <button
                                    className="btn-primary btn-sm"
                                    onClick={() => {
                                        setEditingId(null)
                                        setFormData({ title: '', content: '', category: '', link: '', materialType: '' })
                                        setShowForm(!showForm)
                                    }}
                                >
                                    {showForm ? 'Cancelar' : '+ Adicionar Material'}
                                </button>
                            </div>

                            {showForm && (
                                <form className="content-form" onSubmit={handleSubmit}>
                                    <div className="form-row">
                                        <div className="form-group flex-1">
                                            <label>Tipo</label>
                                            <select
                                                value={formData.materialType}
                                                onChange={(e) => setFormData(prev => ({ ...prev, materialType: e.target.value }))}
                                                required
                                            >
                                                <option value="">Selecione...</option>
                                                <option value="0">🎬 Vídeo</option>
                                                <option value="1">📄 PDF</option>
                                                <option value="2">📝 Artigo</option>
                                                <option value="3">🌐 Site</option>
                                                <option value="4">📖 Livro</option>
                                                <option value="5">📦 Outro</option>
                                            </select>
                                        </div>
                                    </div>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                        placeholder="Título do material"
                                        required
                                        autoFocus
                                    />
                                    <input
                                        type="text"
                                        value={formData.link}
                                        onChange={(e) => setFormData(prev => ({ ...prev, link: e.target.value }))}
                                        placeholder="Link (URL ou caminho)"
                                    />
                                    <textarea
                                        value={formData.content}
                                        onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                                        placeholder="Descrição (ex: Capítulos 1 e 2, Páginas 30-45)..."
                                        rows={3}
                                    />
                                    <div className="form-buttons">
                                        <button type="submit" className="btn-primary btn-sm">{editingId ? 'Atualizar' : 'Salvar'}</button>
                                        <button type="button" className="btn-secondary btn-sm" onClick={() => setShowForm(false)}>Cancelar</button>
                                    </div>
                                </form>
                            )}

                            <div className="content-list">
                                {filteredContents.length === 0 ? (
                                    <div className="placeholder-content">
                                        <div className="placeholder-icon">📚</div>
                                        <h3>Nenhum material ainda</h3>
                                        <p>Adicione materiais de estudo</p>
                                    </div>
                                ) : (
                                    filteredContents.map(item => (
                                        <div key={item.id} className="content-card">
                                            <div className="content-card-header">
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    {item.materialType !== undefined && item.materialType !== null && (
                                                        <span style={{ fontSize: '20px' }}>
                                                            {['🎬', '📄', '📝', '🌐', '📖', '📦'][item.materialType]}
                                                        </span>
                                                    )}
                                                    <h3>{item.title}</h3>
                                                </div>
                                                <div className="content-card-actions">
                                                    <button className="btn-icon" onClick={() => handleEdit(item)}>✎</button>
                                                    <button className="btn-icon btn-icon-delete" onClick={() => handleDelete(item.id)}>×</button>
                                                </div>
                                            </div>
                                            {item.link && (
                                                getYouTubeId(item.link) ? (
                                                    <div className="video-wrapper">
                                                        <iframe
                                                            src={`https://www.youtube.com/embed/${getYouTubeId(item.link)}`}
                                                            title={item.title}
                                                            frameBorder="0"
                                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                            allowFullScreen
                                                        />
                                                    </div>
                                                ) : (
                                                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="material-link">
                                                        {item.link}
                                                    </a>
                                                )
                                            )}
                                            {item.content && <pre className="content-body">{item.content}</pre>}
                                            <span className="content-date">{new Date(item.createdAt).toLocaleDateString('pt-BR')}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </>
                    ) : (
                        /* Estratégico-Sistêmico */
                        <>
                            <div className="content-header">
                                <h2>{SECTIONS[activeSection].title}</h2>
                            </div>
                            <div className="placeholder-content">
                                <div className="placeholder-icon">🔮</div>
                                <h3>Em breve</h3>
                                <p>Esta seção será desenvolvida no futuro</p>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

/* Componentes auxiliares */

function QuestionForm({ formData, setFormData, onSubmit, onCancel, editingId }) {
    const addAlternative = () => {
        const nextLabel = String.fromCharCode(65 + formData.alternatives.length)
        setFormData(prev => ({
            ...prev,
            alternatives: [...prev.alternatives, { label: nextLabel, text: '', isCorrect: false, explanation: '' }]
        }))
    }

    const removeAlternative = (index) => {
        setFormData(prev => ({
            ...prev,
            alternatives: prev.alternatives.filter((_, i) => i !== index).map((a, i) => ({
                ...a,
                label: String.fromCharCode(65 + i)
            }))
        }))
    }

    const updateAlternative = (index, field, value) => {
        setFormData(prev => ({
            ...prev,
            alternatives: prev.alternatives.map((a, i) => i === index ? { ...a, [field]: value } : a)
        }))
    }

    const setCorrect = (index) => {
        setFormData(prev => ({
            ...prev,
            alternatives: prev.alternatives.map((a, i) => ({ ...a, isCorrect: i === index }))
        }))
    }

    return (
        <form className="question-form" onSubmit={onSubmit}>
            <div className="form-row">
                <div className="form-group flex-1">
                    <label>Disciplina</label>
                    <input
                        type="text"
                        value={formData.discipline}
                        onChange={(e) => setFormData(prev => ({ ...prev, discipline: e.target.value }))}
                        placeholder="Ex: Português"
                    />
                </div>
                <div className="form-group flex-1">
                    <label>Assunto</label>
                    <input
                        type="text"
                        value={formData.topic}
                        onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
                        placeholder="Ex: Interpretação de texto"
                    />
                </div>
                <div className="form-group" style={{ width: '150px' }}>
                    <label>Dificuldade</label>
                    <select
                        value={formData.difficulty}
                        onChange={(e) => setFormData(prev => ({ ...prev, difficulty: parseInt(e.target.value) }))}
                    >
                        <option value={0}>Fácil</option>
                        <option value={1}>Média</option>
                        <option value={2}>Difícil</option>
                    </select>
                </div>
            </div>

            <div className="form-group">
                <label>Enunciado</label>
                <textarea
                    value={formData.statement}
                    onChange={(e) => setFormData(prev => ({ ...prev, statement: e.target.value }))}
                    placeholder="Enunciado da questão..."
                    rows={4}
                    required
                />
            </div>

            <div className="form-group">
                <label>Alternativas</label>
                {formData.alternatives.map((alt, index) => (
                    <div key={index} className="alternative-row">
                        <button
                            type="button"
                            className={`alternative-correct ${alt.isCorrect ? 'is-correct' : ''}`}
                            onClick={() => setCorrect(index)}
                            title="Marcar como correta"
                        >
                            {alt.label}
                        </button>
                        <input
                            type="text"
                            value={alt.text}
                            onChange={(e) => updateAlternative(index, 'text', e.target.value)}
                            placeholder={`Alternativa ${alt.label}`}
                            required
                        />
                        <input
                            type="text"
                            value={alt.explanation}
                            onChange={(e) => updateAlternative(index, 'explanation', e.target.value)}
                            placeholder="Explicação (opcional)"
                            className="alt-explanation"
                        />
                        {formData.alternatives.length > 2 && (
                            <button type="button" className="btn-icon btn-icon-delete" onClick={() => removeAlternative(index)}>×</button>
                        )}
                    </div>
                ))}
                <button type="button" className="btn-secondary btn-sm" onClick={addAlternative}>
                    + Adicionar alternativa
                </button>
            </div>

            <div className="form-group">
                <label>Explicação geral da questão</label>
                <textarea
                    value={formData.explanation}
                    onChange={(e) => setFormData(prev => ({ ...prev, explanation: e.target.value }))}
                    placeholder="Explicação geral da resolução..."
                    rows={3}
                />
            </div>

            <div className="form-buttons">
                <button type="submit" className="btn-primary">{editingId ? 'Atualizar' : 'Salvar Questão'}</button>
                <button type="button" className="btn-secondary" onClick={onCancel}>Cancelar</button>
            </div>
        </form>
    )
}

function QuestionCard({ question, index, onEdit, onDelete }) {
    const [showAnswer, setShowAnswer] = useState(false)

    const correctAlt = question.alternatives.find(a => a.isCorrect)
    const difficultyLabel = ['Fácil', 'Média', 'Difícil'][question.difficulty]
    const difficultyColor = ['#2ecc71', '#f39c12', '#e74c3c'][question.difficulty]

    return (
        <div className="question-card">
            <div className="question-card-header">
                <div className="question-meta">
                    <span className="question-number">Questão {index + 1}</span>
                    {question.discipline && (
                        <span className="question-tag">{question.discipline}</span>
                    )}
                    {question.topic && (
                        <span className="question-tag">{question.topic}</span>
                    )}
                    <span className="question-tag" style={{ background: difficultyColor, color: 'white' }}>
                        {difficultyLabel}
                    </span>
                </div>
                <div className="content-card-actions">
                    <button className="btn-icon" onClick={onEdit}>✎</button>
                    <button className="btn-icon btn-icon-delete" onClick={onDelete}>×</button>
                </div>
            </div>

            <p className="question-statement">{question.statement}</p>

            <div className="question-alternatives">
                {question.alternatives.map(alt => (
                    <div key={alt.id} className={`question-alt ${alt.isCorrect && showAnswer ? 'correct' : ''}`}>
                        <span className="alt-label">{alt.label})</span>
                        <span className="alt-text">{alt.text}</span>
                    </div>
                ))}
            </div>

            <button
                className="btn-secondary btn-sm"
                onClick={() => setShowAnswer(!showAnswer)}
            >
                {showAnswer ? 'Ocultar Gabarito' : 'Ver Gabarito'}
            </button>

            {showAnswer && (
                <div className="question-answer">
                    <div className="answer-correct">
                        <strong>Resposta correta: {correctAlt?.label}</strong>
                    </div>
                    {question.alternatives.map(alt => (
                        <div key={alt.id} className={`answer-explanation ${alt.isCorrect ? 'correct' : 'wrong'}`}>
                            <strong>{alt.label})</strong> {alt.explanation || (alt.isCorrect ? 'Alternativa correta' : 'Alternativa incorreta')}
                        </div>
                    ))}
                    {question.explanation && (
                        <div className="answer-general">
                            <strong>Explicação:</strong>
                            <p>{question.explanation}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default ContentPage