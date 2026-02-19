import GameView from './components/GameView';
import ChartEditorView from './components/ChartEditorView';
import LoginView from './components/LoginView';
import SelectView from './components/SelectView';

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import { ResultView } from './components/ResultView';

function App() {
    return (
        <div className='bg-gray-800'>
            <BrowserRouter>
                <Routes>
                    <Route path='/' element={<LoginView />} />
                    <Route path='/select' element={<SelectView />} />
                    <Route path='/editor' element={<ChartEditorView />} />
                    <Route path='/result' element={<ResultView />} />
                    <Route path='/game' element={<GameView />} />
                    <Route path='*' element={<Navigate to='/' replace />} />
                </Routes>
            </BrowserRouter>
        </div>
    );
}

export default App;
