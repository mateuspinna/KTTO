import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import KnowledgePage from './pages/KnowledgePage'
import ContentPage from './pages/ContentPage'
import './App.css'

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/goal/:goalId" element={<KnowledgePage />} />
                <Route path="/goal/:goalId/knowledge/:knowledgeId" element={<ContentPage />} />
            </Routes>
        </BrowserRouter>
    )
}

export default App