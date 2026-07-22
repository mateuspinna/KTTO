import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const API_URL = 'https://localhost:7076/api/goals'

function HomePage() {
    const [goals, setGoals] = useState([])
    const [selectedGoal, setSelectedGoal] = useState(null)
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editingGoal, setEditingGoal] = useState(null)
    const [formData, setFormData] = useState({ name: '', description: '', deadline: '' })
    const navigate = useNavigate()

    useEffect(() => {
        fetchGoals()
    }, [])

    const fetchGoals = async () => {
        try {
            const response = await axios.get(API_URL)
            setGoals(response.data)
        } catch (error) {
            console.error('Erro ao buscar goals:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleNewGoal = () => {
        setEditingGoal(null)
        setFormData({ name: '', description: '', deadline: '' })
        setShowForm(true)
    }

    const handleEditGoal = (goal) => {
        setEditingGoal(goal)
        setFormData({
            name: goal.name,
            description: goal.description || '',
            deadline: goal.deadline || ''
        })
        setShowForm(true)
    }

    const handleSelectGoal = (goal) => {
        setSelectedGoal(goal)
        setShowForm(false)
        setEditingGoal(null)
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const payload = {
                name: formData.name,
                description: formData.description,
                deadline: formData.deadline || null
            }

            if (editingGoal) {
                await axios.put(`${API_URL}/${editingGoal.id}`, payload)
            } else {
                await axios.post(API_URL, payload)
            }

            setShowForm(false)
            setEditingGoal(null)
            setFormData({ name: '', description: '', deadline: '' })
            fetchGoals()
        } catch (error) {
            console.error('Erro ao salvar goal:', error)
        }
    }

    const handleDelete = async (id) => {
        if (!confirm('Tem certeza que deseja excluir este goal?')) return
        try {
            await axios.delete(`${API_URL}/${id}`)
            setSelectedGoal(null)
            fetchGoals()
        } catch (error) {
            console.error('Erro ao deletar goal:', error)
        }
    }

    const handleCancel = () => {
        setShowForm(false)
        setEditingGoal(null)
        setFormData({ name: '', description: '', deadline: '' })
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
                    <h1 className="logo">KTTO</h1>
                    <span className="subtitle">Learning Journal</span>
                </div>
            </header>

            <div className="main-content">
                <aside className="sidebar">
                    <div className="sidebar-header">
                        <h2>Meus Objetivos</h2>
                    </div>
                    <ul className="goal-list">
                        {goals.length === 0 ? (
                            <li className="empty-list">Nenhum objetivo ainda</li>
                        ) : (
                            goals.map(goal => (
                                <li
                                    key={goal.id}
                                    className={`goal-item ${selectedGoal?.id === goal.id ? 'active' : ''}`}
                                    onClick={() => handleSelectGoal(goal)}
                                >
                                    <div className="goal-item-content">
                                        <span className="goal-bullet">◆</span>
                                        <span className="goal-name">{goal.name}</span>
                                    </div>
                                    {goal.deadline && (
                                        <span className="goal-deadline-mini">
                                            {new Date(goal.deadline + 'T12:00:00').toLocaleDateString('pt-BR')}
                                        </span>
                                    )}
                                </li>
                            ))
                        )}
                    </ul>
                    <button className="new-goal-btn" onClick={handleNewGoal}>
                        + Novo Objetivo
                    </button>
                </aside>

                <main className="detail">
                    {showForm ? (
                        <div className="form-container">
                            <h2>{editingGoal ? 'Editar Objetivo' : 'Novo Objetivo'}</h2>
                            <form onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label htmlFor="name">Nome</label>
                                    <input
                                        type="text"
                                        id="name"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="Ex: Concurso BACEN"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="description">Descrição</label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Descreva seu objetivo..."
                                        rows={3}
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="deadline">Data limite</label>
                                    <input
                                        type="date"
                                        id="deadline"
                                        name="deadline"
                                        value={formData.deadline}
                                        onChange={handleInputChange}
                                    />
                                </div>
                                <div className="form-buttons">
                                    <button type="submit" className="btn-primary">
                                        {editingGoal ? 'Salvar Alterações' : 'Criar Objetivo'}
                                    </button>
                                    <button type="button" className="btn-secondary" onClick={handleCancel}>
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        </div>
                    ) : selectedGoal ? (
                        <div className="detail-content">
                            <div className="detail-header">
                                <h2>{selectedGoal.name}</h2>
                                <div className="detail-actions">
                                    <button className="btn-primary" onClick={() => navigate(`/goal/${selectedGoal.id}`)}>
                                        Ver Conhecimentos
                                    </button>
                                    <button className="btn-secondary" onClick={() => handleEditGoal(selectedGoal)}>
                                        Editar
                                    </button>
                                    <button className="btn-danger" onClick={() => handleDelete(selectedGoal.id)}>
                                        Excluir
                                    </button>
                                </div>
                            </div>
                            <p className="description">{selectedGoal.description || 'Nenhuma descrição'}</p>
                            <div className="meta-info">
                                <div className="meta-item">
                                    <span className="meta-label">Prazo</span>
                                    <span className="meta-value">
                                        {selectedGoal.deadline
                                            ? new Date(selectedGoal.deadline + 'T12:00:00').toLocaleDateString('pt-BR')
                                            : 'Sem prazo definido'}
                                    </span>
                                </div>
                                <div className="meta-item">
                                    <span className="meta-label">Progresso</span>
                                    <span className="meta-value">{selectedGoal.progress || 0}%</span>
                                </div>
                                <div className="meta-item">
                                    <span className="meta-label">Conhecimentos</span>
                                    <span className="meta-value">{selectedGoal.totalKnowledges || 0}</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="placeholder-content">
                            <div className="placeholder-icon">📚</div>
                            <h3>Selecione um objetivo</h3>
                            <p>Escolha um objetivo na lista ao lado para ver os detalhes</p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    )
}

export default HomePage