import { useState } from 'react'
// import reactLogo from './assets/react.svg'
// import viteLogo from '/vite.svg'

import GameView from './components/GameView'
import './App.css'

function App() {
    const [count, setCount] = useState(0)

    return (
        <>
            <GameView />
        </>
    )
}

export default App
