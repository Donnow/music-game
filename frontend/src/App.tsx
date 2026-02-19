import GameView from './components/GameView';
import SelectView from './components/SelectView';

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './App.css';
import { ResultView } from './components/ResultView';

function App() {
    return (
        <div className='bg-gray-800'>
            <BrowserRouter>
                <Routes>
                    <Route path='/select' element={<SelectView />} />
                    <Route path='/result' element={<ResultView />} />
                    <Route path='/game' element={<GameView />} />

                </Routes>
            </BrowserRouter>
        </div>
    );
}

export default App;
