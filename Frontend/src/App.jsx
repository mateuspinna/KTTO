import { useState, useEffect } from 'react'
import axios from 'axios'
import './App.css'

const API_URL = 'https://localhost:7076/api/goals'

function App() {
    const [goals, setGoals] = useState([])
    const [selectedGoal, setSelectedGoal] = useState(null)
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        deadline: ''
    })

    useEffect(() => {
        fetchGoals()
    }, [])

    const fetchGoals = async () => {
        try {
            const response = await axios.get(API_URL)
            setGoals(response.data)
            setLoading(false)
        } catch (error) {
            console.error('Erro ao buscar goals:', error)
            setLoading(false)
        }
    }

    const handleNewGoal = () => {
        setSelectedGoal(null)
        setFormData({ name: '', description: '', deadline: '' })
        setShowForm(true)
    }

    const handleSelectGoal = (goal) => {
        setSelectedGoal(goal)
        setShowForm(false)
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
                deadline: formData.deadline ? formData.deadline : null
            }
            await axios.post(API_URL, payload)
            setShowForm(false)
            setFormData({ name: '', description: '', deadline: '' })
            fetchGoals()
        } catch (error) {
            console.error('Erro ao criar goal:', error)
        }
    }

    const handleCancel = () => {
        setShowForm(false)
        setFormData({ name: '', description: '', deadline: '' })
    }

    if (loading) {
        return <div className="app">Carregando...</div>
    }

    return (
        <div className="app">
            <header className="header">
                <h1>KTTO</h1>
                <span>Learning Journal</span>
            </header>

            <div className="main-content">
                <aside className="sidebar">
                    <h2>Goals</h2>
                    <ul className="goal-list">
                        {goals.map(goal => (
                            <li
                                key={goal.id}
                                className={selectedGoal?.id === goal.id ? 'active' : ''}
                                onClick={() => handleSelectGoal(goal)}
                            >
                                {goal.name}
                            </li>
                        ))}
                        <li className="new-goal" onClick={handleNewGoal}>+ Novo Goal</li>
                    </ul>
                </aside>

                <main className="detail">
                    {showForm ? (
                        <form onSubmit={handleSubmit}>
                            <h2>Novo Goal</h2>
                            <div className="form-group">
                                <label htmlFor="name">Nome</label>
                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="description">Descricao</label>
                                <textarea
                                    id="description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="deadline">Deadline</label>
                                <input
                                    type="date"
                                    id="deadline"
                                    name="deadline"
                                    value={formData.deadline}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div className="form-buttons">
                                <button type="submit" className="btn-save">Salvar</button>
                                <button type="button" className="btn-cancel" onClick={handleCancel}>Cancelar</button>
                            </div>
                        </form>
                    ) : selectedGoal ? (
                        <>
                            <h2>{selectedGoal.name}</h2>
                            <p className="description">{selectedGoal.description || 'Sem descricao'}</p>
                            <p className="deadline">
                                Deadline: {selectedGoal.deadline ? new Date(selectedGoal.deadline).toLocaleDateString('pt-BR') : 'Sem prazo'}
                            </p>
                            <div className="progress">
                                <div className="circle">0%</div>
                                <span>Progresso</span>
                            </div>
                            <p className="knowledge-count">0 conhecimentos</p>
                        </>
                    ) : (
                        <p className="placeholder">Selecione um goal para ver os detalhes</p>
                    )}
                </main>
            </div>
        </div>
    )
}

export default App